import fs from "fs/promises";
import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { getClassStudentIds, notifyUsers } from "../utils/notify.js";
import { taughtBy } from "../utils/classAccess.js";
import { shownLesson, syncLessonRows } from "../utils/lessons.js";
import { currentGradingPeriod, gradingPeriods } from "../utils/gradingPeriods.js";
import { handoutExtensions, removeUpload, resolveUpload, saveUpload, UploadError, uploadOnDisk } from "../utils/files.js";
import { saveCoverImage } from "../utils/images.js";
import { attachRubrics, cleanRubric, rescaleRubric, rubricScores, syncActivityPoints } from "../utils/rubric.js";
import { rejectInappropriate } from "../utils/profanity.js";
import { extensionColumns } from "../utils/extensions.js";
import { cleanQuiz, moduleQuestionBank } from "../utils/quiz.js";

// Returns the class if it is active and taught (or co-taught) by this teacher, otherwise null.
async function findOwnClass(teacherId, classId) {
    const [rows] = await pool.query(
        `SELECT c.class_id, c.name, c.subject_id, s.subject_name, s.subject_code
         FROM classes c
         JOIN subjects s ON s.subject_id = c.subject_id
         WHERE c.class_id = ? AND ${taughtBy} AND c.status = 'active'`,
        [classId, teacherId, teacherId]
    );
    return rows[0] ?? null;
}

async function findOwnAssignment(teacherId, assignmentId) {
    const [rows] = await pool.query(
        `SELECT a.assignment_id, a.title, a.description, a.class_id, a.module_id, a.max_points, a.rubric, a.kind, a.quiz, a.assigned_at,
                c.subject_id, s.subject_code, s.subject_name, c.name AS class_name
         FROM assignments a
         JOIN classes c ON c.class_id = a.class_id
         JOIN subjects s ON s.subject_id = c.subject_id
         WHERE a.assignment_id = ? AND ${taughtBy} AND a.status <> 'archived' AND c.status = 'active'`,
        [assignmentId, teacherId, teacherId]
    );
    return rows[0] ?? null;
}

async function findOwnModule(teacherId, moduleId) {
    const [rows] = await pool.query(
        `SELECT m.module_id, m.title, m.class_id, m.lessons, m.grading_period
         FROM modules m
         JOIN classes c ON c.class_id = m.class_id
         WHERE m.module_id = ? AND ${taughtBy} AND m.status <> 'archived' AND c.status = 'active'`,
        [moduleId, teacherId, teacherId]
    );
    return rows[0] ?? null;
}

function notFound(res, message) {
    return res.status(404).json({ success: false, message });
}

function badRequest(res, message) {
    return res.status(400).json({ success: false, message });
}

// A problem the teacher can fix, reported as a 400 with this message.
class UserError extends Error {}

// `needsDue`: given assignments need a deadline; pre-made ones have none yet.
// What students hand in: a written response, a file, or both.
const submissionTypes = ["text", "file", "text_file"];

// A quiz's points are its questions' points added up (see quizPoints).
function validateAssignment(body, { needsDue = true, quizTotal = null } = {}) {
    const maxPoints = Number(body.max_points ?? 100);
    if (!body.title?.trim()) return "Assignment title is required.";
    if (body.title.trim().length > 100) return "Title: maximum 100 characters.";
    if (needsDue && (!body.due_date || Number.isNaN(new Date(body.due_date).getTime()))) return "Invalid due date.";
    if (needsDue && body.opens_at) {
        const opens = new Date(body.opens_at).getTime();
        if (Number.isNaN(opens)) return "Invalid start date.";
        if (opens >= new Date(body.due_date).getTime()) return "The start must be before the deadline.";
    }
    if (quizTotal !== null) {
        if (quizTotal > 100) return `The questions add up to ${quizTotal} points. A quiz can be worth at most 100.`;
    } else if (!Number.isInteger(maxPoints) || maxPoints < 10 || maxPoints > 100) return "Points must be 10 to 100.";
    if (body.grading_period && !gradingPeriods.includes(body.grading_period)) return "Invalid grading period.";
    if (body.submission_type && !submissionTypes.includes(body.submission_type)) return "Submission type is required.";
    return "";
}

async function notifyModulePublished(classId, title) {
    const [[classRecord]] = await pool.query(
        `SELECT s.subject_name, s.subject_code FROM classes c JOIN subjects s ON s.subject_id = c.subject_id WHERE c.class_id = ?`,
        [classId]
    );
    await notifyUsers(await getClassStudentIds(classId), {
        title: classRecord.subject_name,
        message: `New module published: ${title}`,
        category: "Course",
        page: "Modules",
        courseCode: classRecord.subject_code,
        courseTab: "Modules"
    });
}

// A module's references, one per line (up to 20, each up to 300
// characters), or null when there are none.
function cleanReferences(value) {
    const lines = String(value ?? "")
        .split("\n")
        .map((line) => line.replace(/\s+/g, " ").trim().slice(0, 300))
        .filter(Boolean)
        .slice(0, 20);
    return lines.length ? lines.join("\n") : null;
}

function cleanLessons(lessons) {
    return (Array.isArray(lessons) ? lessons : [])
        .map((lesson) => String(lesson).trim())
        .filter(Boolean)
        .slice(0, 50);
}


