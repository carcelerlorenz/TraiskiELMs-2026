import jwt from "jsonwebtoken";
import pool from "../config/database.js";
import { requestToken } from "../utils/session.js";
import { recordLockedLogin } from "../utils/loginEvents.js";

// Request limits. The general limits below are kept in memory for speed (a
// restart resets them; they only protect the server from floods). Login
// limits, which stop password guessing, are kept in the database instead, so
// restarting the server does not reset them.
// A signed-in user is counted by account, since many students can share one
// school IP address; everyone else is counted by IP address.

const buckets = new Map();
const maxBuckets = 200_000;

// Drop finished windows so memory stays bounded.
setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
}, 60_000).unref();

function hit(key, windowMs) {
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
        // A flood of new keys (e.g. many spoofed clients) must not grow memory without end.
        if (buckets.size >= maxBuckets) buckets.clear();
        bucket = { count: 0, resetAt: now + windowMs };
        buckets.set(key, bucket);
    }
    bucket.count += 1;
    return bucket;
}

export function clientKey(req) {
    if (req.clientKey) return req.clientKey;
    const { token } = requestToken(req);
    let key = `ip:${req.ip}`;
    if (token) {
        try {
            key = `user:${jwt.verify(token, process.env.JWT_SECRET).user_id}`;
        } catch {
            // Invalid token: count by IP.
        }
    }
    req.clientKey = key;
    return key;
}

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

// Each rule: at most `max` requests per `windowMs` for one caller.
export function rateLimit(rules, { key = clientKey, message } = {}) {
    return (req, res, next) => {
        const who = key(req);
        for (const rule of rules) {
            const bucket = hit(`${rule.name}:${who}`, rule.windowMs);
            if (bucket.count > rule.max) {
                res.set("Retry-After", String(Math.max(1, Math.ceil((bucket.resetAt - Date.now()) / 1000))));
                return res.status(429).json({
                    success: false,
                    code: "RATE_LIMITED",
                    message: message ?? rule.message ?? "Too many requests. Please wait a moment and try again.",
                });
            }
        }
        next();
    };
}

const isWrite = (req) => req.method !== "GET" && req.method !== "HEAD" && req.method !== "OPTIONS";

// Login has its own limit (below). Signed-out visitors are counted by IP, and
// a whole school may log in at 7:30 through one IP, so login must not use
// the general limits.
const isLogin = (req) => req.originalUrl.split("?")[0] === "/api/auth/login";

// Every API request. Normal use is under 20 requests a minute (a page load is
// about 5); RATE_LIMIT_PER_MINUTE in .env changes the per-user ceiling.
const apiRules = rateLimit([
    { name: "api-minute", windowMs: minute, max: Number(process.env.RATE_LIMIT_PER_MINUTE) || 300 },
    { name: "api-day", windowMs: day, max: 50_000 },
]);
// Profile pictures are small, cached by the browser, and a class list shows
// dozens at once, so they do not count toward the limit either.
const isAvatar = (req) => req.method === "GET" && /^\/api\/users\/\d+\/avatar$/.test(req.originalUrl.split("?")[0]);
export const apiLimit = (req, res, next) => (isLogin(req) || isAvatar(req) ? next() : apiRules(req, res, next));

// Anything that changes data.
const writeRules = rateLimit([
    // A teacher typing scores into the gradebook sends one request per cell.
    { name: "write-minute", windowMs: minute, max: 120 },
    { name: "write-day", windowMs: day, max: 3000, message: "Daily limit reached." },
]);
export const writeLimit = (req, res, next) => (isWrite(req) && !isLogin(req) ? writeRules(req, res, next) : next());

