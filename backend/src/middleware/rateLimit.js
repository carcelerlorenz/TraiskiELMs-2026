import jwt from "jsonwebtoken";
import pool from "../config/database.js";
import { requestToken } from "../utils/session.js";

// Request limits. The general limits below are kept in memory for speed (a
// restart resets them; they only protect the server from floods). Sign-in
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

// Sign-in has its own limit (below). Signed-out visitors are counted by IP, and
// a whole school may sign in at 7:30 through one IP, so sign-in must not use
// the general limits.
const isLogin = (req) => req.originalUrl.split("?")[0] === "/api/auth/login";

// Every API request. Normal use is under 20 requests a minute (a page load is
// about 5); RATE_LIMIT_PER_MINUTE in .env changes the per-user ceiling.
const apiRules = rateLimit([
    { name: "api-minute", windowMs: minute, max: Number(process.env.RATE_LIMIT_PER_MINUTE) || 300 },
    { name: "api-day", windowMs: day, max: 50_000 },
]);
export const apiLimit = (req, res, next) => (isLogin(req) ? next() : apiRules(req, res, next));

// Anything that changes data.
const writeRules = rateLimit([
    // A teacher typing scores into the gradebook sends one request per cell.
    { name: "write-minute", windowMs: minute, max: 120 },
    { name: "write-day", windowMs: day, max: 3000, message: "You have reached today's limit for changes. Please try again tomorrow." },
]);
export const writeLimit = (req, res, next) => (isWrite(req) && !isLogin(req) ? writeRules(req, res, next) : next());

// Sign-in: only FAILED attempts count, so any number of students can sign in
// correctly from one school network, while guessing passwords is stopped:
// 10 wrong passwords per account, or 300 per IP address, every 15 minutes.
const loginRules = [
    {
        name: "login-account",
        max: 10,
        // Same account name the login reads (identifier, username or email).
        key: (req) => `account:${String(req.body?.identifier || req.body?.username || req.body?.email || "").trim().toLowerCase().slice(0, 200)}`,
        message: "Too many wrong passwords for this account. Please wait 15 minutes and try again.",
    },
    {
        name: "login-ip",
        max: 300,
        key: (req) => `ip:${req.ip}`,
        message: "Too many wrong passwords from this network. Please wait 15 minutes and try again.",
    },
];

// Wrong passwords per bucket, in the database (table login_failures).
export async function loginLimit(req, res, next) {
    const keys = loginRules.map((rule) => `${rule.name}:${rule.key(req)}`.slice(0, 255));
    try {
        const [rows] = await pool.query(
            "SELECT bucket, failures, reset_at FROM login_failures WHERE bucket IN (?) AND reset_at > NOW()",
            [keys]
        );
        for (const [index, rule] of loginRules.entries()) {
            const row = rows.find((item) => item.bucket === keys[index]);
            if (row && row.failures >= rule.max) {
                res.set("Retry-After", String(Math.max(1, Math.ceil((new Date(row.reset_at).getTime() - Date.now()) / 1000))));
                return res.status(429).json({ success: false, code: "RATE_LIMITED", message: rule.message });
            }
        }
    } catch (error) {
        // Never lock everyone out because the check failed; log it.
        console.error("Sign-in limit check error:", error.message);
    }
    // The login handler calls this before answering "wrong password", so the
    // count is saved before the next attempt can arrive.
    req.recordLoginFailure = () =>
        pool.query(
            `INSERT INTO login_failures (bucket, failures, reset_at) VALUES ?
             ON DUPLICATE KEY UPDATE
                failures = IF(reset_at <= NOW(), 1, failures + 1),
                reset_at = IF(reset_at <= NOW(), NOW() + INTERVAL 15 MINUTE, reset_at)`,
            [keys.map((key) => [key, 1, new Date(Date.now() + 15 * minute)])]
        ).catch((error) => console.error("Sign-in limit save error:", error.message));
    next();
}

// Old sign-in limit rows are removed once a day.
setInterval(() => {
    pool.query("DELETE FROM login_failures WHERE reset_at < NOW() - INTERVAL 1 DAY").catch(() => {});
}, 24 * 60 * 60 * 1000).unref();

// Heavier or spammable actions.
export const uploadLimit = rateLimit([
    { name: "upload-hour", windowMs: hour, max: 30 },
    { name: "upload-day", windowMs: day, max: 100, message: "You have reached today's upload limit. Please try again tomorrow." },
]);
export const messageLimit = rateLimit([
    { name: "message-minute", windowMs: minute, max: 30, message: "You are sending messages too quickly. Please slow down." },
    { name: "message-day", windowMs: day, max: 1000, message: "You have reached today's message limit." },
]);
export const newConversationLimit = rateLimit([
    { name: "conversation-hour", windowMs: hour, max: 30, message: "You are starting too many conversations. Please try again later." },
]);
export const peerPostLimit = rateLimit([
    { name: "peer-10min", windowMs: 10 * minute, max: 20, message: "You are posting too quickly. Please wait a few minutes." },
    { name: "peer-day", windowMs: day, max: 200, message: "You have reached today's posting limit." },
]);
export const supportLimit = rateLimit([
    { name: "support-day", windowMs: day, max: 10, message: "You have sent the maximum number of support concerns for today." },
]);
export const announcementLimit = rateLimit([
    { name: "announcement-hour", windowMs: hour, max: 30, message: "You are posting announcements too quickly. Please try again later." },
]);
