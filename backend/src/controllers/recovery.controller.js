import bcrypt from "bcrypt";
import crypto from "crypto";
import pool from "../config/database.js";
import { passwordProblem } from "../utils/passwordRules.js";
import { clearLoginLock } from "../middleware/rateLimit.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { demoCodeAllowed, normalizePhone, phoneHint, sendSms, smsDemoMode, SmsError } from "../utils/sms.js";
import { forgetTrustedDevices } from "./auth.controller.js";
import { matchingStep } from "../utils/totp.js";
import { messages } from "../utils/messages.js";
import { emailEnabled, EmailError, sendEmail } from "../utils/email.js";
import { passwordChangedEmail, recoveryCodeEmail } from "../utils/emailTemplates.js";

// "Can't access your account?": 1. who are you, 2. verify it is you, by
// typing the account's full personal email or mobile number and then the code
// sent to it, or with a code from the authenticator app linked in the
// profile, 3. a new password. Accounts with none of these ask the admin.
// The email is the verified personal email (user_profiles.code_email); the
// school email is not used, it may not be a real inbox.

const codeLifetimeMinutes = 10;
const challengeLifetimeMinutes = 15;
const newPasswordMinutes = 10;     // after the code is right, to choose a password
const maxCodeAttempts = 5;
const maxSendsPerChallenge = 4;
const maxSendsPerUserPer15Minutes = 6;
const resendWaitSeconds = 60;

const hashCode = (challengeId, code) => crypto.createHash("sha256").update(`${challengeId}:${code}`).digest("hex");
const fail = (res, status, message, code) => res.status(status).json({ success: false, message, ...(code ? { code } : {}) });

class SendLimit extends Error {}

// "juan.delacruz@gmail.com" -> "j•••••z@gmail.com"
export function maskEmail(email) {
    const [name, domain] = String(email).split("@");
    return `${name[0]}•••••${name.length > 1 ? name.at(-1) : ""}@${domain}`;
}

async function personalEmail(userId) {
    if (!emailEnabled) return null;
    const [[profile]] = await pool.query("SELECT code_email FROM user_profiles WHERE user_id = ?", [userId]);
    return profile?.code_email || null;
}

// Sends a new code by text (to the challenge's number) or to `email`.
async function sendCode(challenge, email = null) {
    const [[recent]] = await pool.query(
        `SELECT COALESCE(SUM(sends), 0) AS sends FROM password_reset_challenges
         WHERE user_id = ? AND created_at > NOW() - INTERVAL 15 MINUTE`,
        [challenge.user_id]
    );
    if (Number(recent.sends) >= maxSendsPerUserPer15Minutes || challenge.sends >= maxSendsPerChallenge) {
        throw new SendLimit("Too many attempts. Try again in 15 minutes.");
    }
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    await pool.query(
        `UPDATE password_reset_challenges
         SET code_hash = ?, code_expires_at = NOW() + INTERVAL ${codeLifetimeMinutes} MINUTE,
             attempts = 0, sends = sends + 1, last_sent_at = NOW()
         WHERE challenge_id = ?`,
        [hashCode(challenge.challenge_id, code), challenge.challenge_id]
    );
    if (email) {
        const message = recoveryCodeEmail(code, codeLifetimeMinutes);
        await sendEmail(email, message.subject, message.text, { html: message.html, attachments: message.attachments });
    } else {
        await sendSms(challenge.phone, `{otp} is your TraiSki code to reset your password. It expires in ${codeLifetimeMinutes} minutes. If you did not request this, ignore this message.`, code);
    }
    return code;
}

// What the page shows after a code is sent. method: "sms" | "email".
const codeResponse = (req, challenge, code, email = null) => ({
    challenge: challenge.challenge_id,
    method: email ? "email" : "sms",
    sent_to: email ? maskEmail(email) : phoneHint(challenge.phone),
    expires_minutes: codeLifetimeMinutes,
    resend_after: resendWaitSeconds,
    demo: !email && smsDemoMode,
    ...(!email && demoCodeAllowed(req) && code ? { demo_code: code } : {})
});

