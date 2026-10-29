import bcrypt from "bcrypt";
import crypto from "crypto";
import pool from "../config/database.js";
import { minLengthFor, passwordProblem } from "../utils/passwordRules.js";
import { clearLoginLock } from "../middleware/rateLimit.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { demoCodeAllowed, normalizePhone, phoneHint, sendSms, smsDemoMode, SmsError } from "../utils/sms.js";
import { forgetTrustedDevices } from "./auth.controller.js";
import { matchingStep } from "../utils/totp.js";
import { messages } from "../utils/messages.js";
import { getOtpChannel, smsAllowed } from "../utils/otpChannel.js";
import { looksLikeBackupCode, useBackupCode } from "../utils/backupCodes.js";
import { notifyBySchoolMail, schoolMailNotices } from "../utils/schoolMail.js";
import { emailEnabled, EmailError, sendEmail } from "../utils/email.js";
import { maskEmail } from "../utils/otpMethods.js";
import { codeEmail } from "../utils/emailTemplates.js";

// "Can't access your account?": 1. who are you, 2. verify it is you, by
// typing the account's full mobile number and then the code texted to it, or
// with a code from the authenticator app linked in the profile, 3. a new
// password. Accounts with neither ask the admin for a password reset. (No
// email: a locked-out person cannot open School Mail.)

// RECOVERY_CODE_EXPIRY_MINUTES in .env (default 5): how long a code to get
// back into an account lasts, by text or by Gmail. The check below, the email
// and what the page shows all read this one value.
const codeLifetimeMinutes = Math.max(1, Math.min(60, Number.parseInt(process.env.RECOVERY_CODE_EXPIRY_MINUTES ?? "5", 10) || 5));
// Codes sent to a Gmail, per account, per 15 minutes.
const maxGmailSendsPer15Minutes = 3;
const challengeLifetimeMinutes = 15;
const newPasswordMinutes = 10;     // after the code is right, to choose a password
const maxCodeAttempts = 5;
const maxSendsPerChallenge = 4;
const maxSendsPerUserPer15Minutes = 6;
const resendWaitSeconds = 60;

const hashCode = (challengeId, code) => crypto.createHash("sha256").update(`${challengeId}:${code}`).digest("hex");
const fail = (res, status, message, code) => res.status(status).json({ success: false, message, ...(code ? { code } : {}) });

class SendLimit extends Error {}

// Sends a new code by text to the challenge's number.
async function sendCode(challenge) {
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
    if (await getOtpChannel() === "demo") {
        // OTP_CHANNEL=demo: nothing is texted; the code is in the console and on screen.
        console.log(`[demo] Password reset code for ${phoneHint(challenge.phone)}: ${code}`);
    } else {
        await sendSms(challenge.phone, `{otp} is your TraiSki code to reset your password. It expires in ${codeLifetimeMinutes} minutes. If you did not request this, ignore this message.`, code);
    }
    return code;
}

// Sends a new code to the account's personal Gmail. The school's own domain
// receives no mail, so this goes out through the mail service itself
// (utils/email.js), not School Mail, which a locked-out person cannot open.
async function sendGmailCode(challenge, gmail) {
    const [[recent]] = await pool.query(
        `SELECT COALESCE(SUM(sends), 0) AS sends FROM password_reset_challenges
         WHERE user_id = ? AND sent_via = 'gmail' AND last_sent_at > NOW() - INTERVAL 15 MINUTE`,
        [challenge.user_id]
    );
    if (Number(recent.sends) >= maxGmailSendsPer15Minutes || challenge.sends >= maxSendsPerChallenge) {
        throw new SendLimit("Too many codes requested. Try again in 15 minutes.");
    }
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    await pool.query(
        `UPDATE password_reset_challenges
         SET code_hash = ?, code_expires_at = NOW() + INTERVAL ${codeLifetimeMinutes} MINUTE,
             attempts = 0, sends = sends + 1, last_sent_at = NOW(), sent_via = 'gmail'
         WHERE challenge_id = ?`,
        [hashCode(challenge.challenge_id, code), challenge.challenge_id]
    );
    const message = codeEmail({
        heading: "Your account recovery code",
        intro: "Use this code to get back into your TraiSki account.",
        code,
        minutes: codeLifetimeMinutes,
        warning: "If you didn't request this, you can ignore this email.",
    });
    await sendEmail(gmail, "Your TraiSki account recovery code", message.text, { html: message.html, attachments: message.attachments });
    return code;
}

