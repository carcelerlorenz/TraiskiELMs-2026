import bcrypt from "bcrypt";
import pool from "../config/database.js";
import { accountLock, loginLockMinutes, loginMaxTries, recordAccountFailure } from "../middleware/rateLimit.js";
import { issueSettingsUnlock, lockSettings, settingsUnlocked, settingsUnlockMinutes } from "../utils/settingsLock.js";
import { matchingStep } from "../utils/totp.js";
import { adminRequiresCode, superAdminRequiresCode } from "../utils/adminLogin.js";
import { smsDemoMode, smsProviderNames } from "../utils/sms.js";
import { envOtpChannel, getOtpChannel, otpChannels, setOtpChannel } from "../utils/otpChannel.js";
import { logActivity } from "../utils/activityLog.js";

// SYSTEM SETTINGS (System Owner only): SMS and billing straight from
// Semaphore, and the sign-in security settings this server runs with.
// The API key itself is never sent to the page.
async function semaphoreStatus() {
    const key = process.env.SEMAPHORE_API_KEY;
    if (!key) return { connected: false };
    const get = (path) =>
        fetch(`https://api.semaphore.co/api/v4/${path}?apikey=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(10_000) })
            .then((response) => (response.ok ? response.json() : null))
            .catch(() => null);
    const [account, senderNames] = await Promise.all([get("account"), get("account/sendernames")]);
    if (!account) return { connected: false, error: "Semaphore did not answer. Check the API key and the internet connection." };
    return {
        connected: true,
        accountName: account.account_name,
        accountStatus: account.status,
        credits: Number(account.credit_balance ?? 0),
        senderNames: Array.isArray(senderNames) ? senderNames.map((row) => ({ name: row.name, status: row.status })) : [],
    };
}

async function philSmsStatus() {
    const token = process.env.PHILSMS_API_TOKEN;
    if (!token) return { connected: false };
    const answer = await fetch("https://dashboard.philsms.com/api/v3/balance", {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        signal: AbortSignal.timeout(10_000),
    })
        .then((response) => response.json())
        .catch(() => null);
    if (answer?.status !== "success") return { connected: false, error: answer?.message ?? "PhilSMS did not answer. Check the API token." };
    return {
        connected: true,
        senderId: process.env.PHILSMS_SENDER_ID || "PhilSMS",
        balance: answer.data?.remaining_balance ?? null,
        expiresOn: answer.data?.expired_on ?? null,
    };
}

export async function getSystemSettings(req, res) {
    try {
        const trustDays = Math.max(0, Math.min(90, Number.parseInt(process.env.SIGN_IN_TRUST_DAYS ?? "0", 10) || 0));
        res.json({
            success: true,
            data: {
                sms: {
                    live: !smsDemoMode,
                    senderName: process.env.SEMAPHORE_SENDER_NAME || "",
                    creditsPerText: 1,
                    pesosPerCredit: 0.56,
                    provider: await semaphoreStatus(),
                    order: smsProviderNames,
                    philsms: await philSmsStatus(),
                },
                security: {
                    otpChannel: await getOtpChannel(),
                    otpChannelFromEnv: envOtpChannel,
                    superAdminRequiresCode,
                    adminRequiresCode,
                    triesBeforeLock: loginMaxTries,
                    lockMinutes: loginLockMinutes,
                    rememberDeviceDays: trustDays,
                    passwordRule: "8+ characters (12+ for admins and the Super Admin) with a capital letter, a small letter, a number and a special character, and no easy word (password, 12345, the school's name)",
                },
            },
        });
    } catch (error) {
        console.error("System settings error:", error);
        res.status(500).json({ success: false, message: "Failed to load system settings." });
    }
}

// PUT /admin/system/otp-channel  body: { channel: "authenticator" | "sms" | "demo" | "off" | null }
// null goes back to OTP_CHANNEL in .env. Applies to the next login.
export async function updateOtpChannel(req, res) {
    try {
        const channel = req.body.channel ?? null;
        if (channel !== null && !otpChannels.includes(channel)) return res.status(400).json({ success: false, message: "Invalid login code setting." });
        await setOtpChannel(channel, req.user.user_id);
        const now = await getOtpChannel();
        await logActivity(req, "Login code setting changed", channel === null ? `${now} (.env)` : now, "Security");
        res.json({ success: true, message: "Login code setting saved.", data: { otpChannel: now } });
    } catch (error) {
        console.error("OTP channel error:", error);
        res.status(500).json({ success: false, message: "Failed to save the setting." });
    }
}

// System Settings lock (utils/settingsLock.js). The Super Admin unlocks it
// with their password and a code from their authenticator app; wrong tries
// count toward the account lock and are in the audit log.

// GET /admin/system/lock -> { unlocked, minutes, authenticatorLinked }
export async function settingsLockStatus(req, res) {
    const [[profile]] = await pool.query("SELECT totp_secret FROM user_profiles WHERE user_id = ?", [req.user.user_id]);
    res.json({ success: true, data: { unlocked: settingsUnlocked(req), minutes: settingsUnlockMinutes, authenticatorLinked: Boolean(profile?.totp_secret) } });
}

// POST /admin/system/unlock  body: { password, code }
export async function unlockSettings(req, res) {
    try {
        const [[user]] = await pool.query(
            `SELECT u.user_id, u.username, u.email, u.first_name, u.last_name, u.password, p.totp_secret, p.totp_last_step
             FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id WHERE u.user_id = ?`,
            [req.user.user_id]
        );
        // This page needs a second check: an authenticator app must be linked first.
        if (!user.totp_secret) {
            return res.status(409).json({ success: false, code: "LINK_REQUIRED", message: "Link an authenticator app first." });
        }
        const locked = await accountLock(user);
        if (locked) return res.status(429).json({ success: false, message: locked });
        const passwordOk = await bcrypt.compare(String(req.body.password ?? ""), user.password).catch(() => false);
        const step = matchingStep(user.totp_secret, req.body.code);
        // A code works once (the same 30-second code cannot be replayed).
        const codeOk = step !== null && (user.totp_last_step === null || step > Number(user.totp_last_step));
        if (!passwordOk || !codeOk) {
            const left = await recordAccountFailure(user, loginLockMinutes);
            await logActivity(req, "System Settings unlock failed", `${user.first_name} ${user.last_name} (${user.username})`, "Security");
            return res.status(left === 0 ? 429 : 401).json({
                success: false,
                message: left === 0 ? `Too many attempts. Try again in ${loginLockMinutes} minutes.` : "Incorrect password or code.",
            });
        }
        await pool.query("UPDATE user_profiles SET totp_last_step = ? WHERE user_id = ?", [step, user.user_id]);
        const until = issueSettingsUnlock(req, res);
        await logActivity(req, "System Settings unlocked", `${user.first_name} ${user.last_name} (${user.username})`, "Security");
        res.json({ success: true, message: "System Settings unlocked.", data: { unlockedUntil: until, minutes: settingsUnlockMinutes } });
    } catch (error) {
        console.error("Unlock settings error:", error);
        res.status(500).json({ success: false, message: "Failed to unlock System Settings." });
    }
}

// POST /admin/system/unlock/extend: activity on the page keeps it unlocked
// (requireSettingsUnlock already extended it).
export function extendSettingsUnlock(req, res) {
    res.json({ success: true, data: { unlockedUntil: res.locals.settingsUnlockedUntil, minutes: settingsUnlockMinutes } });
}

// POST /admin/system/lock: leaving the page locks it again.
export function lockSystemSettings(req, res) {
    lockSettings(res);
    res.json({ success: true, message: "System Settings locked." });
}
