import crypto from "crypto";
import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { emailEnabled, EmailError, sendEmail } from "../utils/email.js";
import { personalEmailCodeEmail } from "../utils/emailTemplates.js";
import { messages } from "../utils/messages.js";
import { codeEmailProblem } from "./user.controller.js";

// The person's own inbox (user_profiles.code_email), used for login codes and
// "Can't access your account?". It is saved only after the code sent to it is
// entered. New accounts are asked once after their first login ("Add personal
// email" pop-up); anyone can add, change or remove it in My Profile.

const codeLifetimeMinutes = 10;
const resendWaitSeconds = 60;
const maxCodeAttempts = 5;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const hashCode = (userId, code) => crypto.createHash("sha256").update(`personal-email:${userId}:${code}`).digest("hex");
const fail = (res, status, message) => res.status(status).json({ success: false, message });

// POST /auth/personal-email/send  body: { email }
export async function sendPersonalEmailCode(req, res) {
    try {
        if (!emailEnabled) return fail(res, 503, "Email not configured.");
        const email = String(req.body.email ?? "").trim().toLowerCase();
        if (!email) return fail(res, 400, "Email is required.");
        if (!emailPattern.test(email) || email.length > 100) return fail(res, 400, "Invalid email address.");
        if (email.endsWith("@srtvhs.edu.ph")) return fail(res, 400, "Use a personal email, not the school email.");
        if (await codeEmailProblem(email, req.user.user_id)) return fail(res, 400, "Email already exists.");

        const [[profile]] = await pool.query(
            `SELECT code_email, TIMESTAMPDIFF(SECOND, code_email_code_expires_at - INTERVAL ${codeLifetimeMinutes} MINUTE, NOW()) AS seconds_since_send
             FROM user_profiles WHERE user_id = ?`,
            [req.user.user_id]
        );
        if (profile?.code_email === email) return fail(res, 400, "Email already saved.");
        const since = profile?.seconds_since_send;
        if (since !== null && since !== undefined && Number(since) < resendWaitSeconds) {
            return fail(res, 429, `Try again in ${resendWaitSeconds - Number(since)} seconds.`);
        }

        const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
        await pool.query(
            `INSERT INTO user_profiles (user_id, code_email_pending, code_email_code_hash, code_email_code_expires_at, code_email_attempts)
             VALUES (?, ?, ?, NOW() + INTERVAL ${codeLifetimeMinutes} MINUTE, 0)
             ON DUPLICATE KEY UPDATE code_email_pending = VALUES(code_email_pending), code_email_code_hash = VALUES(code_email_code_hash),
                code_email_code_expires_at = VALUES(code_email_code_expires_at), code_email_attempts = 0`,
            [req.user.user_id, email, hashCode(req.user.user_id, code)]
        );
        const message = personalEmailCodeEmail(code, codeLifetimeMinutes);
        await sendEmail(email, message.subject, message.text, { html: message.html, attachments: message.attachments });
        res.json({ success: true, message: "Code sent.", data: { email, expires_minutes: codeLifetimeMinutes, resend_after: resendWaitSeconds } });
    } catch (error) {
        if (error instanceof EmailError) {
            console.error(error.message);
            return fail(res, 502, "Unable to send email.");
        }
        if (dbErrorResponse(res, error)) return;
        console.error("Personal email code error:", error);
        fail(res, 500, messages.connection);
    }
}

// POST /auth/personal-email/verify  body: { code }
export async function verifyPersonalEmail(req, res) {
    try {
        const [[profile]] = await pool.query(
            `SELECT code_email_pending, code_email_code_hash, code_email_attempts, code_email_code_expires_at < NOW() AS expired
             FROM user_profiles WHERE user_id = ?`,
            [req.user.user_id]
        );
        if (!profile?.code_email_pending || !profile.code_email_code_hash) return fail(res, 400, "Request a new code.");
        if (profile.code_email_attempts >= maxCodeAttempts) return fail(res, 429, "Too many attempts. Request a new code.");
        if (profile.expired) return fail(res, 400, "Code expired.");
        const code = String(req.body.code ?? "").replace(/\s/g, "");
        const given = Buffer.from(hashCode(req.user.user_id, code));
        const expected = Buffer.from(profile.code_email_code_hash);
        if (!/^\d{6}$/.test(code) || given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
            await pool.query("UPDATE user_profiles SET code_email_attempts = code_email_attempts + 1 WHERE user_id = ?", [req.user.user_id]);
            const left = maxCodeAttempts - profile.code_email_attempts - 1;
            return fail(res, 401, left > 0 ? `Incorrect code. ${left} ${left === 1 ? "attempt" : "attempts"} remaining.` : "Too many attempts. Request a new code.");
        }
        // Another account may have saved it meanwhile.
        if (await codeEmailProblem(profile.code_email_pending, req.user.user_id)) return fail(res, 400, "Email already exists.");
        await pool.query(
            `UPDATE user_profiles SET code_email = code_email_pending, code_email_prompted = 1, code_email_pending = NULL,
                code_email_code_hash = NULL, code_email_code_expires_at = NULL, code_email_attempts = 0
             WHERE user_id = ?`,
            [req.user.user_id]
        );
        await logActivity(req, "Personal email added", req.user.username, "Security");
        res.json({ success: true, message: "Personal email saved.", data: { email: profile.code_email_pending } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Verify personal email error:", error);
        fail(res, 500, messages.connection);
    }
}

// POST /auth/personal-email/skip: the first-login pop-up is not shown again.
export async function skipPersonalEmail(req, res) {
    try {
        await pool.query("UPDATE user_profiles SET code_email_prompted = 1 WHERE user_id = ?", [req.user.user_id]);
        res.json({ success: true });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Skip personal email error:", error);
        fail(res, 500, messages.connection);
    }
}

// DELETE /auth/personal-email
export async function removePersonalEmail(req, res) {
    try {
        await pool.query(
            "UPDATE user_profiles SET code_email = NULL, code_email_pending = NULL, code_email_code_hash = NULL, code_email_code_expires_at = NULL WHERE user_id = ?",
            [req.user.user_id]
        );
        await logActivity(req, "Personal email removed", req.user.username, "Security");
        res.json({ success: true, message: "Personal email removed." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Remove personal email error:", error);
        fail(res, 500, messages.connection);
    }
}