// OVERVIEW: everything the teacher portal renders, for the classes this teacher handles.
export async function getOverview(req, res) {
    try {
        const teacherId = req.user.user_id;

        const [classes] = await pool.query(
            `SELECT c.class_id, c.name, c.schedule, c.subject_id, s.subject_code, s.subject_name
             FROM classes c
             JOIN subjects s ON s.subject_id = c.subject_id
             WHERE ${taughtBy} AND c.status = 'active'
             ORDER BY s.subject_name, c.name`,
            [teacherId, teacherId]
        );

        const classIds = classes.map((item) => item.class_id);
        if (classIds.length === 0) {
            return res.status(200).json({
                success: true,
                data: { classes: [], roster: [], assignments: [], submissions: [], extensions: [], modules: [], announcements: [], hiddenTerms: [], lessonProgress: [], moduleCompletions: [], materials: [], competencies: [], attempts: [] }
            });
        }

        const [roster] = await pool.query(
            `SELECT e.class_id, e.enrolled_at, u.user_id, u.first_name, u.last_name, p.lrn
             FROM class_enrollments e
             JOIN users u ON u.user_id = e.student_id
             LEFT JOIN user_profiles p ON p.user_id = u.user_id
             WHERE e.class_id IN (?) AND u.status = 'active'
             ORDER BY u.last_name, u.first_name`,
            [classIds]
        );

        const [assignments] = await pool.query(
            `SELECT assignment_id, class_id, module_id, title, description, due_date, allow_late, max_points,
                    grading_period, competency, submission_type, kind, quiz, rubric, status, opens_at, assigned_at, created_at
             FROM assignments
             WHERE class_id IN (?) AND status <> 'archived'
             ORDER BY due_date, assignment_id`,
            [classIds]
        );
        await attachRubrics(pool, assignments);

        const assignmentIds = assignments.map((item) => item.assignment_id);
        const [submissions] = assignmentIds.length
            ? await pool.query(
                `SELECT submission_id, assignment_id, student_id, file_name, file_path, file_size,
                        submission_text, quiz_answers, status, attempts, score, rubric_scores, feedback, submitted_at, late, checked_at, teacher_viewed_at
                 FROM submissions
                 WHERE assignment_id IN (?) AND status <> 'draft'`,
                [assignmentIds]
            )
            : [[]];

        // Late-work requests and per-student openings and closings.
        const [extensions] = assignmentIds.length
            ? await pool.query(`SELECT ${extensionColumns} FROM assignment_extensions WHERE assignment_id IN (?)`, [assignmentIds])
            : [[]];

        // Earlier attempts of these submissions (kept when a student submits again).
        const submissionIds = submissions.map((row) => row.submission_id);
        const [attempts] = submissionIds.length
            ? await pool.query(
                `SELECT submission_id, attempt_no, submission_text, file_name, file_size, submitted_at, late
                 FROM submission_attempts
                 WHERE submission_id IN (?)
                 ORDER BY submission_id, attempt_no`,
                [submissionIds]
            )
            : [[]];

        // Older submissions were saved without their size: read it from the
        // file once and keep it.
        for (const row of submissions) {
            if (!row.file_path || row.file_size !== null) continue;
            const fullPath = resolveUpload(row.file_path);
            const stat = (await uploadOnDisk(fullPath)) ? await fs.stat(fullPath).catch(() => null) : null;
            if (!stat) continue;
            row.file_size = stat.size;
            await pool.query("UPDATE submissions SET file_size = ? WHERE submission_id = ?", [stat.size, row.submission_id]);
        }

        // Learning competencies already used in these subjects (by any
        // teacher), for the assignment form's list.
        const [competencies] = await pool.query(
            `SELECT DISTINCT subject_id, competency
             FROM assignments
             WHERE subject_id IN (SELECT subject_id FROM classes WHERE class_id IN (?))
               AND competency IS NOT NULL AND competency <> '' AND status <> 'archived'
             ORDER BY competency`,
            [classIds]
        );

        const [modules] = await pool.query(
            `SELECT module_id, class_id, title, description, reference_list, lessons, position, grading_period, published, status,
                    handout_name, handout_size, LEFT(MD5(cover_path), 12) AS cover_version
             FROM modules
             WHERE class_id IN (?) AND status <> 'archived'
             ORDER BY position, module_id`,
            [classIds]
        );

        // Archived modules, so the teacher can restore one archived by mistake.
        const [archivedModules] = await pool.query(
            `SELECT module_id, class_id, title, grading_period, updated_at
             FROM modules
             WHERE class_id IN (?) AND status = 'archived'
             ORDER BY updated_at DESC`,
            [classIds]
        );

        const [lessons] = await pool.query(
            `SELECT l.lesson_id, l.module_id, l.position, l.title, l.kind, l.assignment_id,
                    l.time_limit_minutes, l.due_at, l.max_attempts,
                    COALESCE(JSON_LENGTH(l.quiz), 0) AS question_count
             FROM module_lessons l
             JOIN modules m ON m.module_id = l.module_id
             WHERE m.class_id IN (?) AND m.status <> 'archived' AND ${shownLesson}
             ORDER BY l.module_id, l.position`,
            [classIds]
        );
        // The module's list of page titles leaves out the hidden quiz pages too.
        const [quizPages] = modules.length
            ? await pool.query("SELECT module_id, title FROM module_lessons WHERE kind = 'quiz' AND module_id IN (?)", [modules.map((module) => module.module_id)])
            : [[]];
        const quizTitles = new Set(quizPages.map((row) => `${row.module_id}:${row.title}`));
        for (const module of modules) {
            if (Array.isArray(module.lessons)) module.lessons = module.lessons.filter((title) => !quizTitles.has(`${module.module_id}:${title}`));
        }

        const [announcements] = await pool.query(
            `SELECT announcement_id, class_id, title, content, created_at
             FROM announcements
             WHERE class_id IN (?) AND status = 'published'
             ORDER BY created_at DESC`,
            [classIds]
        );

        // Each student's lesson progress and finished modules, for "who finished".
        const [lessonProgress] = await pool.query(
            `SELECT p.lesson_id, p.student_id, p.completed_at, p.attempts
             FROM lesson_progress p
             JOIN module_lessons l ON l.lesson_id = p.lesson_id
             JOIN modules m ON m.module_id = l.module_id
             WHERE m.class_id IN (?) AND m.status <> 'archived' AND ${shownLesson}`,
            [classIds]
        );
        const [moduleCompletions] = await pool.query(
            `SELECT mc.module_id, mc.student_id, mc.finished_at
             FROM module_completions mc
             JOIN modules m ON m.module_id = mc.module_id
             WHERE m.class_id IN (?)`,
            [classIds]
        );

        const [materials] = await pool.query(
            `SELECT mm.material_id, mm.module_id, mm.title, mm.file_name, mm.file_size, mm.created_at
             FROM module_materials mm
             JOIN modules m ON m.module_id = mm.module_id
             WHERE m.class_id IN (?) AND m.status <> 'archived'
             ORDER BY mm.created_at, mm.material_id`,
            [classIds]
        );

        const [hiddenTerms] = await pool.query(
            "SELECT class_id, grading_period FROM class_hidden_terms WHERE class_id IN (?)",
            [classIds]
        );

        res.status(200).json({
            success: true,
            data: { classes, roster, assignments, submissions, extensions, modules, archivedModules, lessons, announcements, hiddenTerms, lessonProgress, moduleCompletions, materials, competencies, attempts }
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Teacher overview error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load classes."
        });
    }
}


// An assignment added to a module gets its own activity page there, titled
// like the assignment and listed with the module's lessons. Its content is
// the instructions, one paragraph per blank-line-separated block.
function assignmentPage(description) {
    const paragraphs = String(description ?? "")
        .split(/\n\s*\n/)
        .map((text) => text.trim())
        .filter(Boolean);
    return (paragraphs.length ? paragraphs : ["Complete this assignment and submit your work in the Assignments tab."])
        .map((text) => ["p", text]);
}

const lessonTitlesOf = (module) => (Array.isArray(module.lessons) ? module.lessons : []);

// The page an assignment added to a module has (same title), if any.
async function findAssignmentPage(db, assignment, title = assignment.title) {
    if (!assignment.module_id) return null;
    const [[page]] = await db.query(
        `SELECT l.lesson_id, m.module_id, m.lessons
         FROM module_lessons l
         JOIN modules m ON m.module_id = l.module_id
         WHERE l.assignment_id = ? AND l.module_id = ? AND l.title = ?
         FOR UPDATE`,
        [assignment.assignment_id, assignment.module_id, title]
    );
    return page ?? null;
}

async function notifyAssignmentGiven(assignment) {
    await notifyUsers(await getClassStudentIds(assignment.class_id), {
        title: assignment.subject_name,
        message: `New assignment: ${assignment.title}`,
        category: "Assignment",
        page: "Modules",
        courseCode: assignment.subject_code,
        courseTab: "Assignments"
    });
}

// Runs `work(connection)` in a transaction.
async function inTransaction(work) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const result = await work(connection);
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}


// "Minerals & Rocks" and "minerals and rocks" are one competency: a name that
// matches one already used in the subject takes that spelling.
const competencyKey = (name) => String(name ?? "").toLowerCase().replace(/&/g, " and ").replace(/\s+/g, " ").trim();
async function subjectCompetency(subjectId, raw) {
    const name = String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, 150);
    if (!name) return null;
    const [rows] = await pool.query(
        "SELECT DISTINCT competency FROM assignments WHERE subject_id = ? AND competency IS NOT NULL",
        [subjectId]
    );
    return rows.find((row) => competencyKey(row.competency) === competencyKey(name))?.competency ?? name;
}

