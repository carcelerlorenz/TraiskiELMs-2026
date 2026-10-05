import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { removeUpload, resolveUpload, saveUpload, UploadError } from "../utils/files.js";
import { getClassTeacherIds, notifyUsers } from "../utils/notify.js";

export const maxAttempts = 2;


// OVERVIEW: the signed-in student's classes and everything shown for them.
export async function getOverview(req, res) {
    try {
        const studentId = req.user.user_id;

        const [[me]] = await pool.query(
            `SELECT u.user_id, u.first_name, u.last_name, u.email, u.username,
                    p.class_name, p.contact_number, p.address, p.avatar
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
        const empty = { me, classes, assignments: [], submissions: [], modules: [], announcements: [], classmates: [] };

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
            `SELECT assignment_id, class_id, title, description, due_date, max_points, created_at
             FROM assignments
             WHERE class_id IN (?) AND status = 'visible'
             ORDER BY due_date, assignment_id`,
            [classIds]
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
            `SELECT module_id, class_id, title, description, lessons, position
             FROM modules
             WHERE class_id IN (?) AND published = 1 AND status = 'visible'
             ORDER BY position, module_id`,
            [classIds]
        );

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
            `SELECT a.assignment_id, a.title, a.class_id, c.teacher_id, c.name AS class_name, s.subject_code
             FROM assignments a
             JOIN classes c ON c.class_id = a.class_id
             JOIN subjects s ON s.subject_id = c.subject_id
             JOIN class_enrollments e ON e.class_id = c.class_id AND e.student_id = ?
             WHERE a.assignment_id = ? AND a.status = 'visible' AND c.status = 'active'`,
            [studentId, req.params.id]
        );

        if (!assignment) {
            return res.status(404).json({ success: false, message: "Assignment not found." });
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
                     submitted_at = IF(? = 'pending', NOW(), submitted_at)
                 WHERE submission_id = ?`,
                [
                    action === "submit" ? "pending" : "draft",
                    action === "submit" ? 1 : 0,
                    text,
                    ...(fileColumns ?? []),
                    action === "submit" ? "pending" : "draft",
                    existing.submission_id
                ]
            );
            if (upload && existing.file_path) await removeUpload(existing.file_path);
        } else {
            await pool.query(
                `INSERT INTO submissions
                    (assignment_id, student_id, status, attempts, submission_text, file_name, file_path, file_type, file_size)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    assignment.assignment_id,
                    studentId,
                    action === "submit" ? "pending" : "draft",
                    action === "submit" ? 1 : 0,
                    text,
                    ...(fileColumns ?? [null, null, null, null])
                ]
            );
        }

        if (action === "submit") {
            const [[student]] = await pool.query("SELECT first_name, last_name FROM users WHERE user_id = ?", [studentId]);
            await notifyUsers(await getClassTeacherIds(assignment.class_id), {
                title: `${assignment.class_name} • ${assignment.subject_code}`,
                message: `${student.first_name} ${student.last_name} submitted ${assignment.title}`,
                category: "Assignment",
                page: "Assignments"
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

        res.type(row.file_type || "application/octet-stream");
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
