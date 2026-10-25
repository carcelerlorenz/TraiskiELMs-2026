import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { notifyUsers } from "../utils/notify.js";

const allowedStatus = ["open", "in_progress", "resolved"];
const allowedPriority = ["normal", "high"];

const concernSelect = `
    SELECT
        c.concern_id,
        c.requester_id,
        CONCAT(u.first_name, ' ', u.last_name) AS requester_name,
        u.role AS requester_role,
        c.category,
        c.subject,
        c.details,
        c.priority,
        c.status,
        c.created_at,
        c.updated_at
    FROM support_concerns c
    JOIN users u ON u.user_id = c.requester_id`;


// GET CONCERNS: admins see all, other users only their own.
export async function getConcerns(req, res) {
    try {
        const isAdmin = req.user.role === "admin";
        const [rows] = await pool.query(
            `${concernSelect}${isAdmin ? "" : " WHERE c.requester_id = ?"} ORDER BY c.created_at DESC`,
            isAdmin ? [] : [req.user.user_id]
        );

        res.status(200).json({
            success: true,
            data: rows
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get support concerns error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve support concerns."
        });
    }
}


// CREATE CONCERN (any signed-in user)
export async function createConcern(req, res) {
    try {
        const { category, subject, details } = req.body;
        const priority = req.body.priority || "normal";

        if (!category || !String(subject ?? "").trim()) {
            return res.status(400).json({
                success: false,
                message: "Category and subject are required."
            });
        }
        if (!String(details ?? "").trim()) {
            return res.status(400).json({ success: false, message: "Describe the concern in the details." });
        }

        if (!allowedPriority.includes(priority)) {
            return res.status(400).json({
                success: false,
                message: "Priority must be normal or high."
            });
        }

        const [result] = await pool.query(
            `INSERT INTO support_concerns (requester_id, category, subject, details, priority)
             VALUES (?, ?, ?, ?, ?)`,
            [req.user.user_id, category, subject, details || null, priority]
        );

        const [rows] = await pool.query(`${concernSelect} WHERE c.concern_id = ?`, [result.insertId]);

        res.status(201).json({
            success: true,
            message: "Support concern submitted.",
            data: rows[0]
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Create support concern error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to submit support concern."
        });
    }
}


// UPDATE CONCERN STATUS (admin)
export async function updateConcernStatus(req, res) {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!allowedStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be open, in_progress, or resolved."
            });
        }

        const [result] = await pool.query(
            "UPDATE support_concerns SET status = ? WHERE concern_id = ?",
            [status, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Support concern not found."
            });
        }

        const label = { open: "Open", in_progress: "In Progress", resolved: "Resolved" }[status];
        await logActivity(req, "Support concern updated", `SUP-${id} • ${label}`, "Support");

        const [rows] = await pool.query(`${concernSelect} WHERE c.concern_id = ?`, [id]);
        if (rows[0]) {
            await notifyUsers([rows[0].requester_id], {
                title: `Support request SUP-${id}`,
                message: `Your request "${rows[0].subject}" is now ${label.toLowerCase()}.`,
                category: "Account",
                page: "Help & Support"
            });
        }

        res.status(200).json({
            success: true,
            message: "Support concern updated.",
            data: rows[0]
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Update support concern error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update support concern."
        });
    }
}
