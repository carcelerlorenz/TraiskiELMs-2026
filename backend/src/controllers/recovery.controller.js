import bcrypt from "bcrypt";
import crypto from "crypto";
import pool from "../config/database.js";
import { passwordProblem } from "../utils/passwordRules.js";
import { clearLoginLock } from "../middleware/rateLimit.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { normalizePhone, phoneHint, sendSms, smsDemoMode, SmsError } from "../utils/sms.js";
import { forgetTrustedDevices } from "./auth.controller.js";
import { matchingStep } from "../utils/totp.js";

// "Can't access your account?": 1. who are you, 2. verify it is you, by
// typing the account's full mobile number and then the code texted to it, or
// with a code from the authenticator app linked in the profile, 3. a new
// password. Accounts with neither ask the admin.

const codeLifetimeMinutes = 5;
const challengeLifetimeMinutes = 15;
const newPasswordMinutes = 10;     // after the code is right, to choose a password
const maxCodeAttempts = 5;
const maxSendsPerChallenge = 4;
const maxSendsPerUserPer15Minutes = 6;
const resendWaitSeconds = 60;
// Demo mode (no SMS service) shows the code on the page, never on a real server.
const showDemoCode = smsDemoMode && process.env.NODE_ENV !== "production";

const hashCode = (challengeId, code) => crypto.createHash("sha256").update(`${challengeId}:${code}`).digest("hex");
const fail = (res, status, message, code) => res.status(status).json({ success: false, message, ...(code ? { code } : {}) });

class SendLimit extends Error {}

async function sendCode(challenge) {
    const [[recent]] = await pool.query(
        `SELECT COALESCE(SUM(sends), 0) AS sends FROM password_reset_challenges
         WHERE user_id = ? AND created_at > NOW() - INTERVAL 15 MINUTE`,
        [challenge.user_id]
    );
    if (Number(recent.sends) >= maxSendsPerUserPer15Minutes || challenge.sends >= maxSendsPerChallenge) {
        throw new SendLimit("Too many codes were requested. Please wait 15 minutes and try again.");
    }
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    await pool.query(
        `UPDATE password_reset_challenges
         SET code_hash = ?, code_expires_at = NOW() + INTERVAL ${codeLifetimeMinutes} MINUTE,
             attempts = 0, sends = sends + 1, last_sent_at = NOW()
         WHERE challenge_id = ?`,
        [hashCode(challenge.challenge_id, code), challenge.challenge_id]
    );
    await sendSms(challenge.phone, `{otp} is your TraiSki code to reset your password. It expires in ${codeLifetimeMinutes} minutes. If you did not ask for it, ignore this message.`, code);
    return code;
}

const codeResponse = (challenge, code) => ({
    challenge: challenge.challenge_id,
    phone_hint: phoneHint(challenge.phone),
    resend_after: resendWaitSeconds,
    demo: showDemoCode,
    ...(showDemoCode && code ? { demo_code: code } : {})
});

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

const expired = (res) => fail(res, 410, "This request expired. Please start again.", "CHALLENGE_EXPIRED");

// 1. POST /auth/recover/start  body: { identifier }
// Answers { challenge, methods: { sms: "09•• ••• ••67" | null, app: bool } };
// nothing is sent until a way to verify is chosen.
export async function startRecovery(req, res) {
    try {
        const identifier = String(req.body.identifier ?? "").trim().toLowerCase();
        if (!identifier) return fail(res, 400, "Enter your school email or username.");
        const [[user]] = await pool.query(
            `SELECT u.user_id, u.status, p.contact_number, p.totp_secret FROM users u
             LEFT JOIN user_profiles p ON p.user_id = u.user_id
             WHERE LOWER(u.username) = ? OR LOWER(u.email) = ? LIMIT 1`,
            [identifier, identifier]
        );
        if (!user) return fail(res, 404, "We couldn't find an account with that email or username.", "NOT_FOUND");
        if (user.status !== "active") return fail(res, 403, "This account is inactive. Please contact your school's TraiSki administrator.");
        const phone = normalizePhone(user.contact_number);
        if (!phone && !user.totp_secret) {
            return fail(res, 400, "This account has no mobile number or authenticator app to verify you with. Ask your school's TraiSki administrator to reset your password.", "NO_PHONE");
        }

        await pool.query("DELETE FROM password_reset_challenges WHERE created_at < NOW() - INTERVAL 1 DAY");
        const challengeId = crypto.randomUUID();
        await pool.query(
            "INSERT INTO password_reset_challenges (challenge_id, user_id, phone) VALUES (?, ?, ?)",
            [challengeId, user.user_id, phone]
        );
        res.status(200).json({
            success: true,
            data: { challenge: challengeId, methods: { sms: phone ? phoneHint(phone) : null, app: Boolean(user.totp_secret) } }
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Start recovery error:", error);
        fail(res, 500, "Could not start. Please try again.");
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
        if (!challenge.phone) return fail(res, 400, "This account has no mobile number. Use your authenticator app.");
        if (challenge.attempts >= maxCodeAttempts) return fail(res, 429, "Too many wrong tries. Please start again in 15 minutes.");
        if (normalizePhone(req.body.phone) !== challenge.phone) {
            await pool.query("UPDATE password_reset_challenges SET attempts = attempts + 1 WHERE challenge_id = ?", [challenge.challenge_id]);
            const left = maxCodeAttempts - challenge.attempts - 1;
            return fail(res, 400, left > 0
                ? `That number doesn't match the mobile number on this account. ${left} ${left === 1 ? "try" : "tries"} left.`
                : "Too many wrong tries. Please start again in 15 minutes.", "PHONE_MISMATCH");
        }
        if (challenge.last_sent_at && Number(challenge.seconds_since_send) < resendWaitSeconds) {
            return fail(res, 429, `Please wait ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds before asking for another code.`);
        }
        const code = await sendCode(challenge);
        res.json({ success: true, message: `We sent a code to ${phoneHint(challenge.phone)}.`, data: codeResponse(challenge, code) });
    } catch (error) {
        if (error instanceof SendLimit) return fail(res, 429, error.message);
        if (error instanceof SmsError) { console.error(error.message); return fail(res, 502, "We could not send the text message right now. Please try again in a minute."); }
        if (dbErrorResponse(res, error)) return;
        console.error("Text recovery code error:", error);
        fail(res, 500, "Could not send a code. Please try again.");
    }
}

// POST /auth/recover/resend  body: { challenge }
export async function resendRecoveryCode(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge || challenge.verified_at || !challenge.last_sent_at) return expired(res);
        if (Number(challenge.seconds_since_send) < resendWaitSeconds) {
            return fail(res, 429, `Please wait ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds before asking for another code.`);
        }
        const code = await sendCode(challenge);
        res.json({ success: true, message: `We sent a new code to ${phoneHint(challenge.phone)}.`, data: codeResponse(challenge, code) });
    } catch (error) {
        if (error instanceof SendLimit) return fail(res, 429, error.message);
        if (error instanceof SmsError) { console.error(error.message); return fail(res, 502, "We could not send the text message right now. Please try again in a minute."); }
        if (dbErrorResponse(res, error)) return;
        console.error("Resend recovery code error:", error);
        fail(res, 500, "Could not send a code. Please try again.");
    }
}

