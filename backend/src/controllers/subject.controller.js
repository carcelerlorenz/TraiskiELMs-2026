import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";

const allowedStatus = ["active", "inactive"];

const subjectSelect = `
    SELECT
        subject_id,
        subject_code,
        subject_name,
        grade_level,
        description,
        status,
        created_at,
        updated_at
    FROM subjects`;

function validateSubject(body) {
    if (!body.subject_code || !body.subject_name) {
        return "Subject code and subject name are required.";
    }
    if (body.status && !allowedStatus.includes(body.status)) {
        return "Status must be active or inactive.";
    }
    return "";
}


// GET ALL SUBJECTS
export async function getSubjects(req, res) {
    try {
        const [subjects] = await pool.query(`${subjectSelect} ORDER BY subject_id DESC`);

        res.status(200).json({
            success: true,
            data: subjects
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get subjects error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve subjects."
        });
    }
}


// GET SUBJECT BY ID
export async function getSubjectById(req, res) {
    try {
        const { id } = req.params;

        const [subjects] = await pool.query(`${subjectSelect} WHERE subject_id = ?`, [id]);

        if (subjects.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Subject not found."
            });
        }

        res.status(200).json({
            success: true,
            data: subjects[0]
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get subject error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve subject."
        });
    }
}


// CREATE SUBJECT
export async function createSubject(req, res) {
    try {
        const {
            subject_code,
            subject_name,
            grade_level,
            description
        } = req.body;
        const status = req.body.status || "active";

        const problem = validateSubject(req.body);
        if (problem) {
            return res.status(400).json({
                success: false,
                message: problem
            });
        }

        const [existingSubject] = await pool.query(
            `SELECT subject_id
             FROM subjects
             WHERE subject_code = ?`,
            [subject_code]
        );

        if (existingSubject.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Subject code already exists."
            });
        }

        const [result] = await pool.query(
            `INSERT INTO subjects
                (subject_code, subject_name, grade_level, description, status)
             VALUES (?, ?, ?, ?, ?)`,
            [
                subject_code,
                subject_name,
                grade_level || null,
                description || null,
                status
            ]
        );

        await logActivity(req, "Subject created", subject_name, "Subject");

        const [subjects] = await pool.query(`${subjectSelect} WHERE subject_id = ?`, [result.insertId]);

        res.status(201).json({
            success: true,
            message: "Subject created successfully.",
            data: subjects[0]
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Create subject error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create subject."
        });
    }
}


// UPDATE SUBJECT
export async function updateSubject(req, res) {
    try {
        const { id } = req.params;

        const {
            subject_code,
            subject_name,
            grade_level,
            description
        } = req.body;
        const status = req.body.status || "active";

        const problem = validateSubject(req.body);
        if (problem) {
            return res.status(400).json({
                success: false,
                message: problem
            });
        }

        const [existingSubject] = await pool.query(
            `SELECT subject_id, status
             FROM subjects
             WHERE subject_id = ?`,
            [id]
        );

        if (existingSubject.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Subject not found."
            });
        }

        const [duplicateCode] = await pool.query(
            `SELECT subject_id
             FROM subjects
             WHERE subject_code = ?
             AND subject_id != ?`,
            [subject_code, id]
        );

        if (duplicateCode.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Subject code already exists."
            });
        }

        await pool.query(
            `UPDATE subjects
             SET subject_code = ?,
                 subject_name = ?,
                 grade_level = ?,
                 description = ?,
                 status = ?
             WHERE subject_id = ?`,
            [
                subject_code,
                subject_name,
                grade_level || null,
                description || null,
                status,
                id
            ]
        );

        await logActivity(
            req,
            existingSubject[0].status !== status && status === "inactive"
                ? "Subject deactivated"
                : "Subject updated",
            subject_name,
            "Subject"
        );

        const [subjects] = await pool.query(`${subjectSelect} WHERE subject_id = ?`, [id]);

        res.status(200).json({
            success: true,
            message: "Subject updated successfully.",
            data: subjects[0]
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Update subject error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update subject."
        });
    }
}


// DELETE SUBJECT
export async function deleteSubject(req, res) {
    try {
        const { id } = req.params;

        const [existingSubject] = await pool.query(
            `SELECT subject_id, subject_name
             FROM subjects
             WHERE subject_id = ?`,
            [id]
        );

        if (existingSubject.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Subject not found."
            });
        }

        await pool.query(
            `DELETE FROM subjects
             WHERE subject_id = ?`,
            [id]
        );

        await logActivity(req, "Subject deleted", existingSubject[0].subject_name, "Subject");

        res.status(200).json({
            success: true,
            message: "Subject deleted successfully."
        });

    } catch (error) {
        // Subjects that still have classes, assignments, etc. cannot be removed.
        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                success: false,
                message: "This subject is still used by classes or learning content. Deactivate it instead."
            });
        }

        if (dbErrorResponse(res, error)) return;
        console.error("Delete subject error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to delete subject."
        });
    }
}
