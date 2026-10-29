import crypto from "crypto";
import bcrypt from "bcrypt";

// Permanent delete of an archived account (Super Admin only, Records >
// Archived Accounts). An account with school records is anonymized instead
// of removed, so class records and averages stay correct: the name becomes
// "Deleted user", the username and school email become deleted-<id> (the
// real ones can be used again) and every piece of personal data is cleared.
// An account without records is removed completely (its profile, sessions,
// codes, School Mail and the rest go with it, see the foreign keys).

// School records that keep an account: [label, SQL counting them for user ?].
const recordChecks = [
    ["grades and submissions", "SELECT COUNT(*) AS n FROM submissions WHERE student_id = ?"],
    ["lesson and quiz progress", "SELECT (SELECT COUNT(*) FROM lesson_progress WHERE student_id = ?) + (SELECT COUNT(*) FROM module_completions WHERE student_id = ?) AS n", 2],
    ["Peer Learning posts and comments", "SELECT (SELECT COUNT(*) FROM discussions WHERE created_by = ?) + (SELECT COUNT(*) FROM discussion_replies WHERE user_id = ?) AS n", 2],
    ["messages", "SELECT (SELECT COUNT(*) FROM chat_messages WHERE sender_id = ?) + (SELECT COUNT(*) FROM messages WHERE sender_id = ? OR receiver_id = ?) AS n", 3],
    ["classes taught", "SELECT (SELECT COUNT(*) FROM classes WHERE teacher_id = ?) + (SELECT COUNT(*) FROM class_co_teachers WHERE teacher_id = ?) + (SELECT COUNT(*) FROM schedules WHERE teacher_id = ?) AS n", 3],
    ["modules, assignments and announcements", `SELECT (SELECT COUNT(*) FROM modules WHERE created_by = ?) + (SELECT COUNT(*) FROM assignments WHERE created_by = ?)
        + (SELECT COUNT(*) FROM announcements WHERE created_by = ?) + (SELECT COUNT(*) FROM materials WHERE uploaded_by = ?)
        + (SELECT COUNT(*) FROM module_materials WHERE uploaded_by = ?) + (SELECT COUNT(*) FROM quizzes WHERE created_by = ?) AS n`, 6],
    ["grades given", "SELECT COUNT(*) AS n FROM submissions WHERE checked_by = ?"],
];

// The kinds of school records this account has (empty: nothing to keep).
export async function schoolRecordsOf(db, userId) {
    const found = [];
    for (const [label, sql, times = 1] of recordChecks) {
        const [[row]] = await db.query(sql, Array(times).fill(userId));
        if (Number(row.n) > 0) found.push(label);
    }
    return found;
}

// Personal data kept elsewhere: removed in both cases.
const personalTables = [
    "authenticator_backup_codes", "trusted_devices", "user_sessions", "sign_in_challenges", "password_reset_challenges",
    "school_mail", "notifications", "calendar_notes", "login_events", "support_concerns",
];
const personalColumn = { support_concerns: "requester_id" };

// Old Audit Log entries about the person show "Deleted user" and
// deleted-<id> instead of their name, username and email.
async function scrubAuditLog(db, user, placeholder) {
    const name = `${user.first_name} ${user.last_name}`;
    for (const [from, to] of [[name, "Deleted user"], [`(${user.username})`, `(${placeholder})`], [user.email, placeholder]]) {
        if (!from) continue;
        await db.query("UPDATE activity_logs SET target = REPLACE(target, ?, ?) WHERE target LIKE CONCAT('%', ?, '%')", [from, to, from]);
    }
}

// Returns "deleted" or "anonymized". `db` is a connection in a transaction.
export async function deleteAccount(db, user) {
    const placeholder = `deleted-${user.user_id}`;
    const records = await schoolRecordsOf(db, user.user_id);
    await scrubAuditLog(db, user, placeholder);
    await db.query("DELETE FROM login_failures WHERE bucket = ? OR bucket IN (?, ?)", [
        `login-user:${user.user_id}`,
        `login-account:account:${String(user.username).toLowerCase()}`,
        `login-account:account:${String(user.email).toLowerCase()}`,
    ]);
    if (!records.length) {
        await db.query("DELETE FROM users WHERE user_id = ?", [user.user_id]);
        return "deleted";
    }
    for (const table of personalTables) {
        await db.query(`DELETE FROM ${table} WHERE ${personalColumn[table] ?? "user_id"} = ?`, [user.user_id]);
    }
    // A password nobody knows: the account can never log in again.
    const unusable = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);
    await db.query(
        `UPDATE users SET first_name = 'Deleted', last_name = 'user', username = ?, email = ?, password = ?, status = 'inactive'
         WHERE user_id = ?`,
        [placeholder, `${placeholder}@deleted.invalid`, unusable, user.user_id]
    );
    await db.query(
        `UPDATE user_profiles SET
            lrn = NULL, employee_id = NULL, contact_number = NULL, address = NULL, guardian_name = NULL, guardian_contact = NULL,
            class_name = NULL, assignment = NULL, office_hours = NULL, bio = NULL,
            avatar = NULL, pending_avatar = NULL, pending_avatar_at = NULL, avatar_review_note = NULL,
            last_login_at = NULL, last_login_ip = NULL, last_login_device = NULL, last_seen_at = NULL,
            totp_secret = NULL, totp_pending_secret = NULL, totp_enabled_at = NULL, totp_last_step = NULL,
            preferred_otp_method = NULL, current_session_jti = NULL, tokens_valid_after = NOW(),
            must_change_password = 0, deleted_at = NOW()
         WHERE user_id = ?`,
        [user.user_id]
    );
    return "anonymized";
}
