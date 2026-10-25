import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { taughtBy } from "../utils/classAccess.js";

// "1 student", "2 students".
const count = (n, singular, pluralForm = `${singular}s`) => `${n} ${n === 1 ? singular : pluralForm}`;

const allowedStatus = ["active", "inactive"];

const classSelect = `
    SELECT
        c.class_id,
        c.name,
        c.subject_id,
        s.subject_code,
        s.subject_name,
        c.teacher_id,
        CONCAT(t.first_name, ' ', t.last_name) AS teacher_name,
        (SELECT GROUP_CONCAT(CONCAT(ctu.first_name, ' ', ctu.last_name) ORDER BY ctu.last_name, ctu.first_name SEPARATOR ', ')
         FROM class_co_teachers ct JOIN users ctu ON ctu.user_id = ct.teacher_id
         WHERE ct.class_id = c.class_id) AS co_teacher_names,
        c.schedule,
        c.status,
        c.created_at,
        c.updated_at,
        GROUP_CONCAT(e.student_id ORDER BY e.student_id) AS student_ids
    FROM classes c
    JOIN subjects s ON s.subject_id = c.subject_id
    LEFT JOIN users t ON t.user_id = c.teacher_id
    LEFT JOIN class_enrollments e ON e.class_id = c.class_id`;

const classGroup = " GROUP BY c.class_id ORDER BY c.class_id DESC";

function toClass(row) {
    return {
        ...row,
        student_ids: row.student_ids ? row.student_ids.split(",").map(Number) : []
    };
}

async function findClass(id) {
    const [rows] = await pool.query(`${classSelect} WHERE c.class_id = ?${classGroup}`, [id]);
    return rows[0] ? toClass(rows[0]) : null;
}

// Checks the subject, teacher and students exist and have the right roles,
// and that the section does not already have this subject (classId = the
// class being edited, which may keep its own name and subject).
async function validateClass(body, classId = null) {
    const { name, subject_id, teacher_id } = body;
    const status = body.status || "active";
    const studentIds = Array.isArray(body.student_ids) ? body.student_ids.map(Number) : [];

    if (!name || !subject_id) return "Class name and subject are required.";
    if (!allowedStatus.includes(status)) return "Status must be active or inactive.";

    const [subjects] = await pool.query("SELECT subject_id, subject_name FROM subjects WHERE subject_id = ?", [subject_id]);
    if (subjects.length === 0) return "The selected subject does not exist.";
    const [[duplicate]] = await pool.query(
        "SELECT class_id FROM classes WHERE LOWER(TRIM(name)) = LOWER(TRIM(?)) AND subject_id = ? AND class_id <> ?",
        [name, subject_id, classId ?? 0]
    );
    if (duplicate) return `${String(name).trim()} already has ${subjects[0].subject_name}. Open that class instead of adding another.`;

    if (teacher_id) {
        const [teachers] = await pool.query(
            "SELECT user_id FROM users WHERE user_id = ? AND role = 'teacher'",
            [teacher_id]
        );
        if (teachers.length === 0) return "The selected teacher does not exist.";
    }

    if (studentIds.length) {
        const [students] = await pool.query(
            "SELECT user_id FROM users WHERE user_id IN (?) AND role = 'student'",
            [studentIds]
        );
        if (students.length !== new Set(studentIds).size) return "One or more selected students do not exist.";
    }

    return "";
}

// Makes the class list exactly `studentIds`. Students already in the class
// keep their row, so their join date stays (work due before a student
// joined does not count as missing for them).
async function replaceEnrollment(connection, classId, studentIds) {
    const uniqueIds = [...new Set(studentIds.map(Number))];
    if (uniqueIds.length) {
        await connection.query(
            "DELETE FROM class_enrollments WHERE class_id = ? AND student_id NOT IN (?)",
            [classId, uniqueIds]
        );
        await connection.query(
            "INSERT IGNORE INTO class_enrollments (class_id, student_id) VALUES ?",
            [uniqueIds.map((studentId) => [classId, studentId])]
        );
    } else {
        await connection.query("DELETE FROM class_enrollments WHERE class_id = ?", [classId]);
    }
}