// CREATE ASSIGNMENT in one of the teacher's classes.
// body: title, description, due_date, max_points, grading_period, competency,
//       module_id (optional: the module it belongs to; its term is used),
//       give (default true; false saves it as pre-made, without a deadline)
export async function createAssignment(req, res) {
    try {
        const classRecord = await findOwnClass(req.user.user_id, req.params.classId);
        if (!classRecord) return notFound(res, "Class not found.");

        const give = req.body.give !== false;
        const isQuiz = req.body.kind === "quiz";
        const quiz = isQuiz ? cleanQuiz(req.body.quiz) : null;
        if (quiz?.error) return badRequest(res, quiz.error);
        const problem = validateAssignment(req.body, { needsDue: give, quizTotal: quiz?.total ?? null })
            || (give && new Date(req.body.due_date).getTime() <= Date.now() ? "The deadline must be later than now." : "");
        if (problem) return badRequest(res, problem);
        const maxPoints = quiz ? quiz.total : Number(req.body.max_points ?? 100);
        // A quiz is checked by the server, so it has no rubric.
        const rubric = isQuiz ? { value: null } : cleanRubric(req.body.rubric, maxPoints);
        if (rubric.error) return badRequest(res, rubric.error);
        const title = req.body.title.trim();
        const competency = await subjectCompetency(classRecord.subject_id, req.body.competency);

        let moduleRecord = null;
        if (req.body.module_id) {
            moduleRecord = await findOwnModule(req.user.user_id, req.body.module_id);
            if (!moduleRecord || moduleRecord.class_id !== classRecord.class_id) {
                return badRequest(res, "Choose a module from this class.");
            }
        }

        const assignmentId = await inTransaction(async (connection) => {
            let lessons = [];
            if (moduleRecord) {
                const [[module]] = await connection.query("SELECT lessons FROM modules WHERE module_id = ? FOR UPDATE", [moduleRecord.module_id]);
                lessons = lessonTitlesOf(module);
                if (lessons.includes(title)) {
                    throw new UserError(`“${moduleRecord.title}” already has a page named “${title}”. Use a different title.`);
                }
                if (lessons.length >= 50) throw new UserError("Maximum 50 pages per module.");
            }

            const [result] = await connection.query(
                `INSERT INTO assignments
                    (subject_id, class_id, module_id, created_by, title, description, due_date, opens_at, allow_late, max_points, grading_period, competency, submission_type, kind, quiz, rubric, assigned_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    classRecord.subject_id,
                    classRecord.class_id,
                    moduleRecord?.module_id ?? null,
                    req.user.user_id,
                    title,
                    req.body.description || null,
                    give ? new Date(req.body.due_date) : null,
                    give && req.body.opens_at ? new Date(req.body.opens_at) : null,
                    req.body.allow_late === false ? 0 : 1,
                    maxPoints,
                    moduleRecord?.grading_period ?? (req.body.grading_period || currentGradingPeriod()),
                    competency,
                    req.body.submission_type || "text_file",
                    isQuiz ? "quiz" : "activity",
                    quiz ? JSON.stringify(quiz.questions) : null,
                    rubric.value ? JSON.stringify(rubric.value) : null,
                    give ? new Date() : null
                ]
            );

            if (moduleRecord) {
                lessons = [...lessons, title];
                await connection.query("UPDATE modules SET lessons = ? WHERE module_id = ?", [JSON.stringify(lessons), moduleRecord.module_id]);
                await connection.query(
                    `INSERT INTO module_lessons (module_id, position, title, kind, body, assignment_id)
                     VALUES (?, ?, ?, 'activity', ?, ?)`,
                    [moduleRecord.module_id, lessons.length, title, JSON.stringify(assignmentPage(req.body.description)), result.insertId]
                );
            }
            return result.insertId;
        });

        await logActivity(req, give ? "Assignment created" : "Pre-made assignment created", `${title} • ${classRecord.name}`, "Content");
        if (give) await notifyAssignmentGiven({ ...classRecord, title });

        res.status(201).json({
            success: true,
            message: give ? "Assignment created." : "Assignment saved. Give it to the class when you are ready.",
            data: { assignment_id: assignmentId }
        });

    } catch (error) {
        if (error instanceof UserError) return badRequest(res, error.message);
        if (dbErrorResponse(res, error)) return;
        console.error("Create assignment error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create assignment."
        });
    }
}


// UPDATE ASSIGNMENT. A pre-made assignment keeps no deadline until it is
// given; an assignment in a module keeps its module's grading period.
export async function updateAssignment(req, res) {
    try {
        const assignment = await findOwnAssignment(req.user.user_id, req.params.id);
        if (!assignment) return notFound(res, "Assignment not found.");

        const given = Boolean(assignment.assigned_at);
        const isQuiz = assignment.kind === "quiz";
        const quiz = isQuiz ? cleanQuiz(req.body.quiz) : null;
        if (quiz?.error) return badRequest(res, quiz.error);
        const problem = validateAssignment(req.body, { needsDue: given, quizTotal: quiz?.total ?? null });
        if (problem) return badRequest(res, problem);
        const title = req.body.title.trim();
        // Answers already checked against these questions: they stay as they are.
        // (Both through cleanQuiz: MySQL reorders the keys of stored JSON.)
        if (isQuiz && JSON.stringify(quiz.questions) !== JSON.stringify(cleanQuiz(assignment.quiz).questions)) {
            const [[taken]] = await pool.query("SELECT COUNT(*) AS count FROM submissions WHERE assignment_id = ? AND quiz_answers IS NOT NULL", [assignment.assignment_id]);
            if (Number(taken.count) > 0) {
                return badRequest(res, "Students have already taken this quiz, so its questions can no longer be changed. You can still change the title, instructions and deadline.");
            }
        }

        const maxPoints = quiz ? quiz.total : Number(req.body.max_points ?? 100);
        const [[highest]] = await pool.query(
            "SELECT MAX(score) AS score FROM submissions WHERE assignment_id = ?",
            [assignment.assignment_id]
        );
        if (highest.score !== null && Number(highest.score) > maxPoints) {
            return badRequest(res, `A student already has ${Number(highest.score)} points. Points cannot be lower than that.`);
        }
        // A rubric left out of the request keeps the stored one, scaled to the new points.
        const rubric = isQuiz ? { value: null } : cleanRubric(req.body.rubric, maxPoints);
        if (rubric.error) return badRequest(res, rubric.error);
        const storedRubric = rubric.keep ? rescaleRubric(assignment.rubric, maxPoints) : rubric.value;

        let gradingPeriod = req.body.grading_period || currentGradingPeriod();
        if (assignment.module_id) {
            const [[module]] = await pool.query("SELECT grading_period FROM modules WHERE module_id = ?", [assignment.module_id]);
            if (module) gradingPeriod = module.grading_period;
        }

        await inTransaction(async (connection) => {
            await connection.query(
                `UPDATE assignments
                 SET title = ?, description = ?, due_date = ?, opens_at = ?, allow_late = ?, max_points = ?, grading_period = ?, competency = ?,
                     submission_type = COALESCE(?, submission_type), rubric = ?, quiz = COALESCE(?, quiz)
                 WHERE assignment_id = ?`,
                [
                    title,
                    req.body.description || null,
                    given ? new Date(req.body.due_date) : null,
                    given && req.body.opens_at ? new Date(req.body.opens_at) : null,
                    req.body.allow_late === false ? 0 : 1,
                    maxPoints,
                    gradingPeriod,
                    await subjectCompetency(assignment.subject_id, req.body.competency),
                    req.body.submission_type || null,
                    storedRubric ? JSON.stringify(storedRubric) : null,
                    quiz ? JSON.stringify(quiz.questions) : null,
                    assignment.assignment_id
                ]
            );

            // An assignment added to a module: its page follows the new title
            // and instructions.
            const page = await findAssignmentPage(connection, assignment);
            if (page) {
                const lessons = lessonTitlesOf(page);
                if (title !== assignment.title && lessons.includes(title)) {
                    throw new UserError("Page title already exists.");
                }
                await connection.query(
                    "UPDATE module_lessons SET title = ?, body = ? WHERE lesson_id = ?",
                    [title, JSON.stringify(assignmentPage(req.body.description)), page.lesson_id]
                );
                await connection.query(
                    "UPDATE modules SET lessons = ? WHERE module_id = ?",
                    [JSON.stringify(lessons.map((item) => (item === assignment.title ? title : item))), page.module_id]
                );
            }
        });
        // The linked activity page's rubric follows the new points.
        await syncActivityPoints(pool, assignment.assignment_id);

        await logActivity(req, "Assignment updated", title, "Content");

        res.status(200).json({
            success: true,
            message: "Assignment updated."
        });

    } catch (error) {
        if (error instanceof UserError) return badRequest(res, error.message);
        if (dbErrorResponse(res, error)) return;
        console.error("Update assignment error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update assignment."
        });
    }
}


// GIVE a pre-made assignment to the class: body { due_date, opens_at?, max_points?, allow_late? }.
// Students see it (and its activity page) from now on; they can submit from opens_at.
export async function giveAssignment(req, res) {
    try {
        const assignment = await findOwnAssignment(req.user.user_id, req.params.id);
        if (!assignment) return notFound(res, "Assignment not found.");
        if (assignment.assigned_at) return badRequest(res, "This assignment was already given. Edit it to change the deadline.");

        const dueDate = new Date(req.body.due_date);
        if (!req.body.due_date || Number.isNaN(dueDate.getTime())) return badRequest(res, "Choose the deadline date and time.");
        if (dueDate.getTime() <= Date.now()) return badRequest(res, "The deadline must be later than now.");
        const opensAt = req.body.opens_at ? new Date(req.body.opens_at) : null;
        if (opensAt && Number.isNaN(opensAt.getTime())) return badRequest(res, "Invalid start date.");
        if (opensAt && opensAt.getTime() >= dueDate.getTime()) return badRequest(res, "The start must be before the deadline.");
        // A quiz is worth its questions' points.
        const maxPoints = assignment.kind === "quiz" ? assignment.max_points : Number(req.body.max_points ?? assignment.max_points);
        if (assignment.kind !== "quiz" && (!Number.isInteger(maxPoints) || maxPoints < 10 || maxPoints > 100)) {
            return badRequest(res, "Points must be 10 to 100.");
        }

        const [result] = await pool.query(
            "UPDATE assignments SET due_date = ?, opens_at = ?, max_points = ?, allow_late = ?, rubric = ?, assigned_at = NOW() WHERE assignment_id = ? AND assigned_at IS NULL",
            [
                dueDate,
                opensAt,
                maxPoints,
                req.body.allow_late === false ? 0 : 1,
                assignment.rubric ? JSON.stringify(rescaleRubric(assignment.rubric, maxPoints)) : null,
                assignment.assignment_id
            ]
        );
        if (result.affectedRows === 0) return badRequest(res, "This assignment was already given.");
        await syncActivityPoints(pool, assignment.assignment_id);

        await logActivity(req, "Assignment given", `${assignment.title} • ${assignment.class_name}`, "Content");
        await notifyAssignmentGiven(assignment);

        res.status(200).json({ success: true, message: "Assignment given." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Give assignment error:", error);
        res.status(500).json({ success: false, message: "Failed to give the assignment." });
    }
}


// TAKE BACK an assignment given by mistake, before any student has started
// it: it becomes pre-made again (no deadline, hidden from students).
export async function takeBackAssignment(req, res) {
    try {
        const assignment = await findOwnAssignment(req.user.user_id, req.params.id);
        if (!assignment) return notFound(res, "Assignment not found.");
        if (!assignment.assigned_at) return badRequest(res, "This assignment has not been given yet.");

        const [[started]] = await pool.query("SELECT COUNT(*) AS count FROM submissions WHERE assignment_id = ?", [assignment.assignment_id]);
        if (Number(started.count) > 0) {
            return badRequest(res, "Students have already started or submitted this assignment, so it cannot be taken back. You can archive it instead.");
        }

        await pool.query(
            "UPDATE assignments SET assigned_at = NULL, due_date = NULL, opens_at = NULL WHERE assignment_id = ?",
            [assignment.assignment_id]
        );
        await logActivity(req, "Assignment taken back", `${assignment.title} • ${assignment.class_name}`, "Content");

        res.status(200).json({ success: true, message: "Assignment taken back." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Take back assignment error:", error);
        res.status(500).json({ success: false, message: "Failed to take back the assignment." });
    }
}


// ARCHIVE ASSIGNMENT ("delete" keeps the record and its grades). An
// assignment added to a module also leaves the module's page list.
export async function archiveAssignment(req, res) {
    try {
        const assignment = await findOwnAssignment(req.user.user_id, req.params.id);
        if (!assignment) return notFound(res, "Assignment not found.");

        await inTransaction(async (connection) => {
            await connection.query("UPDATE assignments SET status = 'archived' WHERE assignment_id = ?", [assignment.assignment_id]);
            const page = await findAssignmentPage(connection, assignment);
            if (page) {
                await connection.query("DELETE FROM module_lessons WHERE lesson_id = ?", [page.lesson_id]);
                await connection.query(
                    "UPDATE modules SET lessons = ? WHERE module_id = ?",
                    [JSON.stringify(lessonTitlesOf(page).filter((item) => item !== assignment.title)), page.module_id]
                );
            }
        });
        await logActivity(req, "Assignment archived", assignment.title, "Content");

        res.status(200).json({
            success: true,
            message: "Assignment archived."
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Archive assignment error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to archive assignment."
        });
    }
}


// QUIZ BANK: a module's knowledge-check questions, ready to add to a quiz.
export async function getModuleQuizBank(req, res) {
    try {
        const module = await findOwnModule(req.user.user_id, req.params.id);
        if (!module) return notFound(res, "Module not found.");
        res.status(200).json({ success: true, data: await moduleQuestionBank(pool, module.module_id) });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Quiz bank error:", error);
        res.status(500).json({ success: false, message: "Failed to load the module's questions." });
    }
}


// OPEN OR CLOSE AN ASSIGNMENT FOR CHOSEN STUDENTS (late work when a student
// gives the teacher a valid reason). body { student_ids, action, open_until?, note? }:
//   open   they can submit until open_until (work is still marked late)
//   close  they cannot submit
//   clear  back to the class's deadline and late-work setting
// Students who already submitted are skipped by "open".
const extensionActions = ["open", "close", "clear"];
export async function setExtensions(req, res) {
    try {
        const assignment = await findOwnAssignment(req.user.user_id, req.params.id);
        if (!assignment) return notFound(res, "Assignment not found.");
        if (!assignment.assigned_at) return badRequest(res, "Give this assignment to the class first.");
        const { action } = req.body;
        if (!extensionActions.includes(action)) return badRequest(res, "Invalid action.");

        const ids = [...new Set([].concat(req.body.student_ids ?? []).map(Number).filter(Number.isInteger))];
        if (!ids.length) return badRequest(res, "Choose at least one student.");
        const [enrolled] = await pool.query(
            "SELECT student_id FROM class_enrollments WHERE class_id = ? AND student_id IN (?)",
            [assignment.class_id, ids]
        );
        if (enrolled.length !== ids.length) return badRequest(res, "Choose students from this class.");

        const until = new Date(req.body.open_until);
        if (action === "open") {
            if (!req.body.open_until || Number.isNaN(until.getTime())) return badRequest(res, "Choose until when they can submit.");
            if (until.getTime() <= Date.now()) return badRequest(res, "The new deadline must be later than now.");
        }
        const note = String(req.body.note ?? "").replace(/\s+/g, " ").trim().slice(0, 500) || null;

        // Opening is for students who still have nothing handed in.
        let students = ids;
        if (action === "open") {
            const [done] = await pool.query(
                "SELECT student_id FROM submissions WHERE assignment_id = ? AND student_id IN (?) AND status <> 'draft'",
                [assignment.assignment_id, ids]
            );
            const submitted = new Set(done.map((row) => row.student_id));
            students = ids.filter((id) => !submitted.has(id));
            if (!students.length) return badRequest(res, "These students already submitted this assignment.");
        }

        if (action === "clear") {
            await pool.query("DELETE FROM assignment_extensions WHERE assignment_id = ? AND student_id IN (?)", [assignment.assignment_id, students]);
        } else {
            await pool.query(
                `INSERT INTO assignment_extensions (assignment_id, student_id, status, open_until, teacher_note, decided_at, decided_by)
                 VALUES ?
                 ON DUPLICATE KEY UPDATE status = VALUES(status), open_until = VALUES(open_until),
                    teacher_note = VALUES(teacher_note), decided_at = NOW(), decided_by = VALUES(decided_by)`,
                [students.map((id) => [assignment.assignment_id, id, action === "open" ? "open" : "closed", action === "open" ? until : null, note, new Date(), req.user.user_id])]
            );
        }

        const when = until.toLocaleString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
        await notifyUsers(students, {
            title: assignment.title,
            message: {
                open: `Your teacher opened this assignment for you. Submit by ${when}.${note ? ` ${note}` : ""}`,
                close: `Your teacher closed this assignment for you.${note ? ` ${note}` : ""}`,
                clear: "Your teacher set this assignment back to the class deadline."
            }[action],
            category: "Assignment",
            page: "Modules",
            courseCode: assignment.subject_code,
            courseTab: "Assignments"
        });
        await logActivity(req, `Assignment ${action === "clear" ? "set back to the class deadline" : `${action === "open" ? "opened" : "closed"}`} for students`, `${assignment.title} • ${students.length} student(s)`, "Content");

        res.status(200).json({ success: true, message: "Saved.", data: { count: students.length, skipped: ids.length - students.length } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Set extensions error:", error);
        res.status(500).json({ success: false, message: "Failed to save." });
    }
}


// SAVE GRADE for one student on one assignment. Only work the student has
// handed in can be graded: nothing submitted (or only a draft) is refused.
export async function saveGrade(req, res) {
    try {
        const assignment = await findOwnAssignment(req.user.user_id, req.params.id);
        if (!assignment) return notFound(res, "Assignment not found.");
        if (!assignment.assigned_at) return badRequest(res, "Give this assignment to the class before grading it.");

        const studentId = Number(req.params.studentId);
        const [enrolled] = await pool.query(
            "SELECT 1 FROM class_enrollments WHERE class_id = ? AND student_id = ?",
            [assignment.class_id, studentId]
        );
        if (enrolled.length === 0) return notFound(res, "This student is not enrolled in the class.");

        const [[work]] = await pool.query(
            "SELECT status, file_name, submission_text, quiz_answers FROM submissions WHERE assignment_id = ? AND student_id = ?",
            [assignment.assignment_id, studentId]
        );
        if (!work || work.status === "draft" || !(work.file_name || work.submission_text || work.quiz_answers)) {
            return badRequest(res, "This student has not submitted this assignment yet. It can be graded once they submit.");
        }

        // With a rubric the typed score is split over its criteria by their
        // points, and kept as the grade's breakdown.
        const [{ rubric }] = await attachRubrics(pool, [{ ...assignment }]);
        let breakdown = null;
        const score = Number(req.body.score);
        if (rubric) {
            breakdown = rubricScores(rubric, req.body.score);
            if (!breakdown) return badRequest(res, `Score must be from 0 to ${assignment.max_points}, in whole or half points.`);
        } else if (req.body.score === "" || req.body.score === null || !Number.isFinite(score) || score < 0 || score > assignment.max_points) {
            return badRequest(res, `Score must be from 0 to ${assignment.max_points}.`);
        }

        // Two teachers grading the same work: `based_on` is the grade time the
        // teacher saw (null when it was ungraded). If someone graded it since,
        // refuse instead of silently replacing their grade.
        if (req.body.based_on !== undefined) {
            const [[current]] = await pool.query(
                `SELECT s.checked_at, s.score, CONCAT_WS(' ', u.first_name, u.middle_name, u.last_name, u.suffix) AS grader
                 FROM submissions s LEFT JOIN users u ON u.user_id = s.checked_by
                 WHERE s.assignment_id = ? AND s.student_id = ?`,
                [assignment.assignment_id, studentId]
            );
            const seen = req.body.based_on ? new Date(req.body.based_on).getTime() : null;
            const now = current?.checked_at ? new Date(current.checked_at).getTime() : null;
            if (now !== null && (seen === null || Math.abs(now - seen) > 1000)) {
                const when = new Date(current.checked_at).toLocaleString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
                return res.status(409).json({
                    success: false,
                    code: "GRADE_CHANGED",
                    message: `${current.grader ?? "Another teacher"} graded this on ${when} (score ${Number(current.score)}) while you had it open. The page now shows their grade; save again if you still want to change it.`
                });
            }
        }

        // Leaving out `feedback` (e.g. a score edited in the gradebook) keeps the existing feedback.
        const feedbackGiven = req.body.feedback !== undefined;

        await pool.query(
            `UPDATE submissions
             SET status = 'checked',
                 score = ?,
                 rubric_scores = ?,
                 feedback = IF(?, ?, feedback),
                 checked_at = NOW(),
                 checked_by = ?
             WHERE assignment_id = ? AND student_id = ?`,
            [
                score,
                breakdown ? JSON.stringify(breakdown) : null,
                feedbackGiven,
                req.body.feedback?.trim() || null,
                req.user.user_id,
                assignment.assignment_id,
                studentId
            ]
        );

        await notifyUsers([studentId], {
            title: assignment.title,
            message: `Your work was graded: ${score}/${assignment.max_points}`,
            category: "Grade",
            page: "Modules",
            courseCode: assignment.subject_code,
            courseTab: "Assignments"
        });

        res.status(200).json({
            success: true,
            message: "Grade saved."
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Save grade error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to save grade."
        });
    }
}


// CREATE MODULE (starts as a draft at the end of the list)
export async function createModule(req, res) {
    try {
        const classRecord = await findOwnClass(req.user.user_id, req.params.classId);
        if (!classRecord) return notFound(res, "Class not found.");
        if (!req.body.title?.trim()) return badRequest(res, "Module title is required.");
        if (req.body.grading_period && !gradingPeriods.includes(req.body.grading_period)) {
            return badRequest(res, "Invalid grading period.");
        }
        const lessons = cleanLessons(req.body.lessons);

        const [[last]] = await pool.query(
            "SELECT COALESCE(MAX(position), 0) AS position FROM modules WHERE class_id = ? AND status <> 'archived'",
            [classRecord.class_id]
        );

        // The module and its lesson rows are saved together.
        const connection = await pool.getConnection();
        let moduleId;
        try {
            await connection.beginTransaction();
            const [result] = await connection.query(
                `INSERT INTO modules (class_id, title, description, reference_list, lessons, position, grading_period, published, created_by)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    classRecord.class_id,
                    req.body.title.trim(),
                    req.body.description || null,
                    cleanReferences(req.body.references),
                    JSON.stringify(lessons),
                    last.position + 1,
                    req.body.grading_period || currentGradingPeriod(),
                    req.body.published ? 1 : 0,
                    req.user.user_id
                ]
            );
            moduleId = result.insertId;
            await syncLessonRows(connection, moduleId, lessons);
            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }

        await logActivity(req, "Module created", `${req.body.title.trim()} • ${classRecord.name}`, "Content");
        if (req.body.published) {
            await notifyModulePublished(classRecord.class_id, req.body.title.trim());
        }

        res.status(201).json({
            success: true,
            message: "Module created.",
            data: { module_id: moduleId }
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Create module error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create module."
        });
    }
}