// A send that failed: too many, or the text/email service did not answer.
function sendFailure(res, error) {
    if (error instanceof SendLimit) return fail(res, 429, error.message);
    if (error instanceof SmsError) { console.error(error.message); return fail(res, 502, "Unable to send text message."); }
    if (error instanceof EmailError) { console.error(error.message); return fail(res, 502, "Unable to send email."); }
    return null;
}

// A wrong number or email typed to confirm counts as a wrong attempt.
async function mismatch(res, challenge, message, code) {
    await pool.query("UPDATE password_reset_challenges SET attempts = attempts + 1 WHERE challenge_id = ?", [challenge.challenge_id]);
    const left = maxCodeAttempts - challenge.attempts - 1;
    return fail(res, 400, left > 0 ? message : "Too many attempts. Try again in 15 minutes.", code);
}

async function findChallenge(challengeId) {
    if (typeof challengeId !== "string" || challengeId.length !== 36) return null;
    const [[challenge]] = await pool.query(
        `SELECT c.*, c.code_expires_at < NOW() AS code_expired,
                TIMESTAMPDIFF(SECOND, c.last_sent_at, NOW()) AS seconds_since_send,
                c.verified_at > NOW() - INTERVAL ${newPasswordMinutes} MINUTE AS verified_recently
         FROM password_reset_challenges c
         JOIN users u ON u.user_id = c.user_id AND u.status = 'active'
         WHERE c.challenge_id = ? AND c.created_at > NOW() - INTERVAL ${challengeLifetimeMinutes} MINUTE`,
        [challengeId]
    );
    return challenge ?? null;
}

const expired = (res) => fail(res, 410, messages.sessionExpired, "CHALLENGE_EXPIRED");