// What the page shows after a code is sent.
const codeResponse = (req, challenge, code, channel) => ({
    challenge: challenge.challenge_id,
    sent_to: phoneHint(challenge.phone),
    expires_minutes: codeLifetimeMinutes,
    resend_after: resendWaitSeconds,
    demo: smsDemoMode || channel === "demo",
    ...((channel === "demo" ? process.env.NODE_ENV !== "production" : demoCodeAllowed(req)) && code ? { demo_code: code } : {})
});

// A send that failed: too many, or the SMS service did not answer.
function sendFailure(res, error) {
    if (error instanceof SendLimit) return fail(res, 429, error.message);
    if (error instanceof SmsError) { console.error(error.message); return fail(res, 502, "Unable to send text message."); }
    if (error instanceof EmailError) { console.error(error.message); return fail(res, 502, "Unable to send email."); }
    return null;
}

// The account's Gmail for this recovery, or null. Read from the account each
// time: the page is never trusted with it, and only the masked form goes back.
async function challengeGmail(challenge) {
    if (!emailEnabled) return null;
    const [[user]] = await pool.query(
        "SELECT recovery_email FROM users u WHERE u.user_id = ? AND u.status = 'active'",
        [challenge.user_id]
    );
    return user?.recovery_email ? String(user.recovery_email) : null;
}