// UPDATE MODULE (details and/or published state)
export async function updateModule(req, res) {
    try {
        const moduleRecord = await findOwnModule(req.user.user_id, req.params.id);
        if (!moduleRecord) return notFound(res, "Module not found.");

        const fields = [];
        const values = [];

        if (req.body.title !== undefined) {
            if (!req.body.title.trim()) return badRequest(res, "Module title is required.");
            fields.push("title = ?");
            values.push(req.body.title.trim());
        }
        if (req.body.description !== undefined) {
            fields.push("description = ?");
            values.push(req.body.description || null);
        }
        if (req.body.references !== undefined) {
            fields.push("reference_list = ?");
            values.push(cleanReferences(req.body.references));
        }
        let lessons = req.body.lessons === undefined ? null : cleanLessons(req.body.lessons);
        if (lessons) {
            // The hidden quiz pages (shownLesson) are not in the teacher's list:
            // keep them, at the end, as the module's question bank.
            const [quizPages] = await pool.query(
                "SELECT title FROM module_lessons WHERE module_id = ? AND kind = 'quiz' ORDER BY position",
                [moduleRecord.module_id]
            );
            const quizTitles = quizPages.map((page) => page.title);
            lessons = [...lessons.filter((title) => !quizTitles.includes(title)), ...quizTitles];
            fields.push("lessons = ?");
            values.push(JSON.stringify(lessons));
        }
        if (req.body.grading_period !== undefined) {
            if (!gradingPeriods.includes(req.body.grading_period)) return badRequest(res, "Invalid grading period.");
            fields.push("grading_period = ?");
            values.push(req.body.grading_period);
        }
        if (req.body.published !== undefined) {
            fields.push("published = ?");
            values.push(req.body.published ? 1 : 0);
        }
        if (fields.length === 0) return badRequest(res, "Nothing to update.");

        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();
            await connection.query(`UPDATE modules SET ${fields.join(", ")} WHERE module_id = ?`, [...values, moduleRecord.module_id]);
            if (lessons) await syncLessonRows(connection, moduleRecord.module_id, lessons);
            if (req.body.grading_period !== undefined) {
                await connection.query(
                    "UPDATE assignments SET grading_period = ? WHERE module_id = ? AND status <> 'archived'",
                    [req.body.grading_period, moduleRecord.module_id]
                );
            }
            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }

        const action = req.body.published === undefined
            ? "Module updated"
            : req.body.published ? "Module published" : "Module moved to draft";
        await logActivity(req, action, req.body.title?.trim() || moduleRecord.title, "Content");
        if (req.body.published) {
            await notifyModulePublished(moduleRecord.class_id, req.body.title?.trim() || moduleRecord.title);
        }

        res.status(200).json({
            success: true,
            message: "Module updated."
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Update module error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update module."
        });
    }
}