// 2. POST /auth/recover/verify  body: { challenge, code, method: "sms" | "app" }
export async function verifyRecoveryCode(req, res) {
    try {
        if (req.body.method === "app") return await verifyAppCode(req, res);
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge || !challenge.code_hash) return expired(res);
        if (challenge.attempts >= maxCodeAttempts) return fail(res, 429, "Too many wrong codes. Ask for a new code.");
        if (challenge.code_expired) return fail(res, 400, "This code expired. Ask for a new code.", "CODE_EXPIRED");
        const code = String(req.body.code ?? "").replace(/\s/g, "");
        const given = Buffer.from(hashCode(challenge.challenge_id, code));
        const expected = Buffer.from(challenge.code_hash);
        if (!/^\d{6}$/.test(code) || !crypto.timingSafeEqual(given, expected)) {
            await pool.query("UPDATE password_reset_challenges SET attempts = attempts + 1 WHERE challenge_id = ?", [challenge.challenge_id]);
            const left = maxCodeAttempts - challenge.attempts - 1;
            return fail(res, 401, left > 0 ? `That code is not right. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many wrong codes. Ask for a new code.");
        }
        // The code is used up; the next step may now set the password.
        await pool.query("UPDATE password_reset_challenges SET code_hash = NULL, verified_at = NOW() WHERE challenge_id = ?", [challenge.challenge_id]);
        res.json({ success: true, message: "Code accepted. Choose your new password." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Verify recovery code error:", error);
        fail(res, 500, "Could not check the code. Please try again.");
    }
}

// The 6-digit code the person's authenticator app shows right now.
async function verifyAppCode(req, res) {
    const challenge = await findChallenge(req.body.challenge);
    if (!challenge || challenge.verified_at) return expired(res);
    if (challenge.attempts >= maxCodeAttempts) return fail(res, 429, "Too many wrong codes. Please start again in 15 minutes.");
    const [[profile]] = await pool.query("SELECT totp_secret, totp_last_step FROM user_profiles WHERE user_id = ?", [challenge.user_id]);
    if (!profile?.totp_secret) return fail(res, 400, "This account has no authenticator app linked.");
    const step = matchingStep(profile.totp_secret, req.body.code);
    if (step === null) {
        await pool.query("UPDATE password_reset_challenges SET attempts = attempts + 1 WHERE challenge_id = ?", [challenge.challenge_id]);
        const left = maxCodeAttempts - challenge.attempts - 1;
        return fail(res, 401, left > 0 ? `That code is not right. Check the TraiSki code in your app. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many wrong codes. Please start again in 15 minutes.");
    }
    if (profile.totp_last_step !== null && step <= Number(profile.totp_last_step)) {
        return fail(res, 401, "That code was already used. Wait for the next code in your app.");
    }
    await pool.query("UPDATE user_profiles SET totp_last_step = ? WHERE user_id = ?", [step, challenge.user_id]);
    await pool.query("UPDATE password_reset_challenges SET code_hash = NULL, verified_at = NOW() WHERE challenge_id = ?", [challenge.challenge_id]);
    res.json({ success: true, message: "Code accepted. Choose your new password." });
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
        // A locked account (too many wrong passwords) can sign in right away.
        await clearLoginLock(user);
        await logActivity(req, "Password reset with a texted code", `${user.first_name} ${user.last_name} (${user.username})`, "Security");
        res.json({ success: true, message: "Your password was changed. Sign in with your new password." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Set recovered password error:", error);
        fail(res, 500, "Could not change the password. Please try again.");
    }
}
