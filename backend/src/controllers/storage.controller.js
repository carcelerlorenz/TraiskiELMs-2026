import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { messages } from "../utils/messages.js";
import { notifyBySchoolMail } from "../utils/schoolMail.js";
import { backupsBeyond, listBackups, removeBackupsBeyond, storageStatus } from "../utils/storageUsage.js";

// Freeing cloud storage (Dashboard > Cloud storage): an admin asks to remove
// old database backups, keeping the newest few, and the Super Admin approves
// or rejects it in System Settings. Nothing is deleted before the approval,
// and what is removed is worked out again at that moment, so a backup made in
// between is kept. Each step is in the Audit Logs (category System).
const minKeep = 3;
const maxKeep = 50;

const size = (bytes) => (bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(2)} GB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

const requestSelect = `
    SELECT r.request_id AS id, r.keep_newest, r.reason, r.status, r.decision_note, r.removed_count, r.freed_bytes,
           r.created_at, r.decided_at,
           CONCAT_WS(' ', a.first_name, a.last_name) AS requested_by,
           CONCAT_WS(' ', d.first_name, d.last_name) AS decided_by
    FROM storage_cleanup_requests r
    LEFT JOIN users a ON a.user_id = r.requested_by
    LEFT JOIN users d ON d.user_id = r.decided_by`;

async function superAdminIds() {
    const [rows] = await pool.query("SELECT user_id FROM user_profiles WHERE is_owner = 1");
    return rows.map((row) => row.user_id);
}

// GET /admin/storage/cleanup: the backups, the request waiting (if any) with
// what it would remove now, and the last few decided.
export async function getStorageCleanup(req, res) {
    try {
        const backups = await listBackups();
        const [requests] = await pool.query(`${requestSelect} ORDER BY r.request_id DESC LIMIT 10`);
        const pending = requests.find((item) => item.status === "pending") ?? null;
        if (pending) {
            const { removed, bytes } = await backupsBeyond(pending.keep_newest);
            pending.would_remove = removed.length;
            pending.would_free = bytes;
        }
        res.json({ success: true, data: { backups, pending, history: requests.filter((item) => item.status !== "pending"), min_keep: minKeep, max_keep: maxKeep } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Storage cleanup list error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// POST /admin/storage/cleanup  body: { keep_newest, reason }
export async function requestStorageCleanup(req, res) {
    try {
        const keep = Number(req.body.keep_newest);
        const reason = String(req.body.reason ?? "").replace(/\s+/g, " ").trim();
        if (!Number.isInteger(keep) || keep < minKeep || keep > maxKeep) {
            return res.status(400).json({ success: false, message: `Keep between ${minKeep} and ${maxKeep} backups.` });
        }
        if (!reason) return res.status(400).json({ success: false, message: "Reason is required." });
        if (reason.length > 300) return res.status(400).json({ success: false, message: "Reason is too long (300 characters at most)." });
        const [[waiting]] = await pool.query("SELECT 1 AS found FROM storage_cleanup_requests WHERE status = 'pending'");
        if (waiting) return res.status(409).json({ success: false, message: "A cleanup request is already waiting for the Super Admin." });
        const { removed, bytes } = await backupsBeyond(keep);
        if (!removed.length) {
            return res.status(400).json({ success: false, message: `There are no more than ${plural(keep, "backup")}; nothing to remove.` });
        }
        const [result] = await pool.query(
            "INSERT INTO storage_cleanup_requests (requested_by, keep_newest, reason) VALUES (?, ?, ?)",
            [req.user.user_id, keep, reason]
        );
        const what = `Keep the newest ${plural(keep, "backup")}: removes ${removed.length}, frees ${size(bytes)}`;
        await logActivity(req, "Storage cleanup requested", `${what} • ${reason}`.slice(0, 250), "System");
        for (const ownerId of await superAdminIds()) {
            await notifyBySchoolMail(ownerId, {
                subject: "Storage cleanup waiting for your approval.",
                body: `${req.user.username} asked to free cloud storage.\n\n${what}.\nReason: ${reason}\n\nApprove or reject it in System Settings. Nothing is deleted until you approve.`,
            });
        }
        res.status(201).json({ success: true, message: "Request sent to the Super Admin.", data: { id: result.insertId } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Storage cleanup request error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// Takes the waiting request for a decision, so two clicks cannot both act on it.
async function claimPending(id, status, req, note) {
    const [result] = await pool.query(
        "UPDATE storage_cleanup_requests SET status = ?, decided_by = ?, decided_at = NOW(), decision_note = ? WHERE request_id = ? AND status = 'pending'",
        [status, req.user.user_id, note || null, id]
    );
    if (!result.affectedRows) return null;
    const [[request]] = await pool.query("SELECT request_id, requested_by, keep_newest, reason FROM storage_cleanup_requests WHERE request_id = ?", [id]);
    return request;
}
const notWaiting = (res) => res.status(409).json({ success: false, message: "This request is no longer waiting." });

// POST /admin/storage/cleanup/:id/approve (Super Admin, settings unlocked)
export async function approveStorageCleanup(req, res) {
    try {
        const request = await claimPending(Number(req.params.id), "approved", req, req.body?.note);
        if (!request) return notWaiting(res);
        const { count, bytes } = await removeBackupsBeyond(request.keep_newest);
        await pool.query("UPDATE storage_cleanup_requests SET removed_count = ?, freed_bytes = ? WHERE request_id = ?", [count, bytes, request.request_id]);
        const done = `Removed ${plural(count, "old backup")}, freed ${size(bytes)} (kept the newest ${request.keep_newest})`;
        await logActivity(req, "Storage cleanup approved", done, "System");
        if (request.requested_by && request.requested_by !== req.user.user_id) {
            await notifyBySchoolMail(request.requested_by, { subject: "Storage cleanup approved.", body: `The Super Admin approved your storage cleanup request.\n\n${done}.` });
        }
        const status = await storageStatus({ fresh: true });
        res.json({ success: true, message: `${done}.`, data: { removed_count: count, freed_bytes: bytes, storage: status } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Storage cleanup approve error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// POST /admin/storage/cleanup/:id/reject  body: { note } (Super Admin, settings unlocked)
export async function rejectStorageCleanup(req, res) {
    try {
        const note = String(req.body?.note ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
        const request = await claimPending(Number(req.params.id), "rejected", req, note);
        if (!request) return notWaiting(res);
        await logActivity(req, "Storage cleanup rejected", `Keep the newest ${plural(request.keep_newest, "backup")}${note ? ` • ${note}` : ""}`.slice(0, 250), "System");
        if (request.requested_by && request.requested_by !== req.user.user_id) {
            await notifyBySchoolMail(request.requested_by, { subject: "Storage cleanup rejected.", body: `The Super Admin rejected your storage cleanup request. No backups were removed.${note ? `\n\nNote: ${note}` : ""}` });
        }
        res.json({ success: true, message: "Request rejected. No backups were removed." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Storage cleanup reject error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}
