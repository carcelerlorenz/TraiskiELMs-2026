import "dotenv/config";
import pool from "../config/database.js";
import { describeDevice, requestIp } from "./device.js";

// Login Activity (Reports & Logs, Super Admin only): every login try, success
// or failure (table login_events), and every login session (user_sessions).
// Recording must never break a login, so failures are only reported.

// LOGIN_ACTIVITY_DAYS in .env: how long login records are kept (at least 90).
export const loginActivityDays = Math.max(90, Number.parseInt(process.env.LOGIN_ACTIVITY_DAYS ?? "90", 10) || 90);
let lastPurge = 0;
async function purgeOldRecords() {
    if (Date.now() - lastPurge < 60 * 60 * 1000) return;
    lastPurge = Date.now();
    await pool.query(`DELETE FROM login_events WHERE created_at < NOW() - INTERVAL ${loginActivityDays} DAY`);
    await pool.query(`DELETE FROM user_sessions WHERE expires_at < NOW() - INTERVAL ${loginActivityDays} DAY`);
}

// student, teacher, admin or superadmin.
export const loginRole = (role, isOwner) => (isOwner ? "superadmin" : role);
async function roleOf(userId) {
    const [[row]] = await pool.query(
        "SELECT u.role, p.is_owner FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id WHERE u.user_id = ?",
        [userId]
    );
    return row ? loginRole(row.role, row.is_owner) : null;
}

// Audit log entries about logins and sessions. Like Login Activity, only the
// Super Admin sees them (admin.controller.js getActivityLogs).
export const loginLogActions = [
    "Logged in", "Admin logged in", "Super Admin logged in",
    "Logged in with a text code", "Logged in with an email code",
    "Admin login failed", "Super Admin login failed",
    "Account locked after 5 wrong passwords", "Backup code used", "Authenticator setup skipped",
    "Session ended by administrator", "Login activity exported",
];

// One login try. userId null + typedUsername: no account has that name (the
// name is shown only in Login Activity). role: looked up when not given.
// result: success | failed; reason (failed): wrong_password, wrong_code,
// locked, inactive; method: password, authenticator, sms, email, backup.
export async function recordLogin(req, { userId = null, typedUsername = null, role, result, reason = null, method = null }) {
    try {
        const accountRole = userId ? role ?? await roleOf(userId) : null;
        await pool.query(
            `INSERT INTO login_events (user_id, typed_username, role, result, reason, method, ip_address, device)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [userId, userId ? null : String(typedUsername ?? "").slice(0, 100), accountRole, result, reason, method,
                requestIp(req), describeDevice(req.headers?.["user-agent"])]
        );
        await purgeOldRecords();
    } catch (error) {
        console.error("Login activity error:", error.message);
    }
}

// A login refused because the account (or the typed name) is locked.
export async function recordLockedLogin(req, typedName) {
    try {
        const name = String(typedName ?? "").trim().toLowerCase();
        const [[user]] = await pool.query("SELECT user_id FROM users WHERE LOWER(username) = ? OR LOWER(email) = ? LIMIT 1", [name, name]);
        await recordLogin(req, { userId: user?.user_id ?? null, typedUsername: name, result: "failed", reason: "locked", method: "password" });
    } catch (error) {
        console.error("Login activity error:", error.message);
    }
}

// A new session (token id jti) on this device, valid until expiresAt.
// endOthers: SINGLE_SESSION ends the account's other sessions.
export async function openSession(req, { jti, userId, expiresAt, endOthers }) {
    try {
        if (endOthers) {
            await pool.query(
                "UPDATE user_sessions SET ended_at = NOW(), ended_reason = 'other_device' WHERE user_id = ? AND ended_at IS NULL",
                [userId]
            );
        }
        await pool.query(
            "INSERT INTO user_sessions (jti, user_id, ip_address, device, expires_at) VALUES (?, ?, ?, ?, ?)",
            [jti, userId, requestIp(req), describeDevice(req.headers?.["user-agent"]), expiresAt]
        );
    } catch (error) {
        console.error("Session record error:", error.message);
    }
}

// reason: logout, other_device, administrator, password.
export async function endSessionRecord(jti, reason) {
    try {
        await pool.query("UPDATE user_sessions SET ended_at = NOW(), ended_reason = ? WHERE jti = ? AND ended_at IS NULL", [reason, jti]);
    } catch (error) {
        console.error("Session record error:", error.message);
    }
}
