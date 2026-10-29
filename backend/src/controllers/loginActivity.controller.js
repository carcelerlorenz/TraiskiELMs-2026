import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { messages } from "../utils/messages.js";
import { endSessionRecord, loginActivityDays } from "../utils/loginEvents.js";

// Login Activity (Reports & Logs): the Super Admin only (requireOwner in
// admin.routes.js). Every login try for every account, newest first, and
// the sessions open now.

const pageSize = 25;
const exportLimit = 10000;
// 3 or more failures for one account within 15 minutes are highlighted.
const repeatedFailures = 3;
const roles = ["student", "teacher", "admin", "superadmin"];
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? ""));

// ?from=YYYY-MM-DD&to=YYYY-MM-DD&role=&result=success|failed&q=name or username
function filters(query) {
    const where = [];
    const params = [];
    if (isDate(query.from)) {
        where.push("e.created_at >= ?");
        params.push(`${query.from} 00:00:00`);
    }
    if (isDate(query.to)) {
        where.push("e.created_at < DATE_ADD(?, INTERVAL 1 DAY)");
        params.push(`${query.to} 00:00:00`);
    }
    if (roles.includes(query.role)) {
        where.push("e.role = ?");
        params.push(query.role);
    }
    if (["success", "failed"].includes(query.result)) {
        where.push("e.result = ?");
        params.push(query.result);
    }
    const term = String(query.q ?? "").trim().toLowerCase().slice(0, 100);
    if (term) {
        where.push("(LOWER(CONCAT_WS(' ', u.first_name, u.middle_name, u.last_name, u.suffix)) LIKE ? OR LOWER(u.username) LIKE ? OR LOWER(e.typed_username) LIKE ?)");
        params.push(`%${term}%`, `%${term}%`, `%${term}%`);
    }
    return { sql: where.length ? `WHERE ${where.join(" AND ")}` : "", params };
}

const eventSelect = `
    SELECT e.event_id, e.user_id, e.typed_username, e.role, e.result, e.reason, e.method,
           e.ip_address, e.device, e.created_at,
           u.first_name, u.last_name, u.username,
           CASE WHEN e.result = 'failed' THEN (
               SELECT COUNT(*) FROM login_events f
               WHERE f.result = 'failed'
                 AND (f.user_id = e.user_id OR (e.user_id IS NULL AND f.user_id IS NULL AND f.typed_username = e.typed_username))
                 AND f.created_at BETWEEN e.created_at - INTERVAL 15 MINUTE AND e.created_at + INTERVAL 15 MINUTE
           ) ELSE 0 END AS nearby_failures
    FROM login_events e
    LEFT JOIN users u ON u.user_id = e.user_id`;

const toRow = (row) => ({
    id: row.event_id,
    at: row.created_at,
    // An unknown account shows the name that was typed, only here.
    name: row.user_id ? `${row.first_name} ${row.last_name}` : "Unknown account",
    username: row.user_id ? row.username : row.typed_username,
    known: Boolean(row.user_id),
    role: row.role,
    device: row.device,
    ip: row.ip_address,
    result: row.result,
    reason: row.reason,
    method: row.method,
    repeated: row.result === "failed" && Number(row.nearby_failures) >= repeatedFailures,
});

