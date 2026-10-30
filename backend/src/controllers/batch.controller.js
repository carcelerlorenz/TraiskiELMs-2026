import bcrypt from "bcrypt";
import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { messages } from "../utils/messages.js";
import { notifyBySchoolMail, schoolMailNotices } from "../utils/schoolMail.js";
import { insertNewAccount, newAccountPassword, newAccountProblem } from "./user.controller.js";

// Batch registration (User Management > Batch registration): an admin fills
// in the account form for up to 50 students and sends them together; no
// account is made until the Super Admin approves. Each student is checked
// exactly like Add account (newAccountProblem), once when sent and again on
// approval, and gets the same temporary password (last name + LRN), changed
// at first login. Each step is in the Audit Logs (category User).
export const batchLimit = 50;

const rowFields = ["first_name", "middle_name", "last_name", "suffix", "birthdate", "sex", "email", "username", "lrn",
    "recovery_email", "contact_number", "guardian_name", "guardian_contact", "address"];
// Only the account form's fields, always a student.
const pickRow = (row) => ({
    ...Object.fromEntries(rowFields.map((key) => [key, String(row?.[key] ?? "").trim()])),
    role: "student",
    status: "active",
});
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const tidyNote = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

// The values one student may not share with another in the same batch, with
// the account form field each problem goes under.
const sameInBatch = [
    ["username", "username", "Same username as student"],
    ["email", "emailName", "Same school email as student"],
    ["lrn", "lrn", "Same LRN as student"],
    ["contact_number", "contactNumber", "Same mobile number as student"],
    ["recovery_email", "gmail", "Same Gmail as student"],
];

// LRNs and usernames already in a batch waiting for approval (other than skipId).
async function waitingStudents(skipId = 0) {
    const [batches] = await pool.query("SELECT `rows` FROM batch_registrations WHERE status = 'pending' AND batch_id <> ?", [skipId]);
    const lrns = new Set();
    const usernames = new Set();
    for (const batch of batches) {
        for (const row of batch.rows ?? []) {
            if (row.lrn) lrns.add(row.lrn);
            if (row.username) usernames.add(row.username.toLowerCase());
        }
    }
    return { lrns, usernames };
}

// Checks every row (tidying it in place). Returns [{ index, field, message }],
// empty when all can be created. skipId: the batch being approved.
async function rowProblems(rows, skipId = 0) {
    const problems = [];
    const seen = sameInBatch.map(() => new Map());
    const waiting = await waitingStudents(skipId);
    for (const [index, row] of rows.entries()) {
        const issue = await newAccountProblem(row);
        if (issue) {
            problems.push({ index, field: issue.problem.field ?? null, message: String(issue.problem) });
            continue;
        }
        const clash = sameInBatch.findIndex(([key], i) => row[key] && seen[i].has(String(row[key]).toLowerCase()));
        if (clash >= 0) {
            const [key, field, label] = sameInBatch[clash];
            problems.push({ index, field, message: `${label} ${seen[clash].get(String(row[key]).toLowerCase()) + 1}.` });
            continue;
        }
        sameInBatch.forEach(([key], i) => { if (row[key]) seen[i].set(String(row[key]).toLowerCase(), index); });
        if (!skipId && waiting.lrns.has(row.lrn)) {
            problems.push({ index, field: "lrn", message: "This LRN is already in a batch waiting for approval." });
        } else if (!skipId && waiting.usernames.has(row.username.toLowerCase())) {
            problems.push({ index, field: "username", message: "This username is already in a batch waiting for approval." });
        }
    }
    return problems;
}

async function superAdminIds() {
    const [rows] = await pool.query("SELECT user_id FROM user_profiles WHERE is_owner = 1");
    return rows.map((row) => row.user_id);
}

