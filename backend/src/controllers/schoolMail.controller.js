import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { messages } from "../utils/messages.js";

// School Mail: the signed-in person's own inbox (read-only, apart from read /
// unread). Every query is limited to req.user.user_id, so no one can read or
// change another person's mail.

// GET /api/school-mail  -> { mail: [{ id, category, subject, preview, created_at, read }], unread }
export async function getSchoolMail(req, res) {
    try {
        const [rows] = await pool.query(
            `SELECT mail_id, category, subject, body, created_at, read_at IS NOT NULL AS is_read
             FROM school_mail WHERE user_id = ? ORDER BY created_at DESC, mail_id DESC LIMIT 200`,
            [req.user.user_id]
        );
        res.json({
            success: true,
            data: {
                // The whole text, so the search covers it (notices are short).
                mail: rows.map((row) => ({ id: row.mail_id, category: row.category, subject: row.subject, preview: row.body.slice(0, 120), text: row.body, created_at: row.created_at, read: Boolean(row.is_read) })),
                unread: rows.filter((row) => !row.is_read).length,
            },
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("School Mail list error:", error);
        res.status(500).json({ success: false, message: "Failed to load School Mail." });
    }
}

// GET /api/school-mail/unread -> { unread, recent }: the badge's count and
// the newest few messages, short enough for the header's School Mail panel to
// poll without pulling the whole inbox.
export async function getSchoolMailUnread(req, res) {
    try {
        const [[row]] = await pool.query("SELECT COUNT(*) AS unread FROM school_mail WHERE user_id = ? AND read_at IS NULL", [req.user.user_id]);
        const [recent] = await pool.query(
            `SELECT mail_id, subject, LEFT(body, 120) AS preview, created_at, read_at IS NOT NULL AS is_read
             FROM school_mail WHERE user_id = ? ORDER BY created_at DESC, mail_id DESC LIMIT 6`,
            [req.user.user_id]
        );
        res.json({
            success: true,
            data: {
                unread: Number(row.unread),
                recent: recent.map((mail) => ({
                    id: mail.mail_id,
                    subject: mail.subject,
                    preview: mail.preview,
                    created_at: mail.created_at,
                    read: Boolean(mail.is_read),
                })),
            },
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// PATCH /api/school-mail/read-all -> every message is read.
export async function markAllSchoolMailRead(req, res) {
    try {
        await pool.query("UPDATE school_mail SET read_at = NOW() WHERE user_id = ? AND read_at IS NULL", [req.user.user_id]);
        res.json({ success: true, message: "All messages marked as read.", data: { unread: 0 } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// PATCH /api/school-mail/:id/read  body: { read: true | false }
export async function setSchoolMailRead(req, res) {
    try {
        const read = req.body.read !== false;
        const [result] = await pool.query(
            `UPDATE school_mail SET read_at = ${read ? "COALESCE(read_at, NOW())" : "NULL"} WHERE mail_id = ? AND user_id = ?`,
            [req.params.id, req.user.user_id]
        );
        if (!result.affectedRows) return res.status(404).json({ success: false, message: "Message not found." });
        const [[row]] = await pool.query("SELECT COUNT(*) AS unread FROM school_mail WHERE user_id = ? AND read_at IS NULL", [req.user.user_id]);
        res.json({ success: true, message: read ? "Marked as read." : "Marked as unread.", data: { unread: Number(row.unread) } });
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
