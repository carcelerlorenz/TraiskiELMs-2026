import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { messages } from "../utils/messages.js";
import { isOwner } from "../middleware/owner.middleware.js";
import { personName } from "../utils/ownerPrivacy.js";
import { deleteAccount, schoolRecordsOf } from "../utils/accountDeletion.js";
import { archiveClass, archiveSection, archiveSubject, restoreClass, restoreSection, restoreSubject as restoreSubjectRows } from "../utils/archives.js";

// Records > Archived Accounts and Archived Subjects. Nothing is deleted: an
// account or subject that is archived waits here and can be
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
             WHERE u.status = 'inactive' AND p.deleted_at IS NULL ${owner ? "" : "AND COALESCE(p.is_owner, 0) = 0"}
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
             FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id WHERE u.user_id = ? AND p.deleted_at IS NULL`,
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

// Runs one archive or restore in a transaction; `work` returns "" or a message.
async function inTransaction(res, work) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const problem = await work(connection);
        if (problem) {
            await connection.rollback();
            res.status(400).json({ success: false, message: problem });
            return false;
        }
        await connection.commit();
        return true;
    } catch (error) {
        await connection.rollback().catch(() => {});
        throw error;
    } finally {
        connection.release();
    }
}

function failed(res, error, label) {
    if (dbErrorResponse(res, error)) return;
    console.error(`${label} error:`, error);
    res.status(500).json({ success: false, message: messages.connection });
}

async function findClassName(classId) {
    const [[row]] = await pool.query(
        "SELECT c.class_id, c.name, s.subject_name FROM classes c JOIN subjects s ON s.subject_id = c.subject_id WHERE c.class_id = ?",
        [classId]
    );
    return row ?? null;
}

const classCount = (n) => `${n} ${Number(n) === 1 ? "class" : "classes"}`;

// POST /admin/archives/subjects/:id/restore (its classes archived with it come back too)
export async function restoreSubject(req, res) {
    try {
        const [[subject]] = await pool.query("SELECT subject_id, subject_name, status FROM subjects WHERE subject_id = ?", [req.params.id]);
        if (!subject) return res.status(404).json({ success: false, message: "Subject not found." });
        if (subject.status === "active") return res.status(400).json({ success: false, message: "Subject already active." });
        if (!(await inTransaction(res, (db) => restoreSubjectRows(db, subject.subject_id)))) return;
        await logActivity(req, "Subject restored", subject.subject_name, "Subject");
        res.json({ success: true, message: "Subject restored." });
    } catch (error) {
        failed(res, error, "Restore subject");
    }
}

// GET /admin/archives/items: Records > Archived Classes & Subjects. Sections
// archived whole, classes archived by themselves, and subjects (with how many
// of their classes went with them). Newest first.
export async function getArchivedItems(req, res) {
    try {
        const owner = await isOwner(req.user.user_id);
        const [sections] = await pool.query(
            `SELECT c.name, COUNT(*) AS class_count, MAX(c.archived_at) AS archived_at,
                    ANY_VALUE(${personName("ab", owner)}) AS archived_by
             FROM classes c LEFT JOIN users ab ON ab.user_id = c.archived_by
             WHERE c.status = 'inactive' AND c.archived_via = 'section'
             GROUP BY c.name`
        );
        const [classes] = await pool.query(
            `SELECT c.class_id, c.name, s.subject_name, c.archived_at, ${personName("ab", owner)} AS archived_by
             FROM classes c JOIN subjects s ON s.subject_id = c.subject_id
             LEFT JOIN users ab ON ab.user_id = c.archived_by
             WHERE c.status = 'inactive' AND c.archived_via = 'class'`
        );
        const [subjects] = await pool.query(
            `SELECT s.subject_id, s.subject_code, s.subject_name, COALESCE(s.archived_at, s.updated_at) AS archived_at,
                    ${personName("ab", owner)} AS archived_by,
                    (SELECT COUNT(*) FROM classes c WHERE c.subject_id = s.subject_id AND c.status = 'inactive' AND c.archived_via = 'subject') AS class_count
             FROM subjects s LEFT JOIN users ab ON ab.user_id = s.archived_by
             WHERE s.status = 'inactive'`
        );
        const items = [
            ...sections.map((row) => ({ type: "Section", id: row.name, name: row.name, detail: classCount(row.class_count), archived_at: row.archived_at, archived_by: row.archived_by })),
            ...classes.map((row) => ({ type: "Class", id: String(row.class_id), name: `${row.name} • ${row.subject_name}`, detail: row.subject_name, archived_at: row.archived_at, archived_by: row.archived_by })),
            ...subjects.map((row) => ({ type: "Subject", id: String(row.subject_id), name: row.subject_name, detail: `${row.subject_code} • ${classCount(row.class_count)}`, archived_at: row.archived_at, archived_by: row.archived_by })),
        ].sort((a, b) => new Date(b.archived_at ?? 0) - new Date(a.archived_at ?? 0));
        res.json({ success: true, data: items });
    } catch (error) {
        failed(res, error, "Archived items");
    }
}

// POST /admin/archives/archive  body: { type: "Section" | "Class" | "Subject", id }
// (a section's id is its name).
export async function archiveItem(req, res) {
    try {
        const { type } = req.body;
        const id = String(req.body.id ?? "").trim();
        const userId = req.user.user_id;
        if (!id) return res.status(400).json({ success: false, message: "Nothing to archive." });
        if (type === "Section") {
            if (!(await inTransaction(res, (db) => archiveSection(db, id, userId)))) return;
            await logActivity(req, "Section archived", id, "Class");
            return res.json({ success: true, message: "Section archived." });
        }
        if (type === "Class") {
            const row = await findClassName(id);
            if (!row) return res.status(404).json({ success: false, message: "Class not found." });
            if (!(await inTransaction(res, (db) => archiveClass(db, row.class_id, userId)))) return;
            await logActivity(req, "Class archived", `${row.name} • ${row.subject_name}`, "Class");
            return res.json({ success: true, message: "Class archived." });
        }
        if (type === "Subject") {
            const [[subject]] = await pool.query("SELECT subject_id, subject_name FROM subjects WHERE subject_id = ?", [id]);
            if (!subject) return res.status(404).json({ success: false, message: "Subject not found." });
            if (!(await inTransaction(res, (db) => archiveSubject(db, subject.subject_id, userId)))) return;
            await logActivity(req, "Subject archived", subject.subject_name, "Subject");
            return res.json({ success: true, message: "Subject archived." });
        }
        res.status(400).json({ success: false, message: "Invalid type." });
    } catch (error) {
        failed(res, error, "Archive");
    }
}

// POST /admin/archives/restore  body: { type, id }
export async function restoreItem(req, res) {
    try {
        const { type } = req.body;
        const id = String(req.body.id ?? "").trim();
        if (type === "Subject") {
            req.params.id = id;
            return restoreSubject(req, res);
        }
        if (type === "Section") {
            if (!(await inTransaction(res, (db) => restoreSection(db, id)))) return;
            await logActivity(req, "Section restored", id, "Class");
            return res.json({ success: true, message: "Section restored." });
        }
        if (type === "Class") {
            const row = await findClassName(id);
            if (!row) return res.status(404).json({ success: false, message: "Class not found." });
            if (!(await inTransaction(res, (db) => restoreClass(db, row.class_id)))) return;
            await logActivity(req, "Class restored", `${row.name} • ${row.subject_name}`, "Class");
            return res.json({ success: true, message: "Class restored." });
        }
        res.status(400).json({ success: false, message: "Invalid type." });
    } catch (error) {
        failed(res, error, "Restore");
    }
}

// The archived account the Super Admin may delete permanently, or a reason not to.
async function deletableAccount(req) {
    const [[user]] = await pool.query(
        `SELECT u.user_id, u.first_name, u.last_name, u.username, u.email, u.status, COALESCE(p.is_owner, 0) AS is_owner, p.deleted_at
         FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id WHERE u.user_id = ?`,
        [req.params.id]
    );
    if (!user || user.deleted_at || user.is_owner) return { status: 404, message: "Account not found." };
    if (Number(user.user_id) === Number(req.user.user_id)) return { status: 400, message: "You can't delete your own account." };
    if (user.status !== "inactive") return { status: 400, message: "Archive the account first." };
    return { user };
}

// GET /admin/archives/accounts/:id/delete (Super Admin): what deleting will
// do, shown in the pop-up before confirming: "delete" (no school records) or
// "anonymize" (with the kinds of records that are kept).
export async function accountDeletionCheck(req, res) {
    try {
        const found = await deletableAccount(req);
        if (!found.user) return res.status(found.status).json({ success: false, message: found.message });
        const records = await schoolRecordsOf(pool, found.user.user_id);
        res.json({ success: true, data: { username: found.user.username, mode: records.length ? "anonymize" : "delete", records } });
    } catch (error) {
        failed(res, error, "Account deletion check");
    }
}

// DELETE /admin/archives/accounts/:id (Super Admin)  body: { username }
// The username must be typed to confirm. The Audit Log keeps who, when and
// which username, nothing else about the person.
export async function deleteAccountPermanently(req, res) {
    try {
        const found = await deletableAccount(req);
        if (!found.user) return res.status(found.status).json({ success: false, message: found.message });
        const { user } = found;
        if (String(req.body.username ?? "").trim() !== user.username) {
            return res.status(400).json({ success: false, message: "Type the username to confirm." });
        }
        let mode = "";
        await inTransaction(res, async (db) => {
            mode = await deleteAccount(db, user);
            return "";
        });
        await logActivity(req, mode === "deleted" ? "Account deleted" : "Account deleted (records kept, anonymized)", user.username, "User");
        res.json({ success: true, message: "Account deleted." });
    } catch (error) {
        failed(res, error, "Delete account");
    }
}
