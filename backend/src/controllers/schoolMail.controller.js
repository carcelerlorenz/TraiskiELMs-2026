import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { messages } from "../utils/messages.js";

// School Mail: the signed-in person's own inbox (read-only). Every query is
// limited to req.user.user_id, so no one can read another person's mail.

// GET /api/school-mail  -> { mail: [{ id, subject, preview, created_at, read }], unread }
export async function getSchoolMail(req, res) {
    try {
        const [rows] = await pool.query(
            `SELECT mail_id, subject, LEFT(body, 120) AS preview, created_at, read_at IS NOT NULL AS is_read
             FROM school_mail WHERE user_id = ? ORDER BY created_at DESC, mail_id DESC LIMIT 200`,
            [req.user.user_id]
        );
        res.json({
            success: true,
            data: {
                mail: rows.map((row) => ({ id: row.mail_id, subject: row.subject, preview: row.preview, created_at: row.created_at, read: Boolean(row.is_read) })),
                unread: rows.filter((row) => !row.is_read).length,
            },
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("School Mail list error:", error);
        res.status(500).json({ success: false, message: "Failed to load School Mail." });
    }
}

// GET /api/school-mail/unread -> { unread } (for the menu badge)
export async function getSchoolMailUnread(req, res) {
    try {
        const [[row]] = await pool.query("SELECT COUNT(*) AS unread FROM school_mail WHERE user_id = ? AND read_at IS NULL", [req.user.user_id]);
        res.json({ success: true, data: { unread: Number(row.unread) } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// GET /api/school-mail/:id -> the whole message; it is now read.
export async function openSchoolMail(req, res) {
    try {
        const [[mail]] = await pool.query(
            "SELECT mail_id, to_address, subject, body, created_at FROM school_mail WHERE mail_id = ? AND user_id = ?",
            [req.params.id, req.user.user_id]
        );
        if (!mail) return res.status(404).json({ success: false, message: "Message not found." });
        await pool.query("UPDATE school_mail SET read_at = COALESCE(read_at, NOW()) WHERE mail_id = ? AND user_id = ?", [mail.mail_id, req.user.user_id]);
        res.json({ success: true, data: { id: mail.mail_id, to: mail.to_address, subject: mail.subject, body: mail.body, created_at: mail.created_at } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("School Mail open error:", error);
        res.status(500).json({ success: false, message: "Failed to open the message." });
    }
}