// Login: only FAILED attempts count, so any number of students can log in
// correctly from one school network, while guessing passwords is stopped:
// 5 wrong passwords lock the account for 5 minutes (the group's choice: 3
// was too strict for students), and 300 wrong tries from one IP address lock
// that network. What was typed is counted even when it matches no account, so
// a lock does not reveal which names have accounts. Once found, the account
// itself is counted too, so switching between username and email gives no
// extra tries.
// "Can't access your account?" or an admin password reset unlocks it.
export const loginMaxTries = 5;
export const loginLockMinutes = 5;
// The longest lock (the Super Admin's), for the wait shown while locked.
const longestLockMinutes = 15;
const waitText = (resetAt) => {
    // Capped: the database clock can run a few seconds ahead of this server's.
    const minutes = Math.min(longestLockMinutes, Math.max(1, Math.ceil((new Date(resetAt).getTime() - Date.now()) / minute)));
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
};
const lockedMessage = (wait) => `Too many attempts. Try again in ${wait}.`;
const accountKey = (name) => `login-account:account:${String(name ?? "").trim().toLowerCase().slice(0, 200)}`.slice(0, 255);
const userKey = (userId) => `login-user:${userId}`;
const loginRules = [
    {
        name: "login-account",
        max: loginMaxTries,
        // Same account name the login reads (identifier, username or email).
        key: (req) => accountKey(req.body?.identifier || req.body?.username || req.body?.email || ""),
        message: lockedMessage,
    },
    {
        name: "login-ip",
        max: 300,
        key: (req) => `login-ip:ip:${req.ip}`.slice(0, 255),
        message: lockedMessage,
    },
];

async function lockedRow(keys, max) {
    const [rows] = await pool.query(
        "SELECT bucket, failures, reset_at FROM login_failures WHERE bucket IN (?) AND reset_at > NOW()",
        [keys]
    );
    return { rows, locked: rows.find((row) => row.failures >= max) };
}

function sendLocked(res, row, message) {
    res.set("Retry-After", String(Math.max(1, Math.ceil((new Date(row.reset_at).getTime() - Date.now()) / 1000))));
    return res.status(429).json({ success: false, code: "RATE_LIMITED", message: message(waitText(row.reset_at)) });
}

// Wrong passwords per bucket, in the database (table login_failures).
export async function loginLimit(req, res, next) {
    const keys = loginRules.map((rule) => rule.key(req));
    try {
        const { rows } = await lockedRow(keys, 0);
        for (const [index, rule] of loginRules.entries()) {
            const row = rows.find((item) => item.bucket === keys[index]);
            if (row && row.failures >= rule.max) {
                await recordLockedLogin(req, req.body?.identifier || req.body?.username || req.body?.email);
                return sendLocked(res, row, rule.message);
            }
        }
    } catch (error) {
        // Never lock everyone out because the check failed; log it.
        console.error("Login limit check error:", error.message);
    }
    // Once the account is found: locked by its own count (any name typed)?
    // Sends the answer and returns true when it is.
    req.loginLocked = async (userId) => {
        try {
            const { locked } = await lockedRow([userKey(userId)], loginMaxTries);
            if (locked) {
                sendLocked(res, locked, lockedMessage);
                return true;
            }
        } catch (error) {
            console.error("Login limit check error:", error.message);
        }
        return false;
    };
    // The login handler calls this before answering "wrong password", so the
    // count is saved before the next attempt can arrive. Returns how many
    // tries are left on this account before it locks.
    // userId null = no such account: the typed name and the network count.
    req.recordLoginFailure = async (userId) => {
        const buckets = userId ? [...keys, userKey(userId)] : keys;
        try {
            await pool.query(
                `INSERT INTO login_failures (bucket, failures, reset_at) VALUES ?
                 ON DUPLICATE KEY UPDATE
                    failures = IF(reset_at <= NOW(), 1, failures + 1),
                    reset_at = IF(reset_at <= NOW(), NOW() + INTERVAL ${loginLockMinutes} MINUTE, reset_at)`,
                [buckets.map((key) => [key, 1, new Date(Date.now() + loginLockMinutes * minute)])]
            );
            const accountBuckets = buckets.filter((key) => !key.startsWith("login-ip:"));
            const [[row]] = await pool.query(
                "SELECT MAX(failures) AS failures FROM login_failures WHERE bucket IN (?) AND reset_at > NOW()",
                [accountBuckets]
            );
            return Math.max(0, loginMaxTries - Number(row?.failures ?? 0));
        } catch (error) {
            console.error("Login limit save error:", error.message);
            return null;
        }
    };
    // A longer lock for this account (the Super Admin: 15 minutes).
    req.extendLoginLock = async (userId, minutes) => {
        const buckets = [...keys.filter((key) => !key.startsWith("login-ip:")), userKey(userId)];
        try {
            await pool.query(`UPDATE login_failures SET reset_at = NOW() + INTERVAL ${Number(minutes)} MINUTE WHERE bucket IN (?)`, [buckets]);
        } catch (error) {
            console.error("Login lock save error:", error.message);
        }
    };
    next();
}

