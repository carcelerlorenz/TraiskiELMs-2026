import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { messages } from "../utils/messages.js";
import { isOwner } from "../middleware/owner.middleware.js";
import { personName } from "../utils/ownerPrivacy.js";

// Records > Archived Accounts and Archived Subjects. Nothing is deleted: an
// account or subject that is archived (deactivated) waits here and can be
// restored. Who archived it shows as "System" when it was the Super Admin.

// GET /admin/archives/accounts
export async function getArchivedAccounts(req, res) {
    try {
        const owner = await isOwner(req.user.user_id);
        const [rows] = await pool.query(
            `SELECT u.user_id, u.first_name, u.last_name, u.username, u.role,
                    COALESCE(p.archived_at, u.updated_at) AS archived_at,
                    ${personName("ab", owner)} AS archived_by
             FROM users u
             LEFT JOIN user_profiles p ON p.user_id = u.user_id
             LEFT JOIN users ab ON ab.user_id = p.archived_by
             WHERE u.status = 'inactive' ${owner ? "" : "AND COALESCE(p.is_owner, 0) = 0"}
             ORDER BY archived_at DESC`
        );
        res.json({ success: true, data: rows });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Archived accounts error:", error);
        res.status(500).json({ success: false, message: "Failed to load archived accounts." });
    }
}

// POST /admin/archives/accounts/:id/restore
export async function restoreAccount(req, res) {
    try {
        const owner = await isOwner(req.user.user_id);
        const [[user]] = await pool.query(
            `SELECT u.user_id, u.first_name, u.last_name, u.username, u.role, u.status, COALESCE(p.is_owner, 0) AS is_owner
             FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id WHERE u.user_id = ?`,
            [req.params.id]
        );
        if (!user || (user.is_owner && !owner)) return res.status(404).json({ success: false, message: "Account not found." });
        // Administrator accounts are managed by the Super Admin only.
        if (user.role === "admin" && !owner) return res.status(403).json({ success: false, message: "Administrator accounts cannot be changed here." });
        if (user.status === "active") return res.status(400).json({ success: false, message: "Account already active." });
        await pool.query("UPDATE users SET status = 'active' WHERE user_id = ?", [user.user_id]);
        await pool.query("UPDATE user_profiles SET archived_at = NULL, archived_by = NULL WHERE user_id = ?", [user.user_id]);
        await logActivity(req, "Account restored", `${user.first_name} ${user.last_name} (${user.username})`, "User");
        res.json({ success: true, message: "Account restored." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Restore account error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// GET /admin/archives/subjects
export async function getArchivedSubjects(req, res) {
    try {
        const owner = await isOwner(req.user.user_id);
        const [rows] = await pool.query(
            `SELECT s.subject_id, s.subject_code, s.subject_name, s.grade_level,
                    COALESCE(s.archived_at, s.updated_at) AS archived_at,
                    ${personName("ab", owner)} AS archived_by,
                    (SELECT COUNT(*) FROM classes c WHERE c.subject_id = s.subject_id) AS class_count
             FROM subjects s
             LEFT JOIN users ab ON ab.user_id = s.archived_by
             WHERE s.status = 'inactive'
             ORDER BY archived_at DESC`
        );
        res.json({ success: true, data: rows });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Archived subjects error:", error);
        res.status(500).json({ success: false, message: "Failed to load archived subjects." });
    }
}

// POST /admin/archives/subjects/:id/restore
export async function restoreSubject(req, res) {
    try {
        const [[subject]] = await pool.query("SELECT subject_id, subject_name, status FROM subjects WHERE subject_id = ?", [req.params.id]);
        if (!subject) return res.status(404).json({ success: false, message: "Subject not found." });
        if (subject.status === "active") return res.status(400).json({ success: false, message: "Subject already active." });
        await pool.query("UPDATE subjects SET status = 'active', archived_at = NULL, archived_by = NULL WHERE subject_id = ?", [subject.subject_id]);
        await logActivity(req, "Subject restored", subject.subject_name, "Subject");
        res.json({ success: true, message: "Subject restored." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Restore subject error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}
