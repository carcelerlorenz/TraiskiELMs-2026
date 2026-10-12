import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { getClassStudentIds, notifyUsers } from "../utils/notify.js";
import { taughtBy } from "../utils/classAccess.js";
import { gradingPeriods, syncLessonRows } from "../utils/lessons.js";
import { removeUpload, saveUpload, UploadError } from "../utils/files.js";
import { syncActivityPoints } from "../utils/rubric.js";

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
        `SELECT a.assignment_id, a.title, a.class_id, a.max_points, s.subject_code
         FROM assignments a
         JOIN classes c ON c.class_id = a.class_id
         JOIN subjects s ON s.subject_id = c.subject_id
         WHERE a.assignment_id = ? AND ${taughtBy} AND a.status <> 'archived'`,
        [assignmentId, teacherId, teacherId]
    );
    return rows[0] ?? null;
}

async function findOwnModule(teacherId, moduleId) {
    const [rows] = await pool.query(
        `SELECT m.module_id, m.title, m.class_id
         FROM modules m
         JOIN classes c ON c.class_id = m.class_id
         WHERE m.module_id = ? AND ${taughtBy} AND m.status <> 'archived'`,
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

function validateAssignment(body) {
    const maxPoints = Number(body.max_points ?? 100);
    if (!body.title?.trim()) return "Assignment title is required.";
    if (!body.due_date || Number.isNaN(new Date(body.due_date).getTime())) return "A valid due date is required.";
    if (!Number.isInteger(maxPoints) || maxPoints < 1 || maxPoints > 1000) return "Points must be a whole number from 1 to 1000.";
    if (body.grading_period && !gradingPeriods.includes(body.grading_period)) return "Choose a valid grading period.";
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
                data: { classes: [], roster: [], assignments: [], submissions: [], modules: [], announcements: [] }
            });
        }

        const [roster] = await pool.query(
            `SELECT e.class_id, u.user_id, u.first_name, u.last_name
             FROM class_enrollments e
             JOIN users u ON u.user_id = e.student_id
             WHERE e.class_id IN (?) AND u.status = 'active'
             ORDER BY u.last_name, u.first_name`,
            [classIds]
        );

        const [assignments] = await pool.query(
            `SELECT assignment_id, class_id, title, description, due_date, max_points,
                    grading_period, competency, status, created_at
             FROM assignments
             WHERE class_id IN (?) AND status <> 'archived'
             ORDER BY due_date, assignment_id`,
            [classIds]
        );

        const assignmentIds = assignments.map((item) => item.assignment_id);
        const [submissions] = assignmentIds.length
            ? await pool.query(
                `SELECT submission_id, assignment_id, student_id, file_name, file_path,
                        submission_text, status, score, feedback, submitted_at, checked_at
                 FROM submissions
                 WHERE assignment_id IN (?) AND status <> 'draft'`,
                [assignmentIds]
            )
            : [[]];

        const [modules] = await pool.query(
            `SELECT module_id, class_id, title, description, lessons, position, grading_period, published, status,
                    handout_name, handout_size
             FROM modules
             WHERE class_id IN (?) AND status <> 'archived'
             ORDER BY position, module_id`,
            [classIds]
        );

        const [lessons] = await pool.query(
            `SELECT l.lesson_id, l.module_id, l.position, l.title, l.kind, l.assignment_id,
                    COALESCE(JSON_LENGTH(l.quiz), 0) AS question_count
             FROM module_lessons l
             JOIN modules m ON m.module_id = l.module_id
             WHERE m.class_id IN (?) AND m.status <> 'archived'
             ORDER BY l.module_id, l.position`,
            [classIds]
        );

        const [announcements] = await pool.query(
            `SELECT announcement_id, class_id, title, content, created_at
             FROM announcements
             WHERE class_id IN (?) AND status = 'published'
             ORDER BY created_at DESC`,
            [classIds]
        );

        res.status(200).json({
            success: true,
            data: { classes, roster, assignments, submissions, modules, lessons, announcements }
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Teacher overview error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load your classes."
        });
    }
}