// The same lock outside the login (System Settings unlock): a wrong try
// counts like a wrong password. user is { user_id, username, email }.
const accountBuckets = (user) => [accountKey(user.username), accountKey(user.email), userKey(user.user_id)];
export async function accountLock(user) {
    const { locked } = await lockedRow(accountBuckets(user), loginMaxTries);
    return locked ? lockedMessage(waitText(locked.reset_at)) : "";
}
// Returns how many tries are left; at 0 the account is locked for `minutes`.
export async function recordAccountFailure(user, minutes = loginLockMinutes) {
    const buckets = accountBuckets(user);
    await pool.query(
        `INSERT INTO login_failures (bucket, failures, reset_at) VALUES ?
         ON DUPLICATE KEY UPDATE
            failures = IF(reset_at <= NOW(), 1, failures + 1),
            reset_at = IF(reset_at <= NOW(), NOW() + INTERVAL ${loginLockMinutes} MINUTE, reset_at)`,
        [buckets.map((key) => [key, 1, new Date(Date.now() + loginLockMinutes * minute)])]
    );
    const [[row]] = await pool.query("SELECT MAX(failures) AS failures FROM login_failures WHERE bucket IN (?) AND reset_at > NOW()", [buckets]);
    const left = Math.max(0, loginMaxTries - Number(row?.failures ?? 0));
    if (left === 0) await pool.query(`UPDATE login_failures SET reset_at = NOW() + INTERVAL ${Number(minutes)} MINUTE WHERE bucket IN (?)`, [buckets]);
    return left;
}

// Unlocks an account at once (new password via "Can't access your account?"
// or an admin reset): user is { user_id, username, email }.
export async function clearLoginLock(user) {
    await pool.query("DELETE FROM login_failures WHERE bucket IN (?)", [
        [accountKey(user.username), accountKey(user.email), userKey(user.user_id)]
    ]);
}

// Old login limit rows are removed once a day.
setInterval(() => {
    pool.query("DELETE FROM login_failures WHERE reset_at < NOW() - INTERVAL 1 DAY").catch(() => {});
}, 24 * 60 * 60 * 1000).unref();

// Heavier or spammable actions.
export const uploadLimit = rateLimit([
    { name: "upload-hour", windowMs: hour, max: 30 },
    { name: "upload-day", windowMs: day, max: 100, message: "Daily upload limit reached." },
]);
export const messageLimit = rateLimit([
    { name: "message-minute", windowMs: minute, max: 30, message: "Too many messages. Try again later." },
    { name: "message-day", windowMs: day, max: 1000, message: "Daily message limit reached." },
]);
export const newConversationLimit = rateLimit([
    { name: "conversation-hour", windowMs: hour, max: 30, message: "Too many new conversations. Try again later." },
]);
export const peerPostLimit = rateLimit([
    { name: "peer-10min", windowMs: 10 * minute, max: 20, message: "Too many posts. Try again later." },
    { name: "peer-day", windowMs: day, max: 200, message: "Daily posting limit reached." },
]);
// "Can't access your account?": per network (a school may share one); each
// account also has its own code limits in recovery.controller.js.
export const recoveryLimit = rateLimit([
    { name: "recover-hour", windowMs: hour, max: 60, message: "Too many attempts. Try again later." },
]);
export const supportLimit = rateLimit([
    { name: "support-day", windowMs: day, max: 10, message: "Daily help request limit reached." },
]);
export const announcementLimit = rateLimit([
    { name: "announcement-hour", windowMs: hour, max: 30, message: "Too many announcements. Try again later." },
]);