// GET CLASSES
// Admins see every class, teachers the classes they teach or co-teach, students the classes they are enrolled in.
export async function getClasses(req, res) {
    try {
        const { role, user_id } = req.user;
        let where = "";
        let params = [];

        if (role === "teacher") {
            where = ` WHERE ${taughtBy}`;
            params = [user_id, user_id];
        } else if (role === "student") {
            where = " WHERE c.class_id IN (SELECT class_id FROM class_enrollments WHERE student_id = ?)";
            params = [user_id];
        }

        const [rows] = await pool.query(`${classSelect}${where}${classGroup}`, params);
        // Students see their classes, not who else is enrolled.
        if (role === "student") rows.forEach((row) => { row.student_ids = null; });

        res.status(200).json({
            success: true,
            data: rows.map(toClass)
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get classes error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve classes."
        });
    }
}


// CREATE CLASS
export async function createClass(req, res) {
    const connection = await pool.getConnection();

    try {
        const problem = await validateClass(req.body);
        if (problem) {
            return res.status(400).json({
                success: false,
                message: problem
            });
        }

        const { name, subject_id, teacher_id, schedule } = req.body;

        await connection.beginTransaction();

        const [result] = await connection.query(
            `INSERT INTO classes (name, subject_id, teacher_id, schedule, status)
             VALUES (?, ?, ?, ?, ?)`,
            [name, subject_id, teacher_id || null, schedule || null, req.body.status || "active"]
        );

        await replaceEnrollment(connection, result.insertId, req.body.student_ids ?? []);
        await connection.commit();

        const classRecord = await findClass(result.insertId);
        await logActivity(req, "Class created", `${name} • ${classRecord.subject_name}`, "Class");

        res.status(201).json({
            success: true,
            message: "Class created successfully.",
            data: classRecord
        });

    } catch (error) {
        await connection.rollback();
        if (dbErrorResponse(res, error)) return;
        console.error("Create class error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create class."
        });
    } finally {
        connection.release();
    }
}


// UPDATE CLASS (details and enrollment)
export async function updateClass(req, res) {
    const connection = await pool.getConnection();

    try {
        const { id } = req.params;

        const existing = await findClass(id);
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        const problem = await validateClass(req.body, req.params.id);
        if (problem) {
            return res.status(400).json({
                success: false,
                message: problem
            });
        }

        const { name, subject_id, teacher_id, schedule } = req.body;

        await connection.beginTransaction();

        await connection.query(
            `UPDATE classes
             SET name = ?, subject_id = ?, teacher_id = ?, schedule = ?, status = ?
             WHERE class_id = ?`,
            [name, subject_id, teacher_id || null, schedule || null, req.body.status || "active", id]
        );

        if (Array.isArray(req.body.student_ids)) {
            await replaceEnrollment(connection, id, req.body.student_ids);
        }

        await connection.commit();

        const classRecord = await findClass(id);
        await logActivity(req, "Class updated", `${name} • ${classRecord.subject_name}`, "Class");

        res.status(200).json({
            success: true,
            message: "Class updated successfully.",
            data: classRecord
        });

    } catch (error) {
        await connection.rollback();
        if (dbErrorResponse(res, error)) return;
        console.error("Update class error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update class."
        });
    } finally {
        connection.release();
    }
}


// A section (e.g. STEM 11-A) is every active class with that name, one per
// subject. These add or remove students in all of them at once.
// body: { section, student_ids }
async function sectionRequest(req, res) {
    const section = String(req.body.section ?? "").trim();
    const studentIds = [...new Set((Array.isArray(req.body.student_ids) ? req.body.student_ids : []).map(Number).filter(Boolean))];
    if (!section || !studentIds.length) {
        res.status(400).json({ success: false, message: "Choose a section and at least one student." });
        return null;
    }
    const [classRows] = await pool.query("SELECT class_id FROM classes WHERE name = ? AND status = 'active'", [section]);
    if (!classRows.length) {
        res.status(404).json({ success: false, message: `${section} has no active classes.` });
        return null;
    }
    const [students] = await pool.query("SELECT user_id FROM users WHERE user_id IN (?) AND role = 'student'", [studentIds]);
    if (students.length !== studentIds.length) {
        res.status(400).json({ success: false, message: "One or more selected students do not exist." });
        return null;
    }
    return { section, studentIds, classIds: classRows.map((row) => row.class_id) };
}