// ARCHIVE MODULE
export async function archiveModule(req, res) {
    try {
        const moduleRecord = await findOwnModule(req.user.user_id, req.params.id);
        if (!moduleRecord) return notFound(res, "Module not found.");

        await pool.query("UPDATE modules SET status = 'archived' WHERE module_id = ?", [moduleRecord.module_id]);
        await logActivity(req, "Module archived", moduleRecord.title, "Content");

        res.status(200).json({
            success: true,
            message: "Module archived."
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Archive module error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to archive module."
        });
    }
}


// RESTORE AN ARCHIVED MODULE: back in the class as it was (only teachers
// archive modules, so the class's teacher may undo it).
export async function restoreModule(req, res) {
    try {
        const [[moduleRecord]] = await pool.query(
            `SELECT m.module_id, m.title
             FROM modules m
             JOIN classes c ON c.class_id = m.class_id
             WHERE m.module_id = ? AND ${taughtBy} AND m.status = 'archived' AND c.status = 'active'`,
            [req.params.id, req.user.user_id, req.user.user_id]
        );
        if (!moduleRecord) return notFound(res, "Archived module not found.");

        await pool.query("UPDATE modules SET status = 'visible' WHERE module_id = ?", [moduleRecord.module_id]);
        await logActivity(req, "Module restored", moduleRecord.title, "Content");

        res.status(200).json({ success: true, message: "Module restored." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Restore module error:", error);
        res.status(500).json({ success: false, message: "Failed to restore the module." });
    }
}


// LESSON PREVIEW: the lesson as students see it, plus the quiz answers and how
// far the class has got.
export async function getLesson(req, res) {
    try {
        const [[lesson]] = await pool.query(
            `SELECT l.lesson_id, l.module_id, l.title, l.kind, l.body, l.quiz, l.answer_key, l.time_limit_minutes, l.due_at, l.max_attempts, m.class_id,
                    a.assignment_id, a.title AS assignment_title, a.due_date, a.max_points, a.status AS assignment_status,
                    a.assigned_at
             FROM module_lessons l
             JOIN modules m ON m.module_id = l.module_id
             JOIN classes c ON c.class_id = m.class_id
             LEFT JOIN assignments a ON a.assignment_id = l.assignment_id AND a.status <> 'archived'
             WHERE l.lesson_id = ? AND ${taughtBy} AND m.status <> 'archived' AND c.status = 'active'`,
            [req.params.id, req.user.user_id, req.user.user_id]
        );
        if (!lesson) return notFound(res, "Lesson not found.");

        const [[stats]] = await pool.query(
            `SELECT COUNT(DISTINCT e.student_id) AS students,
                    COUNT(p.completed_at) AS completed,
                    ROUND(AVG(CASE WHEN p.total > 0 THEN 100 * p.score / p.total END)) AS average_score,
                    COALESCE(SUM(p.attempts), 0) AS attempts
             FROM class_enrollments e
             JOIN users u ON u.user_id = e.student_id AND u.status = 'active'
             LEFT JOIN lesson_progress p ON p.student_id = e.student_id AND p.lesson_id = ?
             WHERE e.class_id = ?`,
            [lesson.lesson_id, lesson.class_id]
        );

        res.status(200).json({
            success: true,
            data: {
                lesson_id: lesson.lesson_id,
                module_id: lesson.module_id,
                title: lesson.title,
                kind: lesson.kind,
                body: Array.isArray(lesson.body) ? lesson.body : [],
                assignment: lesson.assignment_id
                    ? {
                        assignment_id: lesson.assignment_id,
                        title: lesson.assignment_title,
                        due_date: lesson.due_date,
                        max_points: lesson.max_points,
                        status: lesson.assignment_status,
                        assigned_at: lesson.assigned_at
                    }
                    : null,
                questions: Array.isArray(lesson.quiz) ? lesson.quiz : [],
                answer_key: Array.isArray(lesson.answer_key) ? lesson.answer_key : [],
                time_limit_minutes: lesson.time_limit_minutes ?? null,
                due_at: lesson.due_at ?? null,
                max_attempts: lesson.max_attempts ?? null,
                stats: {
                    students: Number(stats.students),
                    completed: Number(stats.completed),
                    average_score: stats.average_score === null ? null : Number(stats.average_score),
                    attempts: Number(stats.attempts)
                }
            }
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Teacher lesson error:", error);
        res.status(500).json({ success: false, message: "Failed to open the lesson." });
    }
}


// MODULE HANDOUT: body { file: { name, type, data } } adds or replaces it.
export async function saveModuleHandout(req, res) {
    try {
        const module = await findOwnModule(req.user.user_id, req.params.id);
        if (!module) return notFound(res, "Module not found.");

        const saved = await saveUpload("modules", req.body.file, { allow: handoutExtensions });
        const [[old]] = await pool.query("SELECT handout_path FROM modules WHERE module_id = ?", [module.module_id]);
        await pool.query(
            "UPDATE modules SET handout_name = ?, handout_path = ?, handout_type = ?, handout_size = ? WHERE module_id = ?",
            [saved.fileName, saved.filePath, saved.fileType, saved.fileSize, module.module_id]
        );
        await removeUpload(old?.handout_path);
        await logActivity(req, "Module handout uploaded", `${module.title} • ${saved.fileName}`, "Content");

        res.status(200).json({ success: true, message: "Handout saved." });
    } catch (error) {
        if (error instanceof UploadError) return badRequest(res, error.message);
        if (dbErrorResponse(res, error)) return;
        console.error("Save module handout error:", error);
        res.status(500).json({ success: false, message: "Failed to save the handout." });
    }
}

export async function removeModuleHandout(req, res) {
    try {
        const module = await findOwnModule(req.user.user_id, req.params.id);
        if (!module) return notFound(res, "Module not found.");

        const [[old]] = await pool.query("SELECT handout_path, handout_name FROM modules WHERE module_id = ?", [module.module_id]);
        if (!old?.handout_path) return notFound(res, "This module has no handout.");
        await pool.query(
            "UPDATE modules SET handout_name = NULL, handout_path = NULL, handout_type = NULL, handout_size = NULL WHERE module_id = ?",
            [module.module_id]
        );
        await removeUpload(old.handout_path);
        await logActivity(req, "Module handout removed", `${module.title} • ${old.handout_name}`, "Content");

        res.status(200).json({ success: true, message: "Handout removed." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Remove module handout error:", error);
        res.status(500).json({ success: false, message: "Failed to remove the handout." });
    }
}

// MODULE COVER: body { image: data URL }
export async function saveModuleCover(req, res) {
    try {
        const module = await findOwnModule(req.user.user_id, req.params.id);
        if (!module) return notFound(res, "Module not found.");

        const coverPath = await saveCoverImage(req.body.image);
        const [[old]] = await pool.query("SELECT cover_path FROM modules WHERE module_id = ?", [module.module_id]);
        await pool.query("UPDATE modules SET cover_path = ? WHERE module_id = ?", [coverPath, module.module_id]);
        await removeUpload(old?.cover_path);
        await logActivity(req, "Module cover changed", module.title, "Content");

        res.status(200).json({ success: true, message: "Cover image saved." });
    } catch (error) {
        if (error instanceof UploadError) return badRequest(res, error.message);
        if (dbErrorResponse(res, error)) return;
        console.error("Save module cover error:", error);
        res.status(500).json({ success: false, message: "Failed to save the cover image." });
    }
}

export async function removeModuleCover(req, res) {
    try {
        const module = await findOwnModule(req.user.user_id, req.params.id);
        if (!module) return notFound(res, "Module not found.");

        const [[old]] = await pool.query("SELECT cover_path FROM modules WHERE module_id = ?", [module.module_id]);
        if (!old?.cover_path) return notFound(res, "This module has no cover picture.");
        await pool.query("UPDATE modules SET cover_path = NULL WHERE module_id = ?", [module.module_id]);
        await removeUpload(old.cover_path);
        await logActivity(req, "Module cover removed", module.title, "Content");

        res.status(200).json({ success: true, message: "Cover image removed." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Remove module cover error:", error);
        res.status(500).json({ success: false, message: "Failed to remove the cover image." });
    }
}


// QUIZ SETTINGS for a knowledge check: body { time_limit_minutes, due_at,
// max_attempts }, each null for none. The timer runs from when a student
// starts an attempt; max_attempts is how many times a student may take it.
export async function saveQuizSettings(req, res) {
    try {
        const [[lesson]] = await pool.query(
            `SELECT l.lesson_id, l.title, l.kind
             FROM module_lessons l
             JOIN modules m ON m.module_id = l.module_id
             JOIN classes c ON c.class_id = m.class_id
             WHERE l.lesson_id = ? AND ${taughtBy} AND m.status <> 'archived' AND c.status = 'active'`,
            [req.params.id, req.user.user_id, req.user.user_id]
        );
        if (!lesson) return notFound(res, "Lesson not found.");
        if (lesson.kind !== "quiz") return badRequest(res, "Only quizzes have a timer and a deadline.");

        const minutes = req.body.time_limit_minutes === null || req.body.time_limit_minutes === undefined
            ? null
            : Number(req.body.time_limit_minutes);
        if (minutes !== null && (!Number.isInteger(minutes) || minutes < 1 || minutes > 300)) {
            return badRequest(res, "The timer must be a whole number of minutes from 1 to 300.");
        }
        const dueAt = req.body.due_at ? new Date(req.body.due_at) : null;
        if (req.body.due_at && Number.isNaN(dueAt.getTime())) return badRequest(res, "Choose a valid deadline.");
        const attempts = req.body.max_attempts === null || req.body.max_attempts === undefined
            ? null
            : Number(req.body.max_attempts);
        if (attempts !== null && (!Number.isInteger(attempts) || attempts < 1 || attempts > 20)) {
            return badRequest(res, "Attempts must be a whole number from 1 to 20.");
        }

        await pool.query(
            "UPDATE module_lessons SET time_limit_minutes = ?, due_at = ?, max_attempts = ? WHERE lesson_id = ?",
            [minutes, dueAt, attempts, lesson.lesson_id]
        );
        await logActivity(
            req,
            "Quiz settings updated",
            `${lesson.title} • ${minutes ? `${minutes} min timer` : "no timer"} • ${dueAt ? "deadline set" : "no deadline"} • ${attempts ? `${attempts} attempts` : "unlimited attempts"}`,
            "Content"
        );
        res.status(200).json({ success: true, message: "Quiz settings saved." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Quiz settings error:", error);
        res.status(500).json({ success: false, message: "Failed to save the quiz settings." });
    }
}


// MESSAGE STUDENTS about an assignment: body { student_ids, body }. Each
// student gets the message in their direct conversation with the teacher (a
// new one if needed). Only students in the assignment's class can be messaged,
// and a conversation the student blocked is skipped.
export async function messageStudents(req, res) {
    try {
        const assignment = await findOwnAssignment(req.user.user_id, req.params.id);
        if (!assignment) return notFound(res, "Assignment not found.");

        // The same check as every chat message.
        const body = String(req.body.body ?? "").trim();
        if (!body) return badRequest(res, "Message is required.");
        if (await rejectInappropriate(req, res, "Message to students", body)) return;
        if (body.length > 5000) return badRequest(res, "Messages must be 5000 characters or fewer.");
        const ids = [...new Set((Array.isArray(req.body.student_ids) ? req.body.student_ids : []).map(Number))];
        if (!ids.length || ids.length > 200 || !ids.every(Number.isInteger)) return badRequest(res, "Choose the students to message.");

        const [enrolled] = await pool.query(
            `SELECT e.student_id FROM class_enrollments e JOIN users u ON u.user_id = e.student_id
             WHERE e.class_id = ? AND e.student_id IN (?) AND u.status = 'active'`,
            [assignment.class_id, ids]
        );
        if (enrolled.length !== ids.length) return badRequest(res, "You can only message active students in this class.");

        const [[teacher]] = await pool.query("SELECT first_name, last_name FROM users WHERE user_id = ?", [req.user.user_id]);
        const teacherName = `${teacher.first_name} ${teacher.last_name}`;
        let sent = 0;
        let skipped = 0;
        for (const studentId of ids) {
            await inTransaction(async (connection) => {
                const [[existing]] = await connection.query(
                    `SELECT cv.conversation_id, b.blocked, b.muted
                     FROM conversations cv
                     JOIN conversation_members a ON a.conversation_id = cv.conversation_id AND a.user_id = ?
                     JOIN conversation_members b ON b.conversation_id = cv.conversation_id AND b.user_id = ?
                     WHERE cv.type = 'direct'
                     LIMIT 1`,
                    [req.user.user_id, studentId]
                );
                if (existing?.blocked) {
                    skipped += 1;
                    return;
                }
                let conversationId = existing?.conversation_id;
                if (!conversationId) {
                    const [result] = await connection.query("INSERT INTO conversations (type, created_by) VALUES ('direct', ?)", [req.user.user_id]);
                    conversationId = result.insertId;
                    await connection.query(
                        "INSERT INTO conversation_members (conversation_id, user_id) VALUES ?",
                        [[[conversationId, req.user.user_id], [conversationId, studentId]]]
                    );
                }
                await connection.query(
                    "INSERT INTO chat_messages (conversation_id, sender_id, body) VALUES (?, ?, ?)",
                    [conversationId, req.user.user_id, body]
                );
                await connection.query(
                    "UPDATE conversation_members SET last_read_at = NOW(3) WHERE conversation_id = ? AND user_id = ?",
                    [conversationId, req.user.user_id]
                );
                sent += 1;
                if (!existing?.muted) {
                    await notifyUsers([studentId], { title: teacherName, message: body.slice(0, 140), category: "Message", page: "Messages" });
                }
            });
        }

        await logActivity(req, "Students messaged about an assignment", `${assignment.title} • ${sent} sent`, "Content");
        res.status(200).json({ success: true, message: "Message sent.", data: { sent, skipped } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Message students error:", error);
        res.status(500).json({ success: false, message: "Failed to send the message." });
    }
}


// HIDE OR SHOW A TERM: hides every module of one grading period from the
// class's students (for example during a quiz), without changing which
// modules are published. body: { hidden: true | false }
export async function setTermHidden(req, res) {
    try {
        const classRecord = await findOwnClass(req.user.user_id, req.params.classId);
        if (!classRecord) return notFound(res, "Class not found.");
        const period = gradingPeriods.find((item) => item === req.params.period);
        if (!period) {
            return res.status(400).json({ success: false, message: "Invalid grading period." });
        }

        const hidden = req.body.hidden !== false;
        if (hidden) {
            await pool.query(
                `INSERT INTO class_hidden_terms (class_id, grading_period, hidden_by) VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE hidden_by = VALUES(hidden_by), hidden_at = NOW()`,
                [classRecord.class_id, period, req.user.user_id]
            );
        } else {
            await pool.query(
                "DELETE FROM class_hidden_terms WHERE class_id = ? AND grading_period = ?",
                [classRecord.class_id, period]
            );
        }
        await logActivity(
            req,
            hidden ? `${period} modules hidden from students` : `${period} modules shown to students`,
            `${classRecord.subject_name} • ${classRecord.name}`,
            "Content"
        );

        res.json({ success: true, message: hidden ? `${period} is hidden from students.` : `${period} is visible to students again.` });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Hide term error:", error);
        res.status(500).json({ success: false, message: "Failed to update visibility." });
    }
}


// ADD A MATERIAL to a module: the teacher's own PowerPoint or handout.
// body: { title, file: { name, type, data } }
export async function addModuleMaterial(req, res) {
    try {
        const module = await findOwnModule(req.user.user_id, req.params.id);
        if (!module) return notFound(res, "Module not found.");
        const title = String(req.body.title ?? "").trim().slice(0, 200);

        const saved = await saveUpload("modules", req.body.file, { allow: handoutExtensions });
        const [result] = await pool.query(
            `INSERT INTO module_materials (module_id, title, file_name, file_path, file_type, file_size, uploaded_by)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [module.module_id, title || saved.fileName.replace(/\.[^.]+$/, ""), saved.fileName, saved.filePath, saved.fileType, saved.fileSize, req.user.user_id]
        );
        await logActivity(req, "Module material added", `${module.title} • ${saved.fileName}`, "Content");
        res.status(201).json({ success: true, message: "Material added.", data: { material_id: result.insertId } });
    } catch (error) {
        if (error instanceof UploadError) return badRequest(res, error.message);
        if (dbErrorResponse(res, error)) return;
        console.error("Add module material error:", error);
        res.status(500).json({ success: false, message: "Failed to add the material." });
    }
}

// REMOVE A MATERIAL (and its file).
export async function removeModuleMaterial(req, res) {
    try {
        const [[material]] = await pool.query(
            "SELECT material_id, module_id, file_path, file_name FROM module_materials WHERE material_id = ?",
            [req.params.id]
        );
        const module = material && await findOwnModule(req.user.user_id, material.module_id);
        if (!module) return notFound(res, "Material not found.");

        await pool.query("DELETE FROM module_materials WHERE material_id = ?", [material.material_id]);
        await removeUpload(material.file_path);
        await logActivity(req, "Module material removed", `${module.title} • ${material.file_name}`, "Content");
        res.json({ success: true, message: "Material removed." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Remove module material error:", error);
        res.status(500).json({ success: false, message: "Failed to remove the material." });
    }
}