// CREATE ASSIGNMENT in one of the teacher's classes
export async function createAssignment(req, res) {
    try {
        const classRecord = await findOwnClass(req.user.user_id, req.params.classId);
        if (!classRecord) return notFound(res, "Class not found.");

        const problem = validateAssignment(req.body);
        if (problem) return badRequest(res, problem);

        const [result] = await pool.query(
            `INSERT INTO assignments
                (subject_id, class_id, created_by, title, description, due_date, max_points, grading_period, competency)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                classRecord.subject_id,
                classRecord.class_id,
                req.user.user_id,
                req.body.title.trim(),
                req.body.description || null,
                new Date(req.body.due_date),
                Number(req.body.max_points ?? 100),
                req.body.grading_period || gradingPeriods[0],
                req.body.competency?.trim() || null
            ]
        );

        await logActivity(req, "Assignment created", `${req.body.title.trim()} • ${classRecord.name}`, "Content");
        await notifyUsers(await getClassStudentIds(classRecord.class_id), {
            title: classRecord.subject_name,
            message: `New assignment: ${req.body.title.trim()}`,
            category: "Assignment",
            page: "Modules",
            courseCode: classRecord.subject_code,
            courseTab: "Assignments"
        });

        res.status(201).json({
            success: true,
            message: "Assignment created.",
            data: { assignment_id: result.insertId }
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Create assignment error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create assignment."
        });
    }
}


// UPDATE ASSIGNMENT
export async function updateAssignment(req, res) {
    try {
        const assignment = await findOwnAssignment(req.user.user_id, req.params.id);
        if (!assignment) return notFound(res, "Assignment not found.");

        const problem = validateAssignment(req.body);
        if (problem) return badRequest(res, problem);

        const maxPoints = Number(req.body.max_points ?? 100);
        const [[highest]] = await pool.query(
            "SELECT MAX(score) AS score FROM submissions WHERE assignment_id = ?",
            [assignment.assignment_id]
        );
        if (highest.score !== null && Number(highest.score) > maxPoints) {
            return badRequest(res, `A student already has ${Number(highest.score)} points. Points cannot be lower than that.`);
        }

        await pool.query(
            `UPDATE assignments
             SET title = ?, description = ?, due_date = ?, max_points = ?, grading_period = ?, competency = ?
             WHERE assignment_id = ?`,
            [
                req.body.title.trim(),
                req.body.description || null,
                new Date(req.body.due_date),
                maxPoints,
                req.body.grading_period || gradingPeriods[0],
                req.body.competency?.trim() || null,
                assignment.assignment_id
            ]
        );
        // The linked activity page's rubric follows the new points.
        await syncActivityPoints(pool, assignment.assignment_id);

        await logActivity(req, "Assignment updated", req.body.title.trim(), "Content");

        res.status(200).json({
            success: true,
            message: "Assignment updated."
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Update assignment error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update assignment."
        });
    }
}


// ARCHIVE ASSIGNMENT ("delete" keeps the record and its grades)
export async function archiveAssignment(req, res) {
    try {
        const assignment = await findOwnAssignment(req.user.user_id, req.params.id);
        if (!assignment) return notFound(res, "Assignment not found.");

        await pool.query("UPDATE assignments SET status = 'archived' WHERE assignment_id = ?", [assignment.assignment_id]);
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


// SAVE GRADE for one student on one assignment (creates the record if the
// student has not submitted, e.g. a grade entered from the gradebook)
export async function saveGrade(req, res) {
    try {
        const assignment = await findOwnAssignment(req.user.user_id, req.params.id);
        if (!assignment) return notFound(res, "Assignment not found.");

        const studentId = Number(req.params.studentId);
        const [enrolled] = await pool.query(
            "SELECT 1 FROM class_enrollments WHERE class_id = ? AND student_id = ?",
            [assignment.class_id, studentId]
        );
        if (enrolled.length === 0) return notFound(res, "This student is not enrolled in the class.");

        const score = Number(req.body.score);
        if (req.body.score === "" || req.body.score === null || !Number.isFinite(score) || score < 0 || score > assignment.max_points) {
            return badRequest(res, `Score must be from 0 to ${assignment.max_points}.`);
        }

        // Leaving out `feedback` (e.g. a score edited in the gradebook) keeps the existing feedback.
        const feedbackGiven = req.body.feedback !== undefined;

        await pool.query(
            `INSERT INTO submissions
                (assignment_id, student_id, status, score, feedback, checked_at, checked_by)
             VALUES (?, ?, 'checked', ?, ?, NOW(), ?)
             ON DUPLICATE KEY UPDATE
                status = 'checked',
                score = VALUES(score),
                feedback = IF(?, VALUES(feedback), feedback),
                checked_at = NOW(),
                checked_by = VALUES(checked_by)`,
            [
                assignment.assignment_id,
                studentId,
                score,
                req.body.feedback?.trim() || null,
                req.user.user_id,
                feedbackGiven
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
            return badRequest(res, "Choose a valid grading period.");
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
                `INSERT INTO modules (class_id, title, description, lessons, position, grading_period, published, created_by)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    classRecord.class_id,
                    req.body.title.trim(),
                    req.body.description || null,
                    JSON.stringify(lessons),
                    last.position + 1,
                    req.body.grading_period || gradingPeriods[0],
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
        const lessons = req.body.lessons === undefined ? null : cleanLessons(req.body.lessons);
        if (lessons) {
            fields.push("lessons = ?");
            values.push(JSON.stringify(lessons));
        }
        if (req.body.grading_period !== undefined) {
            if (!gradingPeriods.includes(req.body.grading_period)) return badRequest(res, "Choose a valid grading period.");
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


// LESSON PREVIEW: the lesson as students see it, plus the quiz answers and how
// far the class has got.
export async function getLesson(req, res) {
    try {
        const [[lesson]] = await pool.query(
            `SELECT l.lesson_id, l.module_id, l.title, l.kind, l.body, l.quiz, m.class_id,
                    a.assignment_id, a.title AS assignment_title, a.due_date, a.max_points, a.status AS assignment_status
             FROM module_lessons l
             JOIN modules m ON m.module_id = l.module_id
             JOIN classes c ON c.class_id = m.class_id
             LEFT JOIN assignments a ON a.assignment_id = l.assignment_id AND a.status <> 'archived'
             WHERE l.lesson_id = ? AND ${taughtBy} AND m.status <> 'archived'`,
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
                        status: lesson.assignment_status
                    }
                    : null,
                questions: Array.isArray(lesson.quiz) ? lesson.quiz : [],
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

        const saved = await saveUpload("modules", req.body.file);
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