const batchSelect = `
    SELECT b.batch_id AS id, b.note, b.student_count, b.\`rows\`, b.status, b.decision_note, b.created_count,
           b.created_at, b.decided_at, b.requested_by AS requested_by_id,
           CONCAT_WS(' ', a.first_name, a.last_name) AS requested_by,
           CONCAT_WS(' ', d.first_name, d.last_name) AS decided_by
    FROM batch_registrations b
    LEFT JOIN users a ON a.user_id = b.requested_by
    LEFT JOIN users d ON d.user_id = b.decided_by`;

// GET /users/batches: every batch waiting, and the last few decided.
export async function getBatches(req, res) {
    try {
        const [pending] = await pool.query(`${batchSelect} WHERE b.status = 'pending' ORDER BY b.batch_id`);
        const [decided] = await pool.query(`${batchSelect} WHERE b.status <> 'pending' AND b.closed_at IS NULL ORDER BY b.decided_at DESC, b.batch_id DESC LIMIT 10`);
        res.json({ success: true, data: { pending, decided, limit: batchLimit } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Batch registration list error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// POST /users/batches  body: { rows: [account form fields], note }
// Nothing is saved when a student has a problem: problems come back by row.
export async function requestBatch(req, res) {
    try {
        const input = Array.isArray(req.body.rows) ? req.body.rows : [];
        const note = tidyNote(req.body.note);
        if (!input.length) return res.status(400).json({ success: false, message: "Add at least 1 student." });
        if (input.length > batchLimit) return res.status(400).json({ success: false, message: `Maximum ${batchLimit} students per batch.` });
        if (note.length > 300) return res.status(400).json({ success: false, message: "Note is too long (300 characters at most)." });

        const rows = input.map(pickRow);
        const problems = await rowProblems(rows);
        if (problems.length) {
            return res.status(400).json({
                success: false,
                message: `${plural(problems.length, "student")} ${problems.length === 1 ? "needs" : "need"} fixing.`,
                problems,
            });
        }

        const [result] = await pool.query(
            "INSERT INTO batch_registrations (requested_by, note, student_count, `rows`) VALUES (?, ?, ?, ?)",
            [req.user.user_id, note || null, rows.length, JSON.stringify(rows)]
        );
        await logActivity(req, "Batch registration requested", `${plural(rows.length, "student")}${note ? ` • ${note}` : ""}`.slice(0, 250), "User");
        for (const ownerId of await superAdminIds()) {
            await notifyBySchoolMail(ownerId, {
                subject: "Batch registration waiting for your approval.",
                body: `${req.user.username} asked to register ${plural(rows.length, "student")}.${note ? `\nNote: ${note}` : ""}\n\nApprove or reject it in User Management. No account is made until you approve.`,
            });
        }
        res.status(201).json({ success: true, message: `${plural(rows.length, "student")} sent to the Super Admin.`, data: { id: result.insertId } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Batch registration request error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// Takes the waiting batch for a decision, so two clicks cannot both act on it.
async function claimPending(id, status, req, note) {
    const [result] = await pool.query(
        "UPDATE batch_registrations SET status = ?, decided_by = ?, decided_at = NOW(), decision_note = ? WHERE batch_id = ? AND status = 'pending'",
        [status, req.user.user_id, note || null, id]
    );
    if (!result.affectedRows) return null;
    const [[batch]] = await pool.query("SELECT batch_id, requested_by, student_count, `rows`, note FROM batch_registrations WHERE batch_id = ?", [id]);
    return batch;
}
const notWaiting = (res) => res.status(409).json({ success: false, message: "This batch is no longer waiting." });

// POST /users/batches/:id/approve (Super Admin): each student is checked
// again; one who became a duplicate while the batch waited is skipped and
// the rest are created together.
export async function approveBatch(req, res) {
    const id = Number(req.params.id);
    let batch = null;
    try {
        batch = await claimPending(id, "approved", req, null);
        if (!batch) return notWaiting(res);
        const rows = (batch.rows ?? []).map(pickRow);
        const problems = new Map((await rowProblems(rows, id)).map((problem) => [problem.index, problem]));
        const ready = rows.filter((row, index) => !problems.has(index));
        const hashes = await Promise.all(ready.map((row) => bcrypt.hash(newAccountPassword(row), 10)));

        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();
            for (const [index, row] of ready.entries()) row.user_id = await insertNewAccount(row, hashes[index], connection);
            await connection.commit();
        } catch (error) {
            await connection.rollback().catch(() => {});
            throw error;
        } finally {
            connection.release();
        }

        const results = rows.map((row, index) => (problems.has(index)
            ? { ...row, created: false, problem: problems.get(index).message }
            : { ...row, created: true }));
        await pool.query("UPDATE batch_registrations SET `rows` = ?, created_count = ? WHERE batch_id = ?", [JSON.stringify(results), ready.length, id]);
        for (const row of ready) await notifyBySchoolMail(row.user_id, schoolMailNotices.welcome({ email: row.email, username: row.username }));

        const done = `${plural(ready.length, "student account")} created${problems.size ? `, ${problems.size} skipped` : ""}`;
        await logActivity(req, "Batch registration approved", `${done}${batch.note ? ` • ${batch.note}` : ""}`.slice(0, 250), "User");
        if (batch.requested_by && batch.requested_by !== req.user.user_id) {
            await notifyBySchoolMail(batch.requested_by, {
                subject: "Batch registration approved.",
                body: `The Super Admin approved your batch registration.\n\n${done}.${problems.size ? " Open the batch in User Management to see who was skipped and why." : ""}\nThe temporary passwords (last name + LRN) are listed in the batch.`,
            });
        }
        res.json({ success: true, message: `${done}.`, data: { created_count: ready.length, skipped: problems.size } });
    } catch (error) {
        // Nothing was created: the batch waits again.
        if (batch) {
            await pool.query("UPDATE batch_registrations SET status = 'pending', decided_by = NULL, decided_at = NULL WHERE batch_id = ?", [id]).catch(() => {});
        }
        if (dbErrorResponse(res, error)) return;
        console.error("Batch registration approve error:", error);
        res.status(500).json({ success: false, message: "Approval failed. No account was created." });
    }
}

// POST /users/batches/:id/close: takes a decided batch (approved or rejected)
// off User Management. The record stays in the database and the Audit Logs.
export async function closeBatch(req, res) {
    try {
        const [result] = await pool.query(
            "UPDATE batch_registrations SET closed_at = NOW() WHERE batch_id = ? AND status <> 'pending' AND closed_at IS NULL",
            [Number(req.params.id)]
        );
        if (!result.affectedRows) return res.status(409).json({ success: false, message: "Only a decided batch can be closed." });
        await logActivity(req, "Batch registration closed", `Batch ${Number(req.params.id)}`, "User");
        res.json({ success: true, message: "Batch closed." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Batch registration close error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// POST /users/batches/:id/reject  body: { note } (Super Admin)
export async function rejectBatch(req, res) {
    try {
        const note = tidyNote(req.body?.note).slice(0, 300);
        const batch = await claimPending(Number(req.params.id), "rejected", req, note);
        if (!batch) return notWaiting(res);
        await logActivity(req, "Batch registration rejected", `${plural(batch.student_count, "student")}${note ? ` • ${note}` : ""}`.slice(0, 250), "User");
        if (batch.requested_by && batch.requested_by !== req.user.user_id) {
            await notifyBySchoolMail(batch.requested_by, {
                subject: "Batch registration rejected.",
                body: `The Super Admin rejected your batch registration of ${plural(batch.student_count, "student")}. No account was created.${note ? `\n\nNote: ${note}` : ""}\n\nYou can fix it and send it again from User Management.`,
            });
        }
        res.json({ success: true, message: "Batch rejected. No account was created." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Batch registration reject error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}