// A wrong number typed to confirm counts as a wrong attempt.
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
// Answers { challenge, methods: { sms: "09•• ••• ••67" | null, app: bool } };
// nothing is sent until a way to verify is chosen. Only methods allowed by
// OTP_CHANNEL (utils/otpChannel.js) that the account has set up are listed.
// An unknown, inactive or unverifiable account gets the same answer with no
// methods ({ challenge: null }), so the page does not reveal which exist.
export async function startRecovery(req, res) {
    try {
        const identifier = String(req.body.identifier ?? "").trim().toLowerCase();
        if (!identifier) return fail(res, 400, "Email/username is required.");
        const [[user]] = await pool.query(
            `SELECT u.user_id, u.status, u.recovery_email, p.contact_number, p.totp_secret, p.is_owner FROM users u
             LEFT JOIN user_profiles p ON p.user_id = u.user_id
             WHERE LOWER(u.username) = ? OR LOWER(u.email) = ? LIMIT 1`,
            [identifier, identifier]
        );
        const channel = await getOtpChannel();
        const phone = smsAllowed(channel) || channel === "off" ? normalizePhone(user?.contact_number) : null;
        const app = Boolean(user?.totp_secret);
        // The personal Gmail, and only when mail can really be sent.
        const gmail = emailEnabled && user?.recovery_email ? String(user.recovery_email) : null;
        // The Super Admin recovers on the server (npm run seed:owner -- --reset),
        // never here: the same answer as an unknown account.
        if (!user || user.status !== "active" || user.is_owner || (!phone && !app && !gmail)) {
            return res.status(200).json({ success: true, data: { challenge: null, methods: { sms: null, app: false, gmail: null }, channel } });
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
                // Only the masked Gmail ever leaves the server.
                methods: { sms: phone ? phoneHint(phone) : null, app, gmail: gmail ? maskEmail(gmail) : null },
                channel,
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
        const channel = await getOtpChannel();
        if (!(smsAllowed(channel) || channel === "off") || !challenge.phone) return fail(res, 400, "Not available.");
        if (challenge.attempts >= maxCodeAttempts) return fail(res, 429, "Too many attempts. Try again in 15 minutes.");
        if (normalizePhone(req.body.phone) !== challenge.phone) {
            return mismatch(res, challenge, "Mobile number does not match.", "PHONE_MISMATCH");
        }
        if (challenge.last_sent_at && Number(challenge.seconds_since_send) < resendWaitSeconds) {
            return fail(res, 429, `Try again in ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds.`);
        }
        const code = await sendCode(challenge);
        res.json({ success: true, message: "Code sent.", data: codeResponse(req, challenge, code, await getOtpChannel()) });
    } catch (error) {
        if (sendFailure(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Text recovery code error:", error);
        fail(res, 500, messages.connection);
    }
}

// POST /auth/recover/gmail  body: { challenge }
// Sends the code to the account's own Gmail. Nothing about the address is
// taken from the page.
export async function emailRecoveryCode(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge || challenge.verified_at) return expired(res);
        const gmail = await challengeGmail(challenge);
        if (!gmail) return fail(res, 400, "Not available.");
        if (challenge.last_sent_at && Number(challenge.seconds_since_send) < resendWaitSeconds) {
            return fail(res, 429, `Try again in ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds.`);
        }
        await sendGmailCode(challenge, gmail);
        await logActivity(req, "Recovery code sent to Gmail", `user #${challenge.user_id}`, "Security", challenge.user_id);
        res.json({
            success: true,
            message: "Code sent.",
            data: {
                challenge: challenge.challenge_id,
                sent_to: maskEmail(gmail),
                expires_minutes: codeLifetimeMinutes,
                resend_after: resendWaitSeconds,
            },
        });
    } catch (error) {
        if (sendFailure(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Gmail recovery code error:", error);
        fail(res, 500, messages.connection);
    }
}

// POST /auth/recover/resend  body: { challenge }
// Only after a first code went out (the number was confirmed).
export async function resendRecoveryCode(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge || challenge.verified_at || !challenge.last_sent_at) return expired(res);
        // A code that went to a Gmail is sent there again.
        if (challenge.sent_via === "gmail") return await emailRecoveryCode(req, res);
        const channel = await getOtpChannel();
        if (!(smsAllowed(channel) || channel === "off")) return fail(res, 400, "Not available.");
        if (Number(challenge.seconds_since_send) < resendWaitSeconds) {
            return fail(res, 429, `Try again in ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds.`);
        }
        const code = await sendCode(challenge);
        res.json({ success: true, message: "Code sent.", data: codeResponse(req, challenge, code, await getOtpChannel()) });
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
        const challenge0 = await findChallenge(req.body.challenge);
        // A code sent to a Gmail is checked the same way a texted one is; it
        // just does not need the SMS service to be switched on.
        if (challenge0?.sent_via !== "gmail") {
            const channel = await getOtpChannel();
            if (!(smsAllowed(channel) || channel === "off")) return fail(res, 400, "Not available.");
        }
        const challenge = challenge0;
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
    if (looksLikeBackupCode(req.body.code)) {
        const left = await useBackupCode(challenge.user_id, req.body.code);
        if (left === null) {
            await pool.query("UPDATE password_reset_challenges SET attempts = attempts + 1 WHERE challenge_id = ?", [challenge.challenge_id]);
            const tries = maxCodeAttempts - challenge.attempts - 1;
            return fail(res, 401, tries > 0 ? `Incorrect code. ${tries} ${tries === 1 ? "attempt" : "attempts"} remaining.` : "Too many attempts. Try again in 15 minutes.");
        }
        await notifyBySchoolMail(challenge.user_id, schoolMailNotices.backupCodeUsed(left));
        await pool.query("UPDATE password_reset_challenges SET code_hash = NULL, verified_at = NOW() WHERE challenge_id = ?", [challenge.challenge_id]);
        return res.json({ success: true, message: "Code accepted." });
    }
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
        const [[account]] = await pool.query("SELECT u.role, p.is_owner FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id WHERE u.user_id = ?", [challenge.user_id]);
        const problem = passwordProblem(password, { minLength: minLengthFor(account) });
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
        await notifyBySchoolMail(user.user_id, schoolMailNotices.passwordChanged());
        res.json({ success: true, message: "Password changed." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Set recovered password error:", error);
        fail(res, 500, messages.connection);
    }
}
