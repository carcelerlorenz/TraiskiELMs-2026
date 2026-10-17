import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { contentTypeFor, removeUpload, resolveUpload, saveUpload, UploadError } from "../utils/files.js";
import { getClassTeacherIds, notifyUsers } from "../utils/notify.js";

// An assignment a whose deadline passed before the student (enrollment e)
// joined the class, and that they never started: it is excused, so it does
// not show as missing or count toward their progress.
const excused = `(a.due_date < e.enrolled_at AND NOT EXISTS (
    SELECT 1 FROM submissions x WHERE x.assignment_id = a.assignment_id AND x.student_id = e.student_id))`;

// For a lesson row l joined to its assignment a and the student's enrollment
// e: students see a lesson with no assignment, or one whose assignment the
// teacher has given (and an admin has not hidden) and that is not excused.
const givenOrNoAssignment = `(l.assignment_id IS NULL OR (a.status = 'visible' AND a.assigned_at IS NOT NULL AND NOT ${excused}))`;

export const maxAttempts = 2;


// OVERVIEW: the signed-in student's classes and everything shown for them.
export async function getOverview(req, res) {
    try {
        const studentId = req.user.user_id;

        const [[me]] = await pool.query(
            `SELECT u.user_id, u.first_name, u.last_name, u.email, u.username,
                    (SELECT GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ', ')
                     FROM class_enrollments e JOIN classes c ON c.class_id = e.class_id
                     WHERE e.student_id = u.user_id AND c.status = 'active') AS class_name,
                    p.contact_number, p.address, p.avatar,
                    p.pending_avatar, p.pending_avatar_at, p.avatar_review_note
             FROM users u
             LEFT JOIN user_profiles p ON p.user_id = u.user_id
             WHERE u.user_id = ?`,
            [studentId]
        );

        const [classes] = await pool.query(
            `SELECT c.class_id, c.name, c.schedule, c.status, e.enrolled_at,
                    s.subject_id, s.subject_code, s.subject_name,
                    t.user_id AS teacher_id, t.first_name AS teacher_first_name,
                    t.last_name AS teacher_last_name, t.email AS teacher_email,
                    tp.office_hours AS teacher_office_hours, tp.bio AS teacher_bio
             FROM class_enrollments e
             JOIN classes c ON c.class_id = e.class_id
             JOIN subjects s ON s.subject_id = c.subject_id
             LEFT JOIN users t ON t.user_id = c.teacher_id
             LEFT JOIN user_profiles tp ON tp.user_id = t.user_id
             WHERE e.student_id = ?
             ORDER BY s.subject_name`,
            [studentId]
        );

        const classIds = classes.map((item) => item.class_id);
        const empty = { me, classes, assignments: [], submissions: [], modules: [], lessons: [], lessonProgress: [], announcements: [], classmates: [] };

        // School-wide announcements apply even before the student has classes.
        const [schoolAnnouncements] = await pool.query(
            `SELECT a.announcement_id, a.class_id, a.title, a.content, a.audience, a.created_at,
                    CONCAT(u.first_name, ' ', u.last_name) AS author_name
             FROM announcements a
             LEFT JOIN users u ON u.user_id = a.created_by
             WHERE a.status = 'published' AND a.class_id IS NULL AND a.audience IN ('All users', 'Students')
             ORDER BY a.created_at DESC`
        );

        if (classIds.length === 0) {
            return res.status(200).json({ success: true, data: { ...empty, announcements: schoolAnnouncements } });
        }

        const [assignments] = await pool.query(
            `SELECT a.assignment_id, a.class_id, a.title, a.description, a.due_date, a.allow_late, a.max_points, a.created_at
             FROM assignments a
             JOIN class_enrollments e ON e.class_id = a.class_id AND e.student_id = ?
             WHERE a.class_id IN (?) AND a.status = 'visible' AND a.assigned_at IS NOT NULL AND NOT ${excused}
             ORDER BY a.due_date, a.assignment_id`,
            [studentId, classIds]
        );

        const [submissions] = assignments.length
            ? await pool.query(
                `SELECT submission_id, assignment_id, file_name, file_size, submission_text, status,
                        attempts, score, feedback, submitted_at, checked_at
                 FROM submissions
                 WHERE student_id = ? AND assignment_id IN (?)`,
                [studentId, assignments.map((item) => item.assignment_id)]
            )
            : [[]];

        const [modules] = await pool.query(
            `SELECT module_id, class_id, title, description, position, grading_period, handout_name, handout_size
             FROM modules
             WHERE class_id IN (?) AND published = 1 AND status = 'visible'
             ORDER BY position, module_id`,
            [classIds]
        );

        // Lesson list (not the page content, which loads when a lesson opens)
        // and this student's progress on each lesson. An activity appears once
        // the teacher has given its assignment.
        const moduleIds = modules.map((item) => item.module_id);
        const [lessons] = moduleIds.length
            ? await pool.query(
                `SELECT l.lesson_id, l.module_id, l.position, l.title, l.kind, l.assignment_id,
                        l.time_limit_minutes, l.due_at, l.max_attempts,
                        COALESCE(JSON_LENGTH(l.quiz), 0) AS question_count
                 FROM module_lessons l
                 JOIN modules m ON m.module_id = l.module_id
                 JOIN class_enrollments e ON e.class_id = m.class_id AND e.student_id = ?
                 LEFT JOIN assignments a ON a.assignment_id = l.assignment_id
                 WHERE l.module_id IN (?) AND ${givenOrNoAssignment}
                 ORDER BY l.module_id, l.position, l.lesson_id`,
                [studentId, moduleIds]
            )
            : [[]];
        const [lessonProgress] = lessons.length
            ? await pool.query(
                `SELECT lesson_id, completed_at, score, total, attempts
                 FROM lesson_progress
                 WHERE student_id = ? AND lesson_id IN (?)`,
                [studentId, lessons.map((item) => item.lesson_id)]
            )
            : [[]];

        const [classAnnouncements] = await pool.query(
            `SELECT a.announcement_id, a.class_id, a.title, a.content, a.audience, a.created_at,
                    CONCAT(u.first_name, ' ', u.last_name) AS author_name
             FROM announcements a
             LEFT JOIN users u ON u.user_id = a.created_by
             WHERE a.status = 'published' AND a.class_id IN (?)
             ORDER BY a.created_at DESC`,
            [classIds]
        );

        const [classmates] = await pool.query(
            `SELECT e.class_id, u.user_id, u.first_name, u.last_name
             FROM class_enrollments e
             JOIN users u ON u.user_id = e.student_id
             WHERE e.class_id IN (?) AND u.user_id <> ? AND u.status = 'active'
             ORDER BY u.last_name, u.first_name`,
            [classIds, studentId]
        );

        res.status(200).json({
            success: true,
            data: {
                me,
                classes,
                assignments,
                submissions,
                modules,
                lessons,
                lessonProgress,
                announcements: [...classAnnouncements, ...schoolAnnouncements],
                classmates
            }
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Student overview error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load your subjects."
        });
    }
}


