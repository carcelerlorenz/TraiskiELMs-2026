import "dotenv/config";
import pool from "../config/database.js";

// The Privacy Notice and Terms of Use version people agree to at their first
// login (frontend LegalInformationPage.jsx). Change it when the notice changes
// in a way people must agree to again: everyone is asked once more.
export const privacyVersion = "2026-10-27";

// How long records are kept (.env, in days unless noted). The cleanup job
// below deletes anything older.
const days = (name, fallback, minimum = 1) => Math.max(minimum, Number.parseInt(process.env[name] ?? String(fallback), 10) || fallback);
export const retention = {
    // Login Activity: at least 90 days.
    loginActivityDays: days("LOGIN_ACTIVITY_DAYS", 90, 90),
    auditLogDays: days("AUDIT_LOG_DAYS", 365),
    schoolMailDays: days("SCHOOL_MAIL_DAYS", 365),
    // Messages: the school year they were sent in, plus this many years.
    messageExtraSchoolYears: days("MESSAGE_EXTRA_SCHOOL_YEARS", 1, 0),
    // The month a school year starts (6 = June).
    schoolYearStartMonth: Math.min(12, days("SCHOOL_YEAR_START_MONTH", 6)),
};

// The first day of the school year that `date` falls in.
export function schoolYearStart(date = new Date()) {
    const month = retention.schoolYearStartMonth;
    const year = date.getMonth() + 1 >= month ? date.getFullYear() : date.getFullYear() - 1;
    return new Date(year, month - 1, 1);
}

// Messages from a school year are kept until that school year ends plus
// messageExtraSchoolYears; anything sent before this date is past it.
export function messagesKeptSince(date = new Date()) {
    const start = schoolYearStart(date);
    return new Date(start.getFullYear() - retention.messageExtraSchoolYears, start.getMonth(), 1);
}

// Deletes records past their retention. Returns how many of each were removed.
export async function removeExpiredRecords() {
    const removed = {};
    const run = async (name, sql, params = []) => {
        const [result] = await pool.query(sql, params);
        removed[name] = result.affectedRows;
    };
    await run("loginEvents", `DELETE FROM login_events WHERE created_at < NOW() - INTERVAL ${retention.loginActivityDays} DAY`);
    await run("sessions", `DELETE FROM user_sessions WHERE expires_at < NOW() - INTERVAL ${retention.loginActivityDays} DAY`);
    await run("auditLogs", `DELETE FROM activity_logs WHERE created_at < NOW() - INTERVAL ${retention.auditLogDays} DAY`);
    await run("schoolMail", `DELETE FROM school_mail WHERE created_at < NOW() - INTERVAL ${retention.schoolMailDays} DAY`);
    await run("messages", "DELETE FROM chat_messages WHERE created_at < ?", [messagesKeptSince()]);
    return removed;
}

// Runs the cleanup when the server starts and then every 6 hours.
const everyMs = 6 * 60 * 60 * 1000;
export function startRetentionJob() {
    const runOnce = () => removeExpiredRecords()
        .then((removed) => {
            const total = Object.values(removed).reduce((sum, count) => sum + count, 0);
            if (total) console.log("Retention cleanup removed:", removed);
        })
        .catch((error) => console.error("Retention cleanup error:", error.message));
    runOnce();
    return setInterval(runOnce, everyMs).unref();
}