// GET /admin/login-activity?page=1&...filters
export async function getLoginActivity(req, res) {
    try {
        const { sql, params } = filters(req.query);
        const [[{ total }]] = await pool.query(
            `SELECT COUNT(*) AS total FROM login_events e LEFT JOIN users u ON u.user_id = e.user_id ${sql}`,
            params
        );
        const pages = Math.max(1, Math.ceil(Number(total) / pageSize));
        const page = Math.min(pages, Math.max(1, Number.parseInt(req.query.page, 10) || 1));
        const [rows] = await pool.query(
            `${eventSelect} ${sql} ORDER BY e.created_at DESC, e.event_id DESC LIMIT ? OFFSET ?`,
            [...params, pageSize, (page - 1) * pageSize]
        );
        res.json({ success: true, data: { rows: rows.map(toRow), total: Number(total), page, pages, pageSize, keptDays: loginActivityDays } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Login activity error:", error);
        res.status(500).json({ success: false, message: "Failed to load login activity." });
    }
}

const roleNames = { student: "Student", teacher: "Teacher", admin: "Admin", superadmin: "Super Admin" };
const reasonNames = { wrong_password: "Wrong password", wrong_code: "Wrong code", locked: "Locked", inactive: "Archived account" };
const methodNames = { password: "Password only", authenticator: "Authenticator", sms: "SMS", email: "Email", backup: "Backup code" };
const csvCell = (value) => {
    const text = String(value ?? "");
    // A leading = + - @ would run as a formula in Excel.
    const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const pad = (number) => String(number).padStart(2, "0");
const stamp = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;

// GET /admin/login-activity/export?...filters: a CSV file that opens in Excel.
export async function exportLoginActivity(req, res) {
    try {
        const { sql, params } = filters(req.query);
        const [rows] = await pool.query(`${eventSelect} ${sql} ORDER BY e.created_at DESC, e.event_id DESC LIMIT ?`, [...params, exportLimit]);
        const lines = [
            ["Date and time", "Name", "Username", "Role", "Device and browser", "IP address", "Result", "Reason", "Method", "Repeated failures"],
            ...rows.map(toRow).map((row) => [
                stamp(new Date(row.at)), row.name, row.username, roleNames[row.role] ?? "", row.device, row.ip,
                row.result === "success" ? "Success" : "Failed", reasonNames[row.reason] ?? "", methodNames[row.method] ?? "Not recorded",
                row.repeated ? "Yes" : "",
            ]),
        ];
        await logActivity(req, "Login activity exported", `${rows.length} rows`, "Security");
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="login-activity-${stamp(new Date()).slice(0, 10)}.csv"`);
        // The byte-order mark makes Excel read the file as UTF-8 (ñ, •).
        res.send(`﻿${lines.map((line) => line.map(csvCell).join(",")).join("\r\n")}\r\n`);
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Login activity export error:", error);
        res.status(500).json({ success: false, message: "Failed to export login activity." });
    }
}

// Sessions that still work: not ended, not expired, not signed out, and
// started after the account's last password change.
const openSessions = `
    FROM user_sessions s
    JOIN users u ON u.user_id = s.user_id
    LEFT JOIN user_profiles p ON p.user_id = s.user_id
    WHERE s.ended_at IS NULL AND s.expires_at > NOW() AND u.status = 'active'
      AND (p.tokens_valid_after IS NULL OR s.created_at >= p.tokens_valid_after)
      AND NOT EXISTS (SELECT 1 FROM revoked_tokens r WHERE r.jti = s.jti)`;

// GET /admin/login-activity/sessions
export async function getActiveSessions(req, res) {
    try {
        const [rows] = await pool.query(
            `SELECT s.jti, s.user_id, s.device, s.ip_address, s.created_at, p.last_seen_at,
                    u.first_name, u.last_name, u.username, u.role, p.is_owner
             ${openSessions}
             ORDER BY s.created_at DESC`
        );
        res.json({
            success: true,
            data: rows.map((row) => ({
                id: row.jti,
                name: `${row.first_name} ${row.last_name}`,
                username: row.username,
                role: row.is_owner ? "superadmin" : row.role,
                device: row.device,
                ip: row.ip_address,
                since: row.created_at,
                lastSeen: row.last_seen_at,
                current: row.jti === req.user.jti,
            })),
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Active sessions error:", error);
        res.status(500).json({ success: false, message: "Failed to load active sessions." });
    }
}

// POST /admin/login-activity/sessions/:id/end: logs that session out; the
// person sees "Session ended by administrator." on their next request.
export async function endActiveSession(req, res) {
    try {
        const jti = String(req.params.id ?? "");
        if (jti === req.user.jti) return res.status(400).json({ success: false, message: "Use Log out for this session." });
        const [[session]] = await pool.query(`SELECT s.jti, s.expires_at, u.username ${openSessions} AND s.jti = ?`, [jti]);
        if (!session) return res.status(404).json({ success: false, message: "Session already ended." });
        await endSessionRecord(jti, "administrator");
        await pool.query("INSERT IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)", [jti, session.expires_at]);
        await logActivity(req, "Session ended by administrator", session.username, "Security");
        res.json({ success: true, message: "Session ended." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("End session error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}
