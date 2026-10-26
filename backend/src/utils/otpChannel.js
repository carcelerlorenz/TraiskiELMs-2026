import "dotenv/config";
import pool from "../config/database.js";

// OTP_CHANNEL: how people prove it is them with a code, at login and in
// "Can't access your account?".
//   authenticator (default)  the authenticator app (or a backup code) only;
//                            accounts without one link it after the password
//   sms                      text messages, and the authenticator app if linked
//   demo                     like sms, but nothing is texted: the code is shown
//                            on screen and printed here (never in production)
//   off                      no code at login (recovery still needs one)
// .env sets the default; the Super Admin can choose another in System
// Settings (table app_settings), which wins until set back to ".env".
export const otpChannels = ["authenticator", "sms", "demo", "off"];

function envChannel() {
    const legacyOff = String(process.env.SIGN_IN_CODES ?? "").trim().toLowerCase() === "off";
    const requested = String(process.env.OTP_CHANNEL ?? (legacyOff ? "off" : "authenticator")).trim().toLowerCase();
    if (!otpChannels.includes(requested)) {
        console.warn(`OTP_CHANNEL=${requested} is not known; using authenticator.`);
        return "authenticator";
    }
    return requested;
}
export const envOtpChannel = envChannel();
if (envOtpChannel === "demo") console.warn("OTP_CHANNEL=demo: codes are shown on screen. Never use this in production.");

// The channel in use now: the Super Admin's choice, or .env.
export async function getOtpChannel() {
    try {
        const [[row]] = await pool.query("SELECT setting_value FROM app_settings WHERE setting_key = 'otp_channel'");
        if (row && otpChannels.includes(row.setting_value)) return row.setting_value;
    } catch {
        // No settings table yet (migration 043): .env decides.
    }
    return envOtpChannel;
}

// value: one of otpChannels, or null to go back to .env.
export async function setOtpChannel(value, userId) {
    if (value === null) {
        await pool.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
        return;
    }
    await pool.query(
        `INSERT INTO app_settings (setting_key, setting_value, updated_by) VALUES ('otp_channel', ?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
        [value, userId]
    );
}

// Whether codes may go by text message on this channel.
export const smsAllowed = (channel) => channel === "sms" || channel === "demo";