// SAVE DRAFT or SUBMIT an assignment, optionally with a new file.
// body: { action: "draft" | "submit", text?, file?: { name, type, data(base64) } }
export async function saveSubmission(req, res) {
    let upload = null;

    try {
        const studentId = req.user.user_id;
        const { action } = req.body;

        if (!["draft", "submit"].includes(action)) {
            return res.status(400).json({ success: false, message: "Choose to save a draft or submit." });
        }

        const [[assignment]] = await pool.query(
            `SELECT a.assignment_id, a.title, a.class_id, a.due_date, a.allow_late, c.teacher_id, c.name AS class_name, s.subject_code
             FROM assignments a
             JOIN classes c ON c.class_id = a.class_id
             JOIN subjects s ON s.subject_id = c.subject_id
             JOIN class_enrollments e ON e.class_id = c.class_id AND e.student_id = ?
             WHERE a.assignment_id = ? AND a.status = 'visible' AND a.assigned_at IS NOT NULL AND c.status = 'active'`,
            [studentId, req.params.id]
        );

        if (!assignment) {
            return res.status(404).json({ success: false, message: "Assignment not found." });
        }
        const late = Boolean(assignment.due_date) && new Date(assignment.due_date).getTime() < Date.now();
        if (late && !assignment.allow_late) {
            return res.status(400).json({
                success: false,
                message: "The deadline has passed, and your teacher is not accepting late work for this assignment."
            });
        }

        const [[existing]] = await pool.query(
            "SELECT submission_id, status, attempts, file_name, file_path, submission_text FROM submissions WHERE assignment_id = ? AND student_id = ?",
            [assignment.assignment_id, studentId]
        );

        if (existing?.status === "checked") {
            return res.status(400).json({ success: false, message: "This assignment is already graded and can no longer be changed." });
        }
        if (action === "draft" && existing?.status === "pending") {
            return res.status(400).json({ success: false, message: "You already submitted this assignment. Submit again to replace it." });
        }
        if (action === "submit" && (existing?.attempts ?? 0) >= maxAttempts) {
            return res.status(400).json({ success: false, message: `You have used all ${maxAttempts} attempts for this assignment.` });
        }

        if (req.body.file) upload = await saveUpload("submissions", req.body.file);

        const text = req.body.text !== undefined ? String(req.body.text).trim() || null : existing?.submission_text ?? null;
        const fileName = upload?.fileName ?? existing?.file_name ?? null;
        if (action === "submit" && !fileName && !text) {
            if (upload) await removeUpload(upload.filePath);
            return res.status(400).json({ success: false, message: "Add a file or a written answer before submitting." });
        }

        const fileColumns = upload
            ? [upload.fileName, upload.filePath, upload.fileType, upload.fileSize]
            : null;

        if (existing) {
            await pool.query(
                `UPDATE submissions
                 SET status = ?,
                     attempts = attempts + ?,
                     submission_text = ?,
                     ${fileColumns ? "file_name = ?, file_path = ?, file_type = ?, file_size = ?," : ""}
                     submitted_at = IF(? = 'pending', NOW(), submitted_at),
                     late = IF(? = 'pending', ?, late)
                 WHERE submission_id = ?`,
                [
                    action === "submit" ? "pending" : "draft",
                    action === "submit" ? 1 : 0,
                    text,
                    ...(fileColumns ?? []),
                    action === "submit" ? "pending" : "draft",
                    action === "submit" ? "pending" : "draft",
                    late ? 1 : 0,
                    existing.submission_id
                ]
            );
            if (upload && existing.file_path) await removeUpload(existing.file_path);
        } else {
            await pool.query(
                `INSERT INTO submissions
                    (assignment_id, student_id, status, attempts, submission_text, file_name, file_path, file_type, file_size, late)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    assignment.assignment_id,
                    studentId,
                    action === "submit" ? "pending" : "draft",
                    action === "submit" ? 1 : 0,
                    text,
                    ...(fileColumns ?? [null, null, null, null]),
                    action === "submit" ? (late ? 1 : 0) : null
                ]
            );
        }

        if (action === "submit") {
            const [[student]] = await pool.query("SELECT first_name, last_name FROM users WHERE user_id = ?", [studentId]);
            await notifyUsers(await getClassTeacherIds(assignment.class_id), {
                title: `${assignment.class_name} • ${assignment.subject_code}`,
                message: `${student.first_name} ${student.last_name} submitted ${assignment.title}${late ? " (late)" : ""}`,
                category: "Assignment",
                page: "Assignments",
                classId: assignment.class_id,
                assignmentId: assignment.assignment_id
            });
        }

        const [[saved]] = await pool.query(
            `SELECT submission_id, assignment_id, file_name, file_size, submission_text, status, attempts, score, feedback, submitted_at
             FROM submissions WHERE assignment_id = ? AND student_id = ?`,
            [assignment.assignment_id, studentId]
        );

        res.status(200).json({
            success: true,
            message: action === "submit" ? "Assignment submitted." : "Draft saved.",
            data: saved
        });

    } catch (error) {
        if (upload) await removeUpload(upload.filePath).catch(() => {});

        if (error instanceof UploadError) {
            return res.status(400).json({ success: false, message: error.message });
        }

        if (dbErrorResponse(res, error)) return;
        console.error("Save submission error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to save your work."
        });
    }
}


// DOWNLOAD a submitted file: the student who uploaded it, the class's teachers, or an admin.
export async function downloadSubmissionFile(req, res) {
    try {
        const [[row]] = await pool.query(
            `SELECT sub.student_id, sub.file_name, sub.file_path, sub.file_type, a.class_id
             FROM submissions sub
             JOIN assignments a ON a.assignment_id = sub.assignment_id
             WHERE sub.submission_id = ?`,
            [req.params.id]
        );

        const { role, user_id } = req.user;
        const allowed = row && (role === "admin" || row.student_id === user_id
            || (role === "teacher" && row.class_id && (await getClassTeacherIds(row.class_id)).includes(user_id)));
        const fullPath = allowed && row.file_path ? resolveUpload(row.file_path) : null;

        if (!fullPath) {
            return res.status(404).json({ success: false, message: "File not found." });
        }

        // From the file name, never the type the uploader claimed.
        res.type(contentTypeFor(row.file_name));
        res.download(fullPath, row.file_name, (error) => {
            if (error && !res.headersSent) {
                res.status(404).json({ success: false, message: "File not found." });
            }
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Download submission error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to download the file."
        });
    }
}


// MODULE HANDOUT: students of the class see it once the module is published
// and visible; the class's teachers and admins can always open it.
export async function downloadModuleHandout(req, res) {
    try {
        const [[row]] = await pool.query(
            `SELECT class_id, published, status, handout_name, handout_path, handout_type
             FROM modules
             WHERE module_id = ?`,
            [req.params.id]
        );

        const { role, user_id } = req.user;
        let allowed = Boolean(row) && role === "admin";
        if (row && role === "teacher") {
            allowed = (await getClassTeacherIds(row.class_id)).includes(user_id);
        } else if (row && role === "student" && row.published && row.status === "visible") {
            const [[enrollment]] = await pool.query(
                "SELECT 1 FROM class_enrollments WHERE class_id = ? AND student_id = ?",
                [row.class_id, user_id]
            );
            allowed = Boolean(enrollment);
        }
        const fullPath = allowed && row.handout_path ? resolveUpload(row.handout_path) : null;

        if (!fullPath) {
            return res.status(404).json({ success: false, message: "Handout not found." });
        }

        res.type(contentTypeFor(row.handout_name));
        res.download(fullPath, row.handout_name, (error) => {
            if (error && !res.headersSent) {
                res.status(404).json({ success: false, message: "Handout not found." });
            }
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Download module handout error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to open the handout."
        });
    }
}


// LESSONS: a lesson the student may open (their class's published, visible
// module), with its saved progress; null otherwise. An activity's assignment
// only counts while students can see it.
async function findStudentLesson(studentId, lessonId) {
    const [[lesson]] = await pool.query(
        `SELECT l.lesson_id, l.module_id, l.position, l.title, l.kind, l.body, a.assignment_id, l.quiz,
                l.time_limit_minutes, l.due_at, l.max_attempts,
                p.completed_at, p.score, p.total, p.attempts, p.quiz_started_at
         FROM module_lessons l
         JOIN modules m ON m.module_id = l.module_id
         JOIN class_enrollments e ON e.class_id = m.class_id AND e.student_id = ?
         LEFT JOIN assignments a ON a.assignment_id = l.assignment_id
         LEFT JOIN lesson_progress p ON p.lesson_id = l.lesson_id AND p.student_id = e.student_id
         WHERE l.lesson_id = ? AND m.published = 1 AND m.status = 'visible' AND ${givenOrNoAssignment}`,
        [studentId, lessonId]
    );
    return lesson ?? null;
}

const quizItems = (lesson) => (Array.isArray(lesson.quiz) ? lesson.quiz : []);

// Answers sent up to a minute after time runs out (a slow connection, or the
// automatic submit at 0:00) still count.
const quizGraceMs = 60_000;

// A knowledge check's timing for this student. A timed attempt runs from
// when it was started until the timer or the quiz deadline, whichever is
// first; a quiz is closed after its deadline unless an attempt is running.
function quizTiming(lesson, now = Date.now()) {
    const dueAt = lesson.due_at ? new Date(lesson.due_at).getTime() : null;
    const limitMs = lesson.time_limit_minutes ? lesson.time_limit_minutes * 60_000 : null;
    const startedAt = limitMs && lesson.quiz_started_at ? new Date(lesson.quiz_started_at).getTime() : null;
    const endsAt = startedAt ? Math.min(startedAt + limitMs, dueAt ?? Infinity) : null;
    const running = Boolean(endsAt && now < endsAt);
    return { dueAt, limitMs, startedAt, endsAt, running, closed: Boolean(dueAt && now > dueAt) && !running };
}

// What the student's page needs: the settings, the running attempt, and
// whether the questions may be shown (a timed quiz only shows them during an
// attempt; a closed quiz never does).
function quizState(lesson) {
    const items = quizItems(lesson);
    const timing = quizTiming(lesson);
    const usedUp = Boolean(lesson.max_attempts) && (lesson.attempts ?? 0) >= lesson.max_attempts && !timing.running;
    const showQuestions = !timing.closed && !usedUp && (!timing.limitMs || timing.running);
    return {
        questions: showQuestions ? items.map(({ question, choices }) => ({ question, choices })) : [],
        quiz: {
            question_count: items.length,
            time_limit_minutes: lesson.time_limit_minutes ?? null,
            due_at: lesson.due_at ?? null,
            max_attempts: lesson.max_attempts ?? null,
            attempts: lesson.attempts ?? 0,
            started_at: timing.running ? new Date(timing.startedAt).toISOString() : null,
            ends_at: timing.running ? new Date(timing.endsAt).toISOString() : null,
            closed: timing.closed,
            used_up: usedUp,
            server_now: new Date().toISOString()
        }
    };
}

const progressOf = (lesson) => ({
    completed_at: lesson.completed_at ?? null,
    score: lesson.score ?? null,
    total: lesson.total ?? null,
    attempts: lesson.attempts ?? 0
});

// One lesson page. Quiz answers stay on the server until the quiz is taken.
export async function getLesson(req, res) {
    try {
        const lesson = await findStudentLesson(req.user.user_id, req.params.id);
        if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found." });

        res.status(200).json({
            success: true,
            data: {
                lesson_id: lesson.lesson_id,
                module_id: lesson.module_id,
                title: lesson.title,
                kind: lesson.kind,
                body: Array.isArray(lesson.body) ? lesson.body : [],
                assignment_id: lesson.assignment_id,
                ...quizState(lesson),
                progress: progressOf(lesson)
            }
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get lesson error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load the lesson."
        });
    }
}

// Marks a lesson done once the student has opened it. Activities linked to
// an assignment and quizzes with questions are done when submitted instead.
export async function completeLesson(req, res) {
    try {
        const lesson = await findStudentLesson(req.user.user_id, req.params.id);
        if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found." });
        if ((lesson.kind === "quiz" && quizItems(lesson).length) || (lesson.kind === "activity" && lesson.assignment_id)) {
            return res.status(400).json({ success: false, message: "This lesson is completed by submitting it." });
        }

        await pool.query(
            `INSERT INTO lesson_progress (lesson_id, student_id, completed_at)
             VALUES (?, ?, NOW())
             ON DUPLICATE KEY UPDATE completed_at = COALESCE(completed_at, VALUES(completed_at))`,
            [lesson.lesson_id, req.user.user_id]
        );

        res.status(200).json({ success: true, message: "Lesson completed." });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Complete lesson error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to save your progress."
        });
    }
}

// Starts a timed attempt (or returns the one already running, so reloading
// the page does not reset the timer) and sends the questions.
export async function startQuiz(req, res) {
    try {
        let lesson = await findStudentLesson(req.user.user_id, req.params.id);
        if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found." });
        if (lesson.kind !== "quiz" || !quizItems(lesson).length) {
            return res.status(400).json({ success: false, message: "This lesson has no quiz." });
        }
        let timing = quizTiming(lesson);
        if (timing.closed) return res.status(400).json({ success: false, message: "The deadline for this quiz has passed." });

        // A timed attempt that ran out without being submitted still counts.
        if (timing.limitMs && timing.startedAt && !timing.running) {
            await pool.query(
                "UPDATE lesson_progress SET attempts = attempts + 1, quiz_started_at = NULL WHERE lesson_id = ? AND student_id = ?",
                [lesson.lesson_id, req.user.user_id]
            );
            lesson = await findStudentLesson(req.user.user_id, req.params.id);
            timing = quizTiming(lesson);
        }
        if (lesson.max_attempts && (lesson.attempts ?? 0) >= lesson.max_attempts && !timing.running) {
            return res.status(400).json({ success: false, message: `You have used all ${lesson.max_attempts} attempts for this quiz.` });
        }

        if (timing.limitMs && !timing.running) {
            await pool.query(
                `INSERT INTO lesson_progress (lesson_id, student_id, attempts, quiz_started_at)
                 VALUES (?, ?, 0, NOW())
                 ON DUPLICATE KEY UPDATE quiz_started_at = NOW()`,
                [lesson.lesson_id, req.user.user_id]
            );
            lesson = await findStudentLesson(req.user.user_id, req.params.id);
        }

        res.status(200).json({ success: true, data: quizState(lesson) });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Start quiz error:", error);
        res.status(500).json({ success: false, message: "Failed to start the quiz." });
    }
}

// Scores a knowledge check. Retakes are allowed; the best score is kept.
// Timed attempts may leave questions unanswered (they count as wrong).
export async function submitQuiz(req, res) {
    try {
        const lesson = await findStudentLesson(req.user.user_id, req.params.id);
        if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found." });

        const items = quizItems(lesson);
        const answers = req.body.answers;
        if (lesson.kind !== "quiz" || !items.length) {
            return res.status(400).json({ success: false, message: "This lesson has no quiz." });
        }
        const timing = quizTiming(lesson);
        const now = Date.now();
        if (timing.limitMs) {
            if (!timing.startedAt) {
                return res.status(400).json({ success: false, message: "Start the quiz before submitting answers." });
            }
            if (now > timing.endsAt + quizGraceMs) {
                return res.status(400).json({ success: false, message: "Time ran out for this attempt. Start the quiz again to retake it." });
            }
        } else if (timing.dueAt && now > timing.dueAt + quizGraceMs) {
            return res.status(400).json({ success: false, message: "The deadline for this quiz has passed." });
        }
        // A running timed attempt was already allowed to start.
        if (lesson.max_attempts && (lesson.attempts ?? 0) >= lesson.max_attempts && !timing.startedAt) {
            return res.status(400).json({ success: false, message: `You have used all ${lesson.max_attempts} attempts for this quiz.` });
        }

        const validAnswer = (answer, index) =>
            (answer === null && timing.limitMs) || (Number.isInteger(answer) && answer >= 0 && answer < items[index].choices.length);
        if (!Array.isArray(answers) || answers.length !== items.length || !answers.every(validAnswer)) {
            return res.status(400).json({ success: false, message: "Answer every question before submitting." });
        }

        const results = items.map((item, index) => ({
            chosen: answers[index],
            answer: item.answer,
            correct: answers[index] === item.answer,
            explanation: item.explanation
        }));
        const score = results.filter((result) => result.correct).length;

        await pool.query(
            `INSERT INTO lesson_progress (lesson_id, student_id, completed_at, score, total, attempts)
             VALUES (?, ?, NOW(), ?, ?, 1)
             ON DUPLICATE KEY UPDATE
                completed_at = COALESCE(completed_at, VALUES(completed_at)),
                score = GREATEST(COALESCE(score, 0), VALUES(score)),
                total = VALUES(total),
                attempts = attempts + 1,
                quiz_started_at = NULL`,
            [lesson.lesson_id, req.user.user_id, score, items.length]
        );

        res.status(200).json({
            success: true,
            data: {
                score,
                total: items.length,
                best: Math.max(score, lesson.score ?? 0),
                attempts: (lesson.attempts ?? 0) + 1,
                results
            }
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Submit quiz error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to submit the quiz."
        });
    }
}