// 1. POST /auth/recover/start  body: { identifier }
// Answers { challenge, methods: { email: "j•••••z@gmail.com" | null, sms: "09•• ••• ••67" | null, app: bool } };
// nothing is sent until a way to verify is chosen.
export async function startRecovery(req, res) {
    try {
        const identifier = String(req.body.identifier ?? "").trim().toLowerCase();
        if (!identifier) return fail(res, 400, "Email/username is required.");
        const [[user]] = await pool.query(
            `SELECT u.user_id, u.status, p.contact_number, p.code_email, p.totp_secret FROM users u
             LEFT JOIN user_profiles p ON p.user_id = u.user_id
             WHERE LOWER(u.username) = ? OR LOWER(u.email) = ? LIMIT 1`,
            [identifier, identifier]
        );
        if (!user) return fail(res, 404, "Account not found.", "NOT_FOUND");
        if (user.status !== "active") return fail(res, 403, "Account inactive.");
        const phone = normalizePhone(user.contact_number);
        const email = emailEnabled ? user.code_email : null;
        if (!phone && !email && !user.totp_secret) {
            return fail(res, 400, "No email, mobile number or authenticator app on this account.", "NO_PHONE");
        }

        await pool.query("DELETE FROM password_reset_challenges WHERE created_at < NOW() - INTERVAL 1 DAY");
        const challengeId = crypto.randomUUID();
        await pool.query(
            "INSERT INTO password_reset_challenges (challenge_id, user_id, phone) VALUES (?, ?, ?)",
            [challengeId, user.user_id, phone]
        );
        res.status(200).json({
            success: true,
            data: {
                challenge: challengeId,
                methods: { email: email ? maskEmail(email) : null, sms: phone ? phoneHint(phone) : null, app: Boolean(user.totp_secret) },
                expires_minutes: codeLifetimeMinutes
            }
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Start recovery error:", error);
        fail(res, 500, messages.connection);
    }
}

// POST /auth/recover/text  body: { challenge, phone }
// The person types their whole mobile number; only if it matches the
// account's is the code texted (so a stranger who knows a username cannot
// make TraiSki text someone).
export async function textRecoveryCode(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge || challenge.verified_at) return expired(res);
        if (!challenge.phone) return fail(res, 400, "No mobile number on this account.");
        if (challenge.attempts >= maxCodeAttempts) return fail(res, 429, "Too many attempts. Try again in 15 minutes.");
        if (normalizePhone(req.body.phone) !== challenge.phone) {
            return mismatch(res, challenge, "Mobile number does not match.", "PHONE_MISMATCH");
        }
        if (challenge.last_sent_at && Number(challenge.seconds_since_send) < resendWaitSeconds) {
            return fail(res, 429, `Try again in ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds.`);
        }
        const code = await sendCode(challenge);
        res.json({ success: true, message: "Code sent.", data: codeResponse(req, challenge, code) });
    } catch (error) {
        if (sendFailure(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Text recovery code error:", error);
        fail(res, 500, messages.connection);
    }
}

// POST /auth/recover/email  body: { challenge, email }
// Like the text: the person types their whole personal email first.
export async function emailRecoveryCode(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge || challenge.verified_at) return expired(res);
        const email = await personalEmail(challenge.user_id);
        if (!email) return fail(res, 400, "No email on this account.");
        if (challenge.attempts >= maxCodeAttempts) return fail(res, 429, "Too many attempts. Try again in 15 minutes.");
        if (String(req.body.email ?? "").trim().toLowerCase() !== email.toLowerCase()) {
            return mismatch(res, challenge, "Email does not match.", "EMAIL_MISMATCH");
        }
        if (challenge.last_sent_at && Number(challenge.seconds_since_send) < resendWaitSeconds) {
            return fail(res, 429, `Try again in ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds.`);
        }
        const code = await sendCode(challenge, email);
        res.json({ success: true, message: "Code sent.", data: codeResponse(req, challenge, code, email) });
    } catch (error) {
        if (sendFailure(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Email recovery code error:", error);
        fail(res, 500, messages.connection);
    }
}

// POST /auth/recover/resend  body: { challenge, method: "sms" | "email" }
// Only after a first code went out (the number or email was confirmed).
export async function resendRecoveryCode(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge || challenge.verified_at || !challenge.last_sent_at) return expired(res);
        if (Number(challenge.seconds_since_send) < resendWaitSeconds) {
            return fail(res, 429, `Try again in ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds.`);
        }
        const email = req.body.method === "email" ? await personalEmail(challenge.user_id) : null;
        if (req.body.method === "email" && !email) return fail(res, 400, "No email on this account.");
        const code = await sendCode(challenge, email);
        res.json({ success: true, message: "Code sent.", data: codeResponse(req, challenge, code, email) });
    } catch (error) {
        if (sendFailure(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Resend recovery code error:", error);
        fail(res, 500, messages.connection);
    }
}

// 2. POST /auth/recover/verify  body: { challenge, code, method: "sms" | "app" }
export async function verifyRecoveryCode(req, res) {
    try {
        if (req.body.method === "app") return await verifyAppCode(req, res);
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge || !challenge.code_hash) return expired(res);
        if (challenge.attempts >= maxCodeAttempts) return fail(res, 429, "Too many attempts. Request a new code.");
        if (challenge.code_expired) return fail(res, 400, "Code expired.", "CODE_EXPIRED");
        const code = String(req.body.code ?? "").replace(/\s/g, "");
        const given = Buffer.from(hashCode(challenge.challenge_id, code));
        const expected = Buffer.from(challenge.code_hash);
        if (!/^\d{6}$/.test(code) || !crypto.timingSafeEqual(given, expected)) {
            await pool.query("UPDATE password_reset_challenges SET attempts = attempts + 1 WHERE challenge_id = ?", [challenge.challenge_id]);
            const left = maxCodeAttempts - challenge.attempts - 1;
            return fail(res, 401, left > 0 ? `Incorrect code. ${left} ${left === 1 ? "attempt" : "attempts"} remaining.` : "Too many attempts. Request a new code.");
        }
        // The code is used up; the next step may now set the password.
        await pool.query("UPDATE password_reset_challenges SET code_hash = NULL, verified_at = NOW() WHERE challenge_id = ?", [challenge.challenge_id]);
        res.json({ success: true, message: "Code accepted." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Verify recovery code error:", error);
        fail(res, 500, messages.connection);
    }
}

// The 6-digit code the person's authenticator app shows right now.
async function verifyAppCode(req, res) {
    const challenge = await findChallenge(req.body.challenge);
    if (!challenge || challenge.verified_at) return expired(res);
    if (challenge.attempts >= maxCodeAttempts) return fail(res, 429, "Too many attempts. Try again in 15 minutes.");
    const [[profile]] = await pool.query("SELECT totp_secret, totp_last_step FROM user_profiles WHERE user_id = ?", [challenge.user_id]);
    if (!profile?.totp_secret) return fail(res, 400, "No authenticator app on this account.");
    const step = matchingStep(profile.totp_secret, req.body.code);
    if (step === null) {
        await pool.query("UPDATE password_reset_challenges SET attempts = attempts + 1 WHERE challenge_id = ?", [challenge.challenge_id]);
        const left = maxCodeAttempts - challenge.attempts - 1;
        return fail(res, 401, left > 0 ? `Incorrect code. ${left} ${left === 1 ? "attempt" : "attempts"} remaining.` : "Too many attempts. Try again in 15 minutes.");
    }
    if (profile.totp_last_step !== null && step <= Number(profile.totp_last_step)) {
        return fail(res, 401, "Code already used.");
    }
    await pool.query("UPDATE user_profiles SET totp_last_step = ? WHERE user_id = ?", [step, challenge.user_id]);
    await pool.query("UPDATE password_reset_challenges SET code_hash = NULL, verified_at = NOW() WHERE challenge_id = ?", [challenge.challenge_id]);
    res.json({ success: true, message: "Code accepted." });
}

// 3. POST /auth/recover/password  body: { challenge, password }
export async function setRecoveredPassword(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge || !challenge.verified_recently) return expired(res);
        const password = String(req.body.password ?? "");
        const problem = passwordProblem(password);
        if (problem) return fail(res, 400, problem);

        const [[user]] = await pool.query("SELECT user_id, username, email, first_name, last_name FROM users WHERE user_id = ?", [challenge.user_id]);
        await pool.query("UPDATE users SET password = ? WHERE user_id = ?", [await bcrypt.hash(password, 10), user.user_id]);
        // Every older sign-in (other devices) ends; trusted devices ask for a code again.
        await pool.query(
            `INSERT INTO user_profiles (user_id, must_change_password, password_updated_at, tokens_valid_after)
             VALUES (?, 0, NOW(), NOW())
             ON DUPLICATE KEY UPDATE must_change_password = 0, password_updated_at = NOW(), tokens_valid_after = NOW()`,
            [user.user_id]
        );
        await forgetTrustedDevices(user.user_id);
        await pool.query("DELETE FROM password_reset_challenges WHERE user_id = ?", [user.user_id]);
        // A locked account (too many wrong passwords) can log in right away.
        await clearLoginLock(user);
        await logActivity(req, "Password reset through account recovery", `${user.first_name} ${user.last_name} (${user.username})`, "Security");
        // A notice to the personal email; the reset itself is done even if it does not go out.
        const email = await personalEmail(user.user_id);
        if (email) {
            const notice = passwordChangedEmail();
            await sendEmail(email, notice.subject, notice.text, { html: notice.html, attachments: notice.attachments })
                .catch((error) => console.error("Password changed email:", error.message));
        }
        res.json({ success: true, message: "Password changed." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Set recovered password error:", error);
        fail(res, 500, messages.connection);
    }
}
