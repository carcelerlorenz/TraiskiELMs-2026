import bcrypt from "bcrypt";
import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { matchingStep, newSecret, otpauthUrl } from "../utils/totp.js";
import { notifyBySchoolMail, schoolMailNotices } from "../utils/schoolMail.js";
import { backupCodesLeft, newBackupCodes, removeBackupCodes } from "../utils/backupCodes.js";
import { advanceLogin } from "./auth.controller.js";
import { messages } from "../utils/messages.js";
import { setupGrace, useSetupGrace } from "../utils/authenticatorGrace.js";
import { getOtpChannel } from "../utils/otpChannel.js";
import { otpMethodsFor } from "../utils/otpMethods.js";

// Linking an authenticator app (Google Authenticator, Microsoft Authenticator
// or Authy): at login (OTP_CHANNEL=authenticator), in "Can't access your
// account?", and from the profile. Setup: get a key (as a QR code), prove the
// app works by typing its current code, then get 8 one-time backup codes.
// Linking again replaces the old app and its backup codes.

const fail = (res, status, message) => res.status(status).json({ success: false, message });

// GET /auth/authenticator
export async function getAuthenticator(req, res) {
    try {
        const [[profile]] = await pool.query("SELECT totp_enabled_at FROM user_profiles WHERE user_id = ?", [req.user.user_id]);
        const enabled = Boolean(profile?.totp_enabled_at);
        res.json({
            success: true,
            data: { enabled, enabled_at: profile?.totp_enabled_at ?? null, backup_codes_left: enabled ? await backupCodesLeft(req.user.user_id) : 0 },
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get authenticator error:", error);
        fail(res, 500, "Failed to load login security.");
    }
}

// The login code method picked in My Profile. Only methods this account can
// use now are offered (utils/otpMethods.js); "Use another method" at login
// still lists the others.
const methodLabels = { app: "Authenticator app", sms: "Text code", email: "Email code" };
async function loginMethodChoices(userId) {
    const channel = await getOtpChannel();
    const { hints, preferred } = await otpMethodsFor(userId, channel);
    const choices = Object.keys(methodLabels)
        .filter((method) => hints[method])
        .map((method) => ({ method, label: methodLabels[method], detail: method === "app" ? null : hints[method] }));
    const saved = choices.some((choice) => choice.method === preferred) ? preferred : null;
    // The method a login starts with now (same order as the code step).
    const current = saved ?? (channel === "authenticator" && hints.app ? "app" : hints.sms ? "sms" : hints.app ? "app" : hints.email ? "email" : null);
    return { choices, preferred: saved, current };
}

// GET /auth/login-method: { choices, preferred }
export async function getLoginMethod(req, res) {
    try {
        res.json({ success: true, data: await loginMethodChoices(req.user.user_id) });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get login method error:", error);
        fail(res, 500, "Failed to load login security.");
    }
}

// POST /auth/login-method  body: { method: "app" | "sms" | "email" }
export async function setLoginMethod(req, res) {
    try {
        const { choices, preferred } = await loginMethodChoices(req.user.user_id);
        const method = String(req.body.method ?? "");
        if (!choices.some((choice) => choice.method === method)) return fail(res, 400, "Not available.");
        if (method !== preferred) {
            await pool.query(
                `INSERT INTO user_profiles (user_id, preferred_otp_method) VALUES (?, ?)
                 ON DUPLICATE KEY UPDATE preferred_otp_method = VALUES(preferred_otp_method)`,
                [req.user.user_id, method]
            );
            await logActivity(req, "Verification method changed", `${req.user.username}: ${methodLabels[method]}`, "Security");
            await notifyBySchoolMail(req.user.user_id, schoolMailNotices.verificationMethodChanged(methodLabels[method]));
        }
        res.json({ success: true, message: "Verification method saved.", data: { choices, preferred: method, current: method } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Set login method error:", error);
        fail(res, 500, messages.connection);
    }
}

// POST /auth/authenticator/setup: the key waiting for its first code.
// A key already waiting is shown again rather than replaced: opening the
// screen again (a refresh, logging in again, a second tab) used to make a new
// key, so the entry already scanned into the app gave "Incorrect code."
export async function startAuthenticatorSetup(req, res) {
    try {
        // Every entry is "TraiSki: username", the Super Admin's too.
        const [[account]] = await pool.query(
            `SELECT u.username, p.totp_pending_secret
             FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id
             WHERE u.user_id = ?`,
            [req.user.user_id]
        );
        const username = account?.username || req.user.username;
        const secret = account?.totp_pending_secret || newSecret();
        await pool.query(
            `INSERT INTO user_profiles (user_id, totp_pending_secret) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE totp_pending_secret = VALUES(totp_pending_secret)`,
            [req.user.user_id, secret]
        );
        res.json({ success: true, data: { secret, account: username, url: otpauthUrl(secret, username) } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Start authenticator setup error:", error);
        fail(res, 500, "Setup failed.");
    }
}

// POST /auth/authenticator/confirm  body: { code }
export async function confirmAuthenticator(req, res) {
    try {
        const [[profile]] = await pool.query("SELECT totp_pending_secret, totp_secret FROM user_profiles WHERE user_id = ?", [req.user.user_id]);
        if (!profile?.totp_pending_secret) return fail(res, 400, "Setup expired.");
        const relinked = Boolean(profile.totp_secret);
        const step = matchingStep(profile.totp_pending_secret, req.body.code);
        if (step === null) return fail(res, 400, "Incorrect code.");
        await pool.query(
            `UPDATE user_profiles
             SET totp_secret = totp_pending_secret, totp_pending_secret = NULL, totp_enabled_at = NOW(), totp_last_step = ?,
                 authenticator_skip_started_at = NULL, authenticator_skips = 0
             WHERE user_id = ?`,
            [step, req.user.user_id]
        );
        const backupCodes = await newBackupCodes(req.user.user_id);
        await logActivity(req, relinked ? "Authenticator app linked again" : "Authenticator app linked", req.user.username, "Security");
        await notifyBySchoolMail(req.user.user_id, schoolMailNotices.authenticatorLinked());
        // Linked during a login: this step is done, so the next one follows,
        // or the portal opens. The backup codes have to reach the person, so
        // they travel in that same answer.
        if (req.user.pending) {
            return await advanceLogin(req, res, {
                method: "authenticator",
                satisfied: ["authenticator"],
                extra: { backup_codes: backupCodes }
            });
        }
        res.json({ success: true, message: "Authenticator app linked.", data: { backup_codes: backupCodes } });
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
        await removeBackupCodes(req.user.user_id);
        await logActivity(req, "Authenticator app removed", req.user.username, "Security");
        await notifyBySchoolMail(req.user.user_id, schoolMailNotices.authenticatorRemoved());
        res.json({ success: true, message: "Authenticator app removed." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Remove authenticator error:", error);
        fail(res, 500, "Failed to remove the app.");
    }
}

// POST /auth/authenticator/backup-codes  body: { password }
// 8 new backup codes; the old ones stop working.
export async function renewBackupCodes(req, res) {
    try {
        const [[user]] = await pool.query(
            "SELECT u.password, p.totp_secret FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id WHERE u.user_id = ?",
            [req.user.user_id]
        );
        if (!user?.totp_secret) return fail(res, 400, "No authenticator app linked.");
        const ok = await bcrypt.compare(String(req.body.password ?? ""), user.password).catch(() => false);
        if (!ok) return fail(res, 401, "Incorrect password.");
        const backupCodes = await newBackupCodes(req.user.user_id);
        await logActivity(req, "New backup codes", req.user.username, "Security");
        res.json({ success: true, message: "New backup codes created.", data: { backup_codes: backupCodes } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Backup codes error:", error);
        fail(res, 500, "Failed to create backup codes.");
    }
}

// POST /auth/authenticator/skip: "Set up later" during login. Opens the
// portal with the password only while the grace lasts (utils/authenticatorGrace.js).
export async function skipAuthenticatorSetup(req, res) {
    try {
        if (!req.user.pending || req.user.step !== "authenticator") return fail(res, 400, "Not available.");
        const left = await useSetupGrace(req.user.user_id);
        if (!left) return res.status(403).json({ success: false, code: "SETUP_REQUIRED", message: "Authenticator setup required.", data: await setupGrace(req.user.user_id) });
        await logActivity(req, "Authenticator setup skipped", req.user.username, "Security");
        await notifyBySchoolMail(req.user.user_id, schoolMailNotices.authenticatorSetupPending(left));
        // "Set up later": this step is met for now (the app stays unlinked),
        // so the next step follows, or the portal opens.
        return await advanceLogin(req, res, {
            method: "password",
            satisfied: ["authenticator"],
            extra: left
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Skip authenticator setup error:", error);
        fail(res, 500, messages.connection);
    }
}