export async function enrollSection(req, res) {
    try {
        const request = await sectionRequest(req, res);
        if (!request) return;
        const { section, studentIds, classIds } = request;
        await pool.query(
            "INSERT IGNORE INTO class_enrollments (class_id, student_id) VALUES ?",
            [classIds.flatMap((classId) => studentIds.map((studentId) => [classId, studentId]))]
        );
        await logActivity(req, "Students enrolled in a section", `${count(studentIds.length, "student")} • ${section} (${count(classIds.length, "class", "classes")})`, "Class");
        res.status(200).json({ success: true, message: `${count(studentIds.length, "student")} enrolled in ${count(classIds.length, `${section} class`, `${section} classes`)}.` });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Enroll section error:", error);
        res.status(500).json({ success: false, message: "Failed to enroll the students." });
    }
}

// Their work and grades stay saved; they only leave the class lists.
export async function removeFromSection(req, res) {
    try {
        const request = await sectionRequest(req, res);
        if (!request) return;
        const { section, studentIds, classIds } = request;
        await pool.query("DELETE FROM class_enrollments WHERE class_id IN (?) AND student_id IN (?)", [classIds, studentIds]);
        await logActivity(req, "Students removed from a section", `${count(studentIds.length, "student")} • ${section}`, "Class");
        res.status(200).json({ success: true, message: `${count(studentIds.length, "student")} removed from ${section}.` });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Remove from section error:", error);
        res.status(500).json({ success: false, message: "Failed to remove the students." });
    }
}


// CREATE A SECTION: all of its classes in one step.
// body: { name, classes: [{ subject_id, teacher_id, schedule }] }
// Also adds subjects to a section that already exists; a subject the section
// already has is refused. All classes are saved together or none are.
export async function createSection(req, res) {
    const connection = await pool.getConnection();
    try {
        const name = String(req.body.name ?? "").replace(/\s+/g, " ").trim();
        const rows = Array.isArray(req.body.classes) ? req.body.classes : [];
        if (!name || name.length > 100) {
            return res.status(400).json({ success: false, message: "Enter the section name, for example STEM 12-Aristotle." });
        }
        if (!rows.length || rows.length > 30) {
            return res.status(400).json({ success: false, message: "Choose at least one subject." });
        }
        const subjectIds = rows.map((row) => Number(row.subject_id));
        if (new Set(subjectIds).size !== subjectIds.length) {
            return res.status(400).json({ success: false, message: "Each subject can be added only once." });
        }
        const [subjects] = await pool.query("SELECT subject_id, subject_name FROM subjects WHERE subject_id IN (?)", [subjectIds]);
        if (subjects.length !== subjectIds.length) {
            return res.status(400).json({ success: false, message: "One of the subjects does not exist." });
        }
        const teacherIds = [...new Set(rows.map((row) => Number(row.teacher_id)).filter(Boolean))];
        if (teacherIds.length) {
            const [teachers] = await pool.query("SELECT user_id FROM users WHERE user_id IN (?) AND role = 'teacher'", [teacherIds]);
            if (teachers.length !== teacherIds.length) {
                return res.status(400).json({ success: false, message: "One of the teachers does not exist." });
            }
        }
        const [existing] = await pool.query(
            `SELECT s.subject_name FROM classes c JOIN subjects s ON s.subject_id = c.subject_id
             WHERE c.name = ? AND c.status = 'active' AND c.subject_id IN (?)`,
            [name, subjectIds]
        );
        if (existing.length) {
            return res.status(409).json({ success: false, message: `${name} already has ${existing.map((row) => row.subject_name).join(", ")}.` });
        }

        await connection.beginTransaction();
        for (const row of rows) {
            await connection.query(
                "INSERT INTO classes (name, subject_id, teacher_id, schedule, status) VALUES (?, ?, ?, ?, 'active')",
                [name, Number(row.subject_id), Number(row.teacher_id) || null, String(row.schedule ?? "").trim().slice(0, 150) || null]
            );
        }
        await connection.commit();
        await logActivity(req, "Section created", `${name} • ${rows.length} ${rows.length === 1 ? "class" : "classes"}`, "Class");
        res.status(201).json({ success: true, message: `${rows.length} ${name} ${rows.length === 1 ? "class" : "classes"} created.` });
    } catch (error) {
        await connection.rollback().catch(() => {});
        if (dbErrorResponse(res, error)) return;
        console.error("Create section error:", error);
        res.status(500).json({ success: false, message: "Failed to create the section." });
    } finally {
        connection.release();
    }
}
