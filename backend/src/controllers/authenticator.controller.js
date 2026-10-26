import bcrypt from "bcrypt";
import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { matchingStep, newSecret, otpauthUrl } from "../utils/totp.js";
import { notifyBySchoolMail, schoolMailNotices } from "../utils/schoolMail.js";

// Linking an authenticator app (Google or Microsoft Authenticator) from the
// profile, so "Can't access your account?" can verify with its code instead
// of a text message. Setup: get a key (as a QR code), then prove the app
// works by typing its current code.

const fail = (res, status, message) => res.status(status).json({ success: false, message });

// GET /auth/authenticator
export async function getAuthenticator(req, res) {
    try {
        const [[profile]] = await pool.query("SELECT totp_enabled_at FROM user_profiles WHERE user_id = ?", [req.user.user_id]);
        res.json({ success: true, data: { enabled: Boolean(profile?.totp_enabled_at), enabled_at: profile?.totp_enabled_at ?? null } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get authenticator error:", error);
        fail(res, 500, "Failed to load login security.");
    }
}

// POST /auth/authenticator/setup: a new key, waiting for the first code.
export async function startAuthenticatorSetup(req, res) {
    try {
        const secret = newSecret();
        await pool.query(
            `INSERT INTO user_profiles (user_id, totp_pending_secret) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE totp_pending_secret = VALUES(totp_pending_secret)`,
            [req.user.user_id, secret]
        );
        res.json({ success: true, data: { secret, url: otpauthUrl(secret, req.user.username) } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Start authenticator setup error:", error);
        fail(res, 500, "Setup failed.");
    }
}

// POST /auth/authenticator/confirm  body: { code }
export async function confirmAuthenticator(req, res) {
    try {
        const [[profile]] = await pool.query("SELECT totp_pending_secret FROM user_profiles WHERE user_id = ?", [req.user.user_id]);
        if (!profile?.totp_pending_secret) return fail(res, 400, "Setup expired.");
        const step = matchingStep(profile.totp_pending_secret, req.body.code);
        if (step === null) return fail(res, 400, "Incorrect code.");
        await pool.query(
            `UPDATE user_profiles
             SET totp_secret = totp_pending_secret, totp_pending_secret = NULL, totp_enabled_at = NOW(), totp_last_step = ?
             WHERE user_id = ?`,
            [step, req.user.user_id]
        );
        await logActivity(req, "Authenticator app linked", req.user.username, "Security");
        await notifyBySchoolMail(req.user.user_id, schoolMailNotices.authenticatorLinked());
        res.json({ success: true, message: "Authenticator app linked." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Confirm authenticator error:", error);
        fail(res, 500, "Failed to link the app.");
    }
}

// POST /auth/authenticator/remove  body: { password }
export async function removeAuthenticator(req, res) {
    try {
        const [[user]] = await pool.query("SELECT password FROM users WHERE user_id = ?", [req.user.user_id]);
        const ok = user && await bcrypt.compare(String(req.body.password ?? ""), user.password).catch(() => false);
        if (!ok) return fail(res, 401, "Incorrect password.");
        await pool.query(
            "UPDATE user_profiles SET totp_secret = NULL, totp_pending_secret = NULL, totp_enabled_at = NULL, totp_last_step = NULL WHERE user_id = ?",
            [req.user.user_id]
        );
        await logActivity(req, "Authenticator app removed", req.user.username, "Security");
        await notifyBySchoolMail(req.user.user_id, schoolMailNotices.authenticatorRemoved());
        res.json({ success: true, message: "Authenticator app removed." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Remove authenticator error:", error);
        fail(res, 500, "Failed to remove the app.");
    }
}
