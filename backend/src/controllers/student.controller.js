import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { contentTypeFor, removeUpload, resolveUpload, saveUpload, UploadError, uploadOnDisk } from "../utils/files.js";
import { getClassTeacherIds, notifyUsers } from "../utils/notify.js";
import { attachRubrics } from "../utils/rubric.js";
import { shownLesson } from "../utils/lessons.js";
import { extensionColumns, submissionWindow } from "../utils/extensions.js";
import { quizAnswerKey, quizForStudent, scoreQuiz } from "../utils/quiz.js";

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
                    p.lrn, p.contact_number, p.address, p.avatar,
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
             WHERE e.student_id = ? AND c.status IN ('active', 'completed')
             ORDER BY s.subject_name`,
            [studentId]
        );

        const classIds = classes.map((item) => item.class_id);
        const empty = { me, classes, assignments: [], submissions: [], extensions: [], modules: [], lessons: [], lessonProgress: [], moduleCompletions: [], materials: [], announcements: [], classmates: [] };

        // School-wide announcements apply even before the student has classes.
        const [schoolAnnouncements] = await pool.query(
            `SELECT a.announcement_id, a.class_id, a.title, a.content, a.audience, a.created_at,
                    CONCAT_WS(' ', u.first_name, u.middle_name, u.last_name, u.suffix) AS author_name
             FROM announcements a
             LEFT JOIN users u ON u.user_id = a.created_by
             WHERE a.status = 'published' AND a.class_id IS NULL AND a.audience IN ('All users', 'Students')
             ORDER BY a.created_at DESC`
        );

        if (classIds.length === 0) {
            return res.status(200).json({ success: true, data: { ...empty, announcements: schoolAnnouncements } });
        }

        const [assignments] = await pool.query(
            `SELECT a.assignment_id, a.class_id, a.title, a.description, a.due_date, a.opens_at, a.allow_late, a.max_points, a.created_at, a.competency,
                    a.submission_type, a.grading_period, a.rubric, a.kind, a.quiz
             FROM assignments a
             JOIN class_enrollments e ON e.class_id = a.class_id AND e.student_id = ?
             WHERE a.class_id IN (?) AND a.status = 'visible' AND a.assigned_at IS NOT NULL AND NOT ${excused}
             ORDER BY a.due_date, a.assignment_id`,
            [studentId, classIds]
        );
        // How the work is checked, shown before and after grading.
        await attachRubrics(pool, assignments);

        const [submissions] = assignments.length
            ? await pool.query(
                `SELECT s.submission_id, s.assignment_id, s.file_name, s.file_size, s.submission_text, s.status,
                        s.quiz_answers, s.attempts, s.score, s.rubric_scores, s.feedback, s.submitted_at, s.late, s.checked_at, s.teacher_viewed_at,
                        CONCAT_WS(' ', g.first_name, g.middle_name, g.last_name, g.suffix) AS graded_by_name
                 FROM submissions s
                 LEFT JOIN users g ON g.user_id = s.checked_by
                 WHERE s.student_id = ? AND s.assignment_id IN (?)`,
                [studentId, assignments.map((item) => item.assignment_id)]
            )
            : [[]];

        // A quiz is sent without its answers, and not at all before it opens.
        // Once the student has taken it and the class deadline has passed,
        // the correct answers come along too.
        const taken = new Set(submissions.filter((row) => row.quiz_answers).map((row) => row.assignment_id));
        for (const row of assignments) {
            const notOpenYet = Boolean(row.opens_at) && new Date(row.opens_at).getTime() > Date.now();
            if (row.kind !== "quiz" || notOpenYet) {
                row.quiz = null;
                continue;
            }
            const questions = row.quiz ?? [];
            row.quiz_key = taken.has(row.assignment_id) && new Date(row.due_date).getTime() < Date.now() ? quizAnswerKey(questions) : null;
            row.quiz = quizForStudent(questions, row.assignment_id);
        }

        // The teacher's per-student openings and closings.
        const [extensions] = assignments.length
            ? await pool.query(
                `SELECT ${extensionColumns} FROM assignment_extensions WHERE student_id = ? AND assignment_id IN (?)`,
                [studentId, assignments.map((item) => item.assignment_id)]
            )
            : [[]];

        // The student's own earlier attempts (kept when they submitted again).
        const [attempts] = submissions.length
            ? await pool.query(
                `SELECT att.submission_id, att.attempt_no, att.submission_text, att.file_name, att.file_size, att.submitted_at, att.late
                 FROM submission_attempts att
                 JOIN submissions s ON s.submission_id = att.submission_id
                 WHERE s.student_id = ?
                 ORDER BY att.submission_id, att.attempt_no`,
                [studentId]
            )
            : [[]];

        // Published modules, except those in a term the teacher has hidden.
        const [modules] = await pool.query(
            `SELECT m.module_id, m.class_id, m.title, m.description, m.reference_list, m.position, m.grading_period, m.handout_name, m.handout_size,
                    LEFT(MD5(m.cover_path), 12) AS cover_version
             FROM modules m
             WHERE m.class_id IN (?) AND m.published = 1 AND m.status = 'visible'
               AND NOT EXISTS (SELECT 1 FROM class_hidden_terms h WHERE h.class_id = m.class_id AND h.grading_period = m.grading_period)
             ORDER BY m.position, m.module_id`,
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
                 WHERE l.module_id IN (?) AND ${givenOrNoAssignment} AND ${shownLesson}
                 ORDER BY l.module_id, l.position, l.lesson_id`,
                [studentId, moduleIds]
            )
            : [[]];
        const [materials] = moduleIds.length
            ? await pool.query(
                `SELECT material_id, module_id, title, file_name, file_size
                 FROM module_materials WHERE module_id IN (?) ORDER BY created_at, material_id`,
                [moduleIds]
            )
            : [[]];
        const [moduleCompletions] = moduleIds.length
            ? await pool.query(
                "SELECT module_id, finished_at FROM module_completions WHERE student_id = ? AND module_id IN (?)",
                [studentId, moduleIds]
            )
            : [[]];
        const [lessonProgress] = lessons.length
            ? await pool.query(
                `SELECT lesson_id, completed_at, opened_at, updated_at, score, total, attempts
                 FROM lesson_progress
                 WHERE student_id = ? AND lesson_id IN (?)`,
                [studentId, lessons.map((item) => item.lesson_id)]
            )
            : [[]];

        const [classAnnouncements] = await pool.query(
            `SELECT a.announcement_id, a.class_id, a.title, a.content, a.audience, a.created_at,
                    CONCAT_WS(' ', u.first_name, u.middle_name, u.last_name, u.suffix) AS author_name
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
                extensions,
                modules,
                lessons,
                lessonProgress,
                moduleCompletions,
                materials,
                announcements: [...classAnnouncements, ...schoolAnnouncements],
                classmates,
                attempts
            }
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Student overview error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load subjects."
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
            return res.status(400).json({ success: false, message: "Invalid action." });
        }

        const [[assignment]] = await pool.query(
            `SELECT a.assignment_id, a.title, a.class_id, a.due_date, a.opens_at, a.allow_late, a.submission_type, a.kind, c.teacher_id, c.name AS class_name, s.subject_code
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
        if (assignment.kind === "quiz") {
            return res.status(400).json({ success: false, message: "This is a quiz. Answer its questions instead." });
        }
        // Open, or closed at the deadline unless the teacher gave this student more time.
        const [[extension]] = await pool.query(
            "SELECT status, open_until FROM assignment_extensions WHERE assignment_id = ? AND student_id = ?",
            [assignment.assignment_id, studentId]
        );
        const { open, late, message } = submissionWindow(assignment, extension);
        if (!open) return res.status(400).json({ success: false, message });

        const [[existing]] = await pool.query(
            `SELECT submission_id, status, attempts, file_name, file_path, file_type, file_size, submission_text, submitted_at, late
             FROM submissions WHERE assignment_id = ? AND student_id = ?`,
            [assignment.assignment_id, studentId]
        );

        if (existing?.status === "checked") {
            return res.status(400).json({ success: false, message: "Already graded." });
        }
        if (action === "draft" && existing?.status === "pending") {
            return res.status(400).json({ success: false, message: "Already submitted." });
        }
        if (action === "submit" && (existing?.attempts ?? 0) >= maxAttempts) {
            return res.status(400).json({ success: false, message: `No attempts remaining (${maxAttempts} used).` });
        }

        // What the teacher asked for: a written response, a file, or both.
        const type = assignment.submission_type ?? "text_file";
        if (type === "text" && req.body.file) {
            return res.status(400).json({ success: false, message: "Written answer only." });
        }
        if (type === "file" && String(req.body.text ?? "").trim()) {
            return res.status(400).json({ success: false, message: "File only." });
        }

        if (req.body.file) upload = await saveUpload("submissions", req.body.file);

        const text = req.body.text !== undefined ? String(req.body.text).trim() || null : existing?.submission_text ?? null;
        const fileName = upload?.fileName ?? existing?.file_name ?? null;
        const missingWork = action === "submit" && (
            type === "text" ? !text
                : type === "file" ? !fileName
                    : !fileName && !text
        );
        if (missingWork) {
            if (upload) await removeUpload(upload.filePath);
            return res.status(400).json({
                success: false,
                message: type === "text" ? "Write your answer before submitting."
                    : type === "file" ? "Add your file before submitting."
                        : "Add a file or a written answer before submitting."
            });
        }

        const fileColumns = upload
            ? [upload.fileName, upload.filePath, upload.fileType, upload.fileSize]
            : null;

        // Submitting again: the earlier attempt is kept, with its file, so the
        // teacher can look back at it.
        const keepsEarlierAttempt = Boolean(existing) && action === "submit" && existing.status === "pending";
        if (keepsEarlierAttempt) {
            await pool.query(
                `INSERT INTO submission_attempts
                    (submission_id, attempt_no, submission_text, file_name, file_path, file_type, file_size, submitted_at, late)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE attempt_no = attempt_no`,
                [existing.submission_id, existing.attempts, existing.submission_text, existing.file_name, existing.file_path,
                    existing.file_type, existing.file_size, existing.submitted_at, existing.late]
            );
        }

        if (existing) {
            await pool.query(
                `UPDATE submissions
                 SET status = ?,
                     attempts = attempts + ?,
                     submission_text = ?,
                     ${fileColumns ? "file_name = ?, file_path = ?, file_type = ?, file_size = ?," : ""}
                     submitted_at = IF(? = 'pending', NOW(), submitted_at),
                     late = IF(? = 'pending', ?, late),
                     teacher_viewed_at = IF(? = 'pending', NULL, teacher_viewed_at)
                 WHERE submission_id = ?`,
                [
                    action === "submit" ? "pending" : "draft",
                    action === "submit" ? 1 : 0,
                    text,
                    ...(fileColumns ?? []),
                    action === "submit" ? "pending" : "draft",
                    action === "submit" ? "pending" : "draft",
                    late ? 1 : 0,
                    action === "submit" ? "pending" : "draft",
                    existing.submission_id
                ]
            );
            if (upload && existing.file_path && !keepsEarlierAttempt) await removeUpload(existing.file_path);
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
            `SELECT submission_id, assignment_id, file_name, file_size, submission_text, status, attempts, score, feedback, submitted_at, teacher_viewed_at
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
            message: "Failed to save."
        });
    }
}


// TAKE A QUIZ assignment: body { answers } (one per question). It is checked
// at once and the score is released: one attempt, within the same deadline
// rules as any assignment. Answers back: the points each answer earned.
export async function submitQuizAssignment(req, res) {
    try {
        const studentId = req.user.user_id;
        const [[assignment]] = await pool.query(
            `SELECT a.assignment_id, a.title, a.class_id, a.due_date, a.opens_at, a.allow_late, a.kind, a.quiz, a.max_points
             FROM assignments a
             JOIN classes c ON c.class_id = a.class_id
             JOIN class_enrollments e ON e.class_id = c.class_id AND e.student_id = ?
             WHERE a.assignment_id = ? AND a.status = 'visible' AND a.assigned_at IS NOT NULL AND c.status = 'active'`,
            [studentId, req.params.id]
        );
        if (!assignment || assignment.kind !== "quiz") return res.status(404).json({ success: false, message: "Quiz not found." });

        const [[extension]] = await pool.query(
            "SELECT status, open_until FROM assignment_extensions WHERE assignment_id = ? AND student_id = ?",
            [assignment.assignment_id, studentId]
        );
        const { open, late, message } = submissionWindow(assignment, extension);
        if (!open) return res.status(400).json({ success: false, message });

        const [[existing]] = await pool.query(
            "SELECT status FROM submissions WHERE assignment_id = ? AND student_id = ?",
            [assignment.assignment_id, studentId]
        );
        if (existing && existing.status !== "draft") return res.status(400).json({ success: false, message: "You already took this quiz." });

        const questions = assignment.quiz ?? [];
        if (!Array.isArray(req.body.answers) || req.body.answers.length !== questions.length) {
            return res.status(400).json({ success: false, message: "Answer the quiz's questions." });
        }
        const { score, results } = scoreQuiz(questions, req.body.answers);

        await pool.query(
            `INSERT INTO submissions
                (assignment_id, student_id, quiz_answers, status, attempts, score, submitted_at, late, checked_at)
             VALUES (?, ?, ?, 'checked', 1, ?, NOW(), ?, NOW())
             ON DUPLICATE KEY UPDATE quiz_answers = VALUES(quiz_answers), status = 'checked', attempts = 1,
                score = VALUES(score), submitted_at = NOW(), late = VALUES(late), checked_at = NOW(), checked_by = NULL`,
            [assignment.assignment_id, studentId, JSON.stringify(results), score, late ? 1 : 0]
        );

        res.status(200).json({
            success: true,
            message: `Quiz submitted. Your score: ${score}/${assignment.max_points}`,
            data: { score, total: assignment.max_points, results }
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Submit quiz assignment error:", error);
        res.status(500).json({ success: false, message: "Failed to submit the quiz." });
    }
}


// Files a browser can show by itself; every other type is always downloaded.
const viewableFile = /\.(pdf|png|jpe?g|gif|webp|txt)$/i;

// The Content-Disposition header: "inline" shows the file in the browser,
// "attachment" saves it. The name is kept as typed (UTF-8) with a plain copy
// for old browsers.
function disposition(type, fileName) {
    const plain = String(fileName).replace(/[^\x20-\x7e]|["\\]/g, "_");
    const encoded = encodeURIComponent(fileName).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
    return `${type}; filename="${plain}"; filename*=UTF-8''${encoded}`;
}

// VIEW or DOWNLOAD a submitted file: the student who uploaded it, the class's
// teachers, or an admin. ?view=1 shows a PDF, picture or text file in the
// browser; anything else is sent as a download. The first time one of the
// class's teachers opens it, the student sees "Viewed by your teacher".
// With :attemptNo, the file of an earlier attempt (same access rules).
export async function downloadSubmissionFile(req, res) {
    try {
        const attemptNo = req.params.attemptNo;
        const [[row]] = await pool.query(
            attemptNo
                ? `SELECT sub.submission_id, sub.student_id, att.file_name, att.file_path, a.class_id,
                          (SELECT c.status FROM classes c WHERE c.class_id = a.class_id) AS class_status
                   FROM submission_attempts att
                   JOIN submissions sub ON sub.submission_id = att.submission_id
                   JOIN assignments a ON a.assignment_id = sub.assignment_id
                   WHERE att.submission_id = ? AND att.attempt_no = ?`
                : `SELECT sub.submission_id, sub.student_id, sub.file_name, sub.file_path, a.class_id,
                          (SELECT c.status FROM classes c WHERE c.class_id = a.class_id) AS class_status
                   FROM submissions sub
                   JOIN assignments a ON a.assignment_id = sub.assignment_id
                   WHERE sub.submission_id = ?`,
            [req.params.id, attemptNo]
        );

        const { role, user_id } = req.user;
        const classTeacher = Boolean(row) && role === "teacher" && Boolean(row.class_id)
            && (await getClassTeacherIds(row.class_id)).includes(user_id);
        // Files of an archived class stay saved; only the admin opens them until it is restored.
        const allowed = row && (role === "admin" || (row.class_status === "active" && (row.student_id === user_id || classTeacher)));
        const fullPath = allowed && row.file_path ? resolveUpload(row.file_path) : null;

        if (!fullPath) {
            return res.status(404).json({ success: false, message: "File not found." });
        }
        if (!(await fileOnDisk(fullPath))) return missingFile(res, role);

        if (classTeacher && !attemptNo) {
            await pool.query(
                "UPDATE submissions SET teacher_viewed_at = NOW() WHERE submission_id = ? AND teacher_viewed_at IS NULL",
                [row.submission_id]
            );
        }

        const inline = req.query.view === "1" && viewableFile.test(row.file_name);
        // From the file name, never the type the uploader claimed.
        res.type(contentTypeFor(row.file_name));
        res.set({
            "Content-Disposition": disposition(inline ? "inline" : "attachment", row.file_name),
            "Cache-Control": "private, no-store"
        });
        res.sendFile(fullPath, (error) => {
            if (error && !res.headersSent) {
                res.status(404).json({ success: false, message: "File not found." });
            }
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Download submission error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to open the file."
        });
    }
}


// A file the database lists but neither the uploads folder nor stored_files
// has (for example one uploaded before migration 061 on a host that has
// since erased its uploads folder).
const fileOnDisk = uploadOnDisk;
function missingFile(res, role) {
    return res.status(404).json({
        success: false,
        code: "FILE_MISSING",
        message: role === "student"
            ? "This file is not available right now. Please tell your teacher."
            : "This file is missing on this computer's server (backend/uploads). Upload it again, or for the sample handouts run npm run seed:handout."
    });
}

// MODULE HANDOUT: students of the class see it once the module is published
// and visible; the class's teachers and admins can always open it.
// Handout/cover access: admins, the class's teachers, and enrolled students
// while the module is published and its grading period is shown.
const moduleAccessColumns = `m.class_id, m.published, m.status,
    (SELECT c.status FROM classes c WHERE c.class_id = m.class_id) AS class_status,
    NOT EXISTS (SELECT 1 FROM class_hidden_terms h WHERE h.class_id = m.class_id AND h.grading_period = m.grading_period) AS term_shown`;

async function canOpenModule(row, { role, user_id }) {
    if (!row) return false;
    if (role === "admin") return true;
    // An archived class can't be opened until the admin restores it.
    if (row.class_status !== "active") return false;
    if (role === "teacher") return (await getClassTeacherIds(row.class_id)).includes(user_id);
    if (role !== "student" || !row.published || row.status !== "visible" || !row.term_shown) return false;
    const [[enrollment]] = await pool.query(
        "SELECT 1 FROM class_enrollments WHERE class_id = ? AND student_id = ?",
        [row.class_id, user_id]
    );
    return Boolean(enrollment);
}

export async function downloadModuleHandout(req, res) {
    try {
        const [[row]] = await pool.query(
            `SELECT ${moduleAccessColumns}, m.handout_name, m.handout_path, m.handout_type
             FROM modules m
             WHERE m.module_id = ?`,
            [req.params.id]
        );

        const { role } = req.user;
        const allowed = await canOpenModule(row, req.user);
        const fullPath = allowed && row.handout_path ? resolveUpload(row.handout_path) : null;

        if (!fullPath) {
            return res.status(404).json({ success: false, message: "Handout not found." });
        }
        if (!(await fileOnDisk(fullPath))) return missingFile(res, role);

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


// The ?v= in the URL changes with the picture, so it can be cached.
export async function getModuleCover(req, res) {
    try {
        const [[row]] = await pool.query(
            `SELECT ${moduleAccessColumns}, m.cover_path FROM modules m WHERE m.module_id = ?`,
            [req.params.id]
        );
        const fullPath = row?.cover_path && (await canOpenModule(row, req.user)) ? resolveUpload(row.cover_path) : null;
        if (!fullPath || !(await fileOnDisk(fullPath))) {
            return res.status(404).json({ success: false, message: "No cover image." });
        }
        res.set("Cache-Control", "private, max-age=604800");
        res.type("image/webp").sendFile(fullPath);
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Module cover error:", error);
        res.status(500).json({ success: false, message: "Failed to load the cover image." });
    }
}


// LESSONS: a lesson the student may open (their class's published, visible
// module), with its saved progress; null otherwise. An activity's assignment
// only counts while students can see it.
async function findStudentLesson(studentId, lessonId) {
    const [[lesson]] = await pool.query(
        `SELECT l.lesson_id, l.module_id, l.position, l.title, l.kind, l.body, a.assignment_id, l.quiz,
                l.time_limit_minutes, l.due_at, l.max_attempts,
                p.completed_at, p.score, p.total, p.attempts, p.quiz_started_at, p.opened_at
         FROM module_lessons l
         JOIN modules m ON m.module_id = l.module_id
         JOIN classes c ON c.class_id = m.class_id AND c.status = 'active'
         JOIN class_enrollments e ON e.class_id = m.class_id AND e.student_id = ?
         LEFT JOIN assignments a ON a.assignment_id = l.assignment_id
         LEFT JOIN lesson_progress p ON p.lesson_id = l.lesson_id AND p.student_id = e.student_id
         WHERE l.lesson_id = ? AND m.published = 1 AND m.status = 'visible' AND ${givenOrNoAssignment} AND ${shownLesson}
           AND NOT EXISTS (SELECT 1 FROM class_hidden_terms h WHERE h.class_id = m.class_id AND h.grading_period = m.grading_period)`,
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

const readsTo = (lesson) => lesson.kind === "reading"
    || (lesson.kind === "activity" && !lesson.assignment_id)
    || (lesson.kind === "quiz" && !quizItems(lesson).length);

const progressOf = (lesson) => ({
    completed_at: lesson.completed_at ?? null,
    score: lesson.score ?? null,
    total: lesson.total ?? null,
    attempts: lesson.attempts ?? 0
});

// One lesson page. Quiz answers stay on the server until the quiz is taken.
export async function getLesson(req, res) {
    try {
        let lesson = await findStudentLesson(req.user.user_id, req.params.id);
        if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found." });
        // The reading timer starts the first time the lesson is opened.
        if (!lesson.opened_at) {
            await pool.query(
                `INSERT INTO lesson_progress (lesson_id, student_id, opened_at) VALUES (?, ?, NOW())
                 ON DUPLICATE KEY UPDATE opened_at = COALESCE(opened_at, NOW())`,
                [lesson.lesson_id, req.user.user_id]
            );
            lesson = { ...lesson, opened_at: new Date() };
        }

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
                progress: progressOf(lesson),
                // A page the student finishes with a button rather than by
                // submitting something. There is no wait before it any more.
                reading: readsTo(lesson) ? {} : null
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

// Marks a reading done. Activities linked to an assignment and quizzes with
// questions are done when submitted instead. A reading used to be held back
// until the student had been on the page for a worked-out number of seconds;
// that wait is gone, so it can be marked finished straight away.
export async function completeLesson(req, res) {
    try {
        const lesson = await findStudentLesson(req.user.user_id, req.params.id);
        if (!lesson) return res.status(404).json({ success: false, message: "Lesson not found." });
        if ((lesson.kind === "quiz" && quizItems(lesson).length) || (lesson.kind === "activity" && lesson.assignment_id)) {
            return res.status(400).json({ success: false, message: "Complete this lesson by submitting it." });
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
            message: "Failed to save progress."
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
            return res.status(400).json({ success: false, message: "No quiz." });
        }
        let timing = quizTiming(lesson);
        if (timing.closed) return res.status(400).json({ success: false, message: "Quiz closed." });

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
            return res.status(400).json({ success: false, message: `No attempts remaining (${lesson.max_attempts} used).` });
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
            return res.status(400).json({ success: false, message: "No quiz." });
        }
        const timing = quizTiming(lesson);
        const now = Date.now();
        if (timing.limitMs) {
            if (!timing.startedAt) {
                return res.status(400).json({ success: false, message: "Quiz not started." });
            }
            if (now > timing.endsAt + quizGraceMs) {
                return res.status(400).json({ success: false, message: "Time expired." });
            }
        } else if (timing.dueAt && now > timing.dueAt + quizGraceMs) {
            return res.status(400).json({ success: false, message: "Quiz closed." });
        }
        // A running timed attempt was already allowed to start.
        if (lesson.max_attempts && (lesson.attempts ?? 0) >= lesson.max_attempts && !timing.startedAt) {
            return res.status(400).json({ success: false, message: `No attempts remaining (${lesson.max_attempts} used).` });
        }

        const validAnswer = (answer, index) =>
            (answer === null && timing.limitMs) || (Number.isInteger(answer) && answer >= 0 && answer < items[index].choices.length);
        if (!Array.isArray(answers) || answers.length !== items.length || !answers.every(validAnswer)) {
            return res.status(400).json({ success: false, message: "All questions are required." });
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


// FINISH A MODULE: pressing Finish ticks off the readings the student has
// not marked yet and records the module as finished. Work that has to be
// handed in — an activity's assignment, a quiz with questions — is never
// ticked for them; the answer names what is still outstanding so the page
// can say so without blocking the way out.
export async function finishModule(req, res) {
    try {
        const studentId = req.user.user_id;
        const [[module]] = await pool.query(
            `SELECT m.module_id, m.title FROM modules m
             JOIN classes c ON c.class_id = m.class_id AND c.status = 'active'
             JOIN class_enrollments e ON e.class_id = m.class_id AND e.student_id = ?
             WHERE m.module_id = ? AND m.published = 1 AND m.status = 'visible' AND NOT EXISTS (SELECT 1 FROM class_hidden_terms h WHERE h.class_id = m.class_id AND h.grading_period = m.grading_period)`,
            [studentId, req.params.id]
        );
        if (!module) return res.status(404).json({ success: false, message: "Module not found." });

        const [lessons] = await pool.query(
            `SELECT l.lesson_id, l.title, l.kind, l.assignment_id, COALESCE(JSON_LENGTH(l.quiz), 0) AS question_count,
                    p.completed_at, COALESCE(p.attempts, 0) AS attempts,
                    (SELECT 1 FROM submissions s WHERE s.assignment_id = l.assignment_id AND s.student_id = e.student_id
                       AND (s.status <> 'draft' OR s.score IS NOT NULL) LIMIT 1) AS submitted
             FROM module_lessons l
             JOIN modules m ON m.module_id = l.module_id
             JOIN class_enrollments e ON e.class_id = m.class_id AND e.student_id = ?
             LEFT JOIN assignments a ON a.assignment_id = l.assignment_id
             LEFT JOIN lesson_progress p ON p.lesson_id = l.lesson_id AND p.student_id = e.student_id
             WHERE l.module_id = ? AND ${givenOrNoAssignment} AND ${shownLesson}
             ORDER BY l.position, l.lesson_id`,
            [studentId, module.module_id]
        );
        // "Finish module" used to refuse and list what was left, which left a
        // student stuck on a page they had already read: the only way out was
        // to walk back through every reading and tick each one. Pressing
        // Finish now says "I have been through this", so the readings tick
        // themselves.
        //
        // Only the readings. A quiz never taken and an assignment never
        // handed in keep their real state, because a made-up attempt or
        // submission would show up in the gradebook and in Mastery as work
        // the student never did. Finishing a module is a place marker, not a
        // grade, so it does not pretend otherwise.
        const readings = lessons.filter(
            (lesson) =>
                !lesson.completed_at
                && !(lesson.kind === "activity" && lesson.assignment_id)
                && !(lesson.kind === "quiz" && lesson.question_count > 0)
        );
        if (readings.length) {
            await pool.query(
                `INSERT INTO lesson_progress (lesson_id, student_id, completed_at)
                 VALUES ?
                 ON DUPLICATE KEY UPDATE completed_at = COALESCE(completed_at, VALUES(completed_at))`,
                [readings.map((lesson) => [lesson.lesson_id, studentId, new Date()])]
            );
        }

        await pool.query(
            "INSERT IGNORE INTO module_completions (module_id, student_id) VALUES (?, ?)",
            [module.module_id, studentId]
        );

        // What is still genuinely outstanding, so the page can say so plainly
        // instead of standing in the way.
        const outstanding = lessons.filter((lesson) =>
            lesson.kind === "activity" && lesson.assignment_id ? !lesson.submitted
                : lesson.kind === "quiz" && lesson.question_count > 0 ? !(lesson.attempts > 0)
                    : false
        );
        res.json({
            success: true,
            message: outstanding.length
                ? `You finished ${module.title}. Still to hand in: ${outstanding.map((lesson) => lesson.title).join(", ")}.`
                : `You finished ${module.title}.`,
            outstanding: outstanding.map((lesson) => lesson.lesson_id)
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Finish module error:", error);
        res.status(500).json({ success: false, message: "Failed to finish the module." });
    }
}


// A TEACHER'S MATERIAL: the same rules as the module handout. Students of the
// class open it while the module is published and its term is shown; the
// class's teachers and admins can always open it.
export async function downloadModuleMaterial(req, res) {
    try {
        const [[row]] = await pool.query(
            `SELECT mm.file_name, mm.file_path, m.class_id, m.published, m.status,
                    (SELECT c.status FROM classes c WHERE c.class_id = m.class_id) AS class_status, NOT EXISTS (SELECT 1 FROM class_hidden_terms h WHERE h.class_id = m.class_id AND h.grading_period = m.grading_period) AS term_shown
             FROM module_materials mm
             JOIN modules m ON m.module_id = mm.module_id
             WHERE mm.material_id = ?`,
            [req.params.id]
        );
        const { role, user_id } = req.user;
        let allowed = Boolean(row) && role === "admin";
        if (row && role !== "admin" && row.class_status !== "active") {
            allowed = false;
        } else if (row && role === "teacher") {
            allowed = (await getClassTeacherIds(row.class_id)).includes(user_id);
        } else if (row && role === "student" && row.published && row.status === "visible" && row.term_shown) {
            const [[enrollment]] = await pool.query(
                "SELECT 1 FROM class_enrollments WHERE class_id = ? AND student_id = ?",
                [row.class_id, user_id]
            );
            allowed = Boolean(enrollment);
        }
        const fullPath = allowed ? resolveUpload(row.file_path) : null;
        if (!fullPath) return res.status(404).json({ success: false, message: "File not found." });
        if (!(await fileOnDisk(fullPath))) return missingFile(res, role);

        res.type(contentTypeFor(row.file_name));
        res.download(fullPath, row.file_name, (error) => {
            if (error && !res.headersSent) res.status(404).json({ success: false, message: "File not found." });
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Download module material error:", error);
        res.status(500).json({ success: false, message: "Failed to open the file." });
    }
}
