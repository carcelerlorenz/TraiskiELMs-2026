import "dotenv/config";
import pool from "../config/database.js";

// "Set up later" for the authenticator app (OTP_CHANNEL=authenticator): an
// account may log in with the password only for a while before linking an
// app: AUTH_SETUP_GRACE_DAYS days from the first "Set up later" or
// AUTH_SETUP_GRACE_LOGINS logins, whichever comes first. After that the
// setup is required.
const number = (value, fallback) => {
    const parsed = Number.parseInt(value ?? "", 10);
    return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
};
export const graceDays = number(process.env.AUTH_SETUP_GRACE_DAYS, 7);
export const graceLogins = number(process.env.AUTH_SETUP_GRACE_LOGINS, 5);
const dayMs = 24 * 60 * 60 * 1000;

// { available, days_left, logins_left } for this account now.
export async function setupGrace(userId) {
    const [[profile]] = await pool.query(
        "SELECT authenticator_skip_started_at AS started, authenticator_skips AS skips FROM user_profiles WHERE user_id = ?",
        [userId]
    );
    const started = profile?.started ? new Date(profile.started).getTime() : null;
    const daysLeft = started === null ? graceDays : Math.max(0, graceDays - Math.floor((Date.now() - started) / dayMs));
    const loginsLeft = Math.max(0, graceLogins - Number(profile?.skips ?? 0));
    return { available: daysLeft > 0 && loginsLeft > 0, days_left: daysLeft, logins_left: loginsLeft };
}

// Uses one "Set up later" login. Returns the grace left afterwards, or null
// when none was left (the setup is required).
export async function useSetupGrace(userId) {
    const before = await setupGrace(userId);
    if (!before.available) return null;
    await pool.query(
        `UPDATE user_profiles
         SET authenticator_skip_started_at = COALESCE(authenticator_skip_started_at, NOW()), authenticator_skips = authenticator_skips + 1
         WHERE user_id = ?`,
        [userId]
    );
    return setupGrace(userId);
}
