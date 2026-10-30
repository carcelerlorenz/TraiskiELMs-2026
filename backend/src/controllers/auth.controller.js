import pool from "../config/database.js";
import { minLengthFor, ownerMinLength, passwordProblem, temporaryPasswordDays } from "../utils/passwordRules.js";
import { logActivity } from "../utils/activityLog.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { recordFailedLogin } from "../utils/usageMonitor.js";
import { loginLockMinutes } from "../middleware/rateLimit.js";
import { describeDevice, requestIp } from "../utils/device.js";
import { clearPendingCookie, clearSessionCookie, deviceCookieName, oneSessionOnly, readCookie, setDeviceCookie, setPendingCookie, setSessionCookie } from "../utils/session.js";
import { issuePendingToken, pendingLifetimeMinutes, pendingLifetimeMs, pendingStep } from "../utils/pendingLogin.js";
import { demoCodeAllowed, normalizePhone, phoneHint, sendSms, smsDemoMode, SmsError } from "../utils/sms.js";
import { messages } from "../utils/messages.js";
import { notifyBySchoolMail, schoolMailNotices } from "../utils/schoolMail.js";
import { getOtpChannel } from "../utils/otpChannel.js";
import { gmailAvailable, maskEmail, maskPhone, otpMethodsFor, sendCodeByEmail, sendCodeToGmail, sendGmailConfirmCode, smsAvailable, smsCodeText } from "../utils/otpMethods.js";
import { EmailError } from "../utils/email.js";
import { looksLikeBackupCode, useBackupCode } from "../utils/backupCodes.js";
import { matchingStep } from "../utils/totp.js";
import { passwordOnly } from "../utils/adminLogin.js";
import { privacyVersion, retention } from "../utils/privacy.js";
import { endSessionRecord, loginRole, openSession, recordLogin } from "../utils/loginEvents.js";

// A real bcrypt hash of a random value, compared when the username does not exist.
const unknownUserHash = bcrypt.hashSync(crypto.randomUUID(), 10);

// A login token valid for one day. Its id (jti) lets sign-out cancel it.
// It is only ever issued once every login step is done (utils/pendingLogin.js):
// a login still on its steps holds a pending token instead.
export function issueToken(user) {
    return jwt.sign(
        {
            user_id: user.user_id,
            username: user.username,
            email: user.email,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "1d", jwtid: crypto.randomUUID() }
    );
}

// Signs the user in on this device. With SINGLE_SESSION (utils/session.js)
// an account is logged in on one device at a time: the newest login becomes
// the only valid one, which signs out any older device (auth.middleware.js).
// Each session is recorded for Login Activity's "Active sessions".
async function startSession(res, user, remember) {
    const token = issueToken(user);
    const { jti, exp } = jwt.decode(token);
    const single = oneSessionOnly(user.role);
    if (single) {
        await pool.query(
            `INSERT INTO user_profiles (user_id, current_session_jti) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE current_session_jti = VALUES(current_session_jti)`,
            [user.user_id, jti]
        );
    }
    await openSession(res.req, { jti, userId: user.user_id, expiresAt: new Date(exp * 1000), endOthers: single });
    setSessionCookie(res, token, remember);
}



// The second step after the password follows OTP_CHANNEL (utils/otpChannel.js)
// for students and teachers. The Super Admin (System Owner) and admins log in
// with the password alone (utils/adminLogin.js), decided here after the
// password is checked; nothing the page sends can change it.
// Instead: a 12-character password, a lock after 5 wrong passwords (5
// minutes, the Super Admin too), an audit log entry for every login and failed
// login, a School Mail notice for a new device (the Super Admin: every
// login), and one session per account (SINGLE_SESSION).
const superAdminLockMinutes = 5;
async function isSuperAdmin(userId) {
    const [[profile]] = await pool.query("SELECT is_owner FROM user_profiles WHERE user_id = ?", [userId]);
    return Boolean(profile?.is_owner);
}
// SIGN_IN_TRUST_DAYS in .env: after a correct code, a person may tick
// "Remember this device" to skip the code on that device for this many days
// (0, the default, asks on every login). Fewer codes means fewer paid SMS.
const trustDays = Math.max(0, Math.min(90, Number.parseInt(process.env.SIGN_IN_TRUST_DAYS ?? "0", 10) || 0));
const hashDeviceSecret = (secret) => crypto.createHash("sha256").update(String(secret)).digest("hex");

// This browser was trusted by this user after a correct code, and not since a password change.
async function isTrustedDevice(req, userId) {
    if (!trustDays) return false;
    const secret = readCookie(req, deviceCookieName);
    if (!secret || secret.length > 200) return false;
    const [[row]] = await pool.query(
        "SELECT 1 AS ok FROM trusted_devices WHERE token_hash = ? AND user_id = ? AND expires_at > NOW()",
        [hashDeviceSecret(secret), userId]
    );
    return Boolean(row);
}

async function trustThisDevice(res, userId) {
    if (!trustDays) return;
    const secret = crypto.randomBytes(32).toString("base64url");
    await pool.query("DELETE FROM trusted_devices WHERE expires_at < NOW()");
    await pool.query(
        "INSERT INTO trusted_devices (token_hash, user_id, expires_at) VALUES (?, ?, NOW() + INTERVAL ? DAY)",
        [hashDeviceSecret(secret), userId, trustDays]
    );
    setDeviceCookie(res, secret, trustDays);
}

// A new or reset password forgets every trusted device of that user.
export async function forgetTrustedDevices(userId) {
    await pool.query("DELETE FROM trusted_devices WHERE user_id = ?", [userId]);
}
// Login codes by text or email: 6 digits, valid for 5 minutes, used once,
// stored hashed. A new one after 60 seconds; 5 wrong codes end the login.
const codeLifetimeMinutes = 5;
const challengeLifetimeMinutes = 15;
const maxCodeAttempts = 5;
const maxSendsPerChallenge = 4;
const maxSendsPerUserPer15Minutes = 8;
const resendWaitSeconds = 60;
const tooManyAttempts = "Too many attempts. Try again in 15 minutes.";

const hashCode = (challengeId, code) => crypto.createHash("sha256").update(`${challengeId}:${code}`).digest("hex");

// Sends a fresh 6-digit code for this login by text (to `phone`) or email
// (to `email`). Throws a SendLimit error when too many codes went out
// recently (each SMS costs money). OTP_CHANNEL=demo texts nothing: the code
// is printed here and shown on the page.
class SendLimit extends Error {}
async function sendSignInCode(challenge, { phone = null, email = null, gmail = null, confirmGmail = null }) {
    const [[recent]] = await pool.query(
        `SELECT COALESCE(SUM(sends), 0) AS sends FROM sign_in_challenges
         WHERE user_id = ? AND created_at > NOW() - INTERVAL 15 MINUTE`,
        [challenge.user_id]
    );
    if (Number(recent.sends) >= maxSendsPerUserPer15Minutes || challenge.sends >= maxSendsPerChallenge) {
        throw new SendLimit(tooManyAttempts);
    }
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    await pool.query(
        `UPDATE sign_in_challenges
         SET phone = ?, gmail = ?, code_hash = ?, code_expires_at = NOW() + INTERVAL ${codeLifetimeMinutes} MINUTE,
             attempts = 0, sends = sends + 1, last_sent_at = NOW()
         WHERE challenge_id = ?`,
        [phone, confirmGmail ?? gmail, hashCode(challenge.challenge_id, code), challenge.challenge_id]
    );
    if (confirmGmail) {
        await sendGmailConfirmCode(confirmGmail, code, codeLifetimeMinutes);
    } else if (gmail) {
        await sendCodeToGmail(gmail, code, codeLifetimeMinutes);
    } else if (email) {
        await sendCodeByEmail(email, code, codeLifetimeMinutes);
    } else if (await getOtpChannel() === "demo") {
        console.log(`[demo] Login code for ${phoneHint(phone)}: ${code}`);
    } else {
        await sendSms(phone, smsCodeText(code, codeLifetimeMinutes));
    }
    return code;
}

// A code that could not go out: too many sends, or the SMS/email service failed.
function sendProblem(res, error) {
    if (error instanceof SendLimit) return res.status(429).json({ success: false, message: error.message });
    if (error instanceof SmsError || error instanceof EmailError) {
        console.error(error.message);
        return res.status(502).json({ success: false, message: error instanceof EmailError ? "Unable to send email." : "Unable to send text message." });
    }
    return null;
}

// 5 wrong codes in one login keep the account from new codes for 15 minutes.
async function codesBlocked(userId) {
    const [[row]] = await pool.query(
        `SELECT COUNT(*) AS blocked FROM sign_in_challenges
         WHERE user_id = ? AND attempts >= ? AND created_at > NOW() - INTERVAL 15 MINUTE`,
        [userId, maxCodeAttempts]
    );
    return Number(row.blocked) > 0;
}
const blockedAnswer = (res) => res.status(429).json({ success: false, message: tooManyAttempts });

async function newChallenge(userId, remember) {
    await pool.query("DELETE FROM sign_in_challenges WHERE created_at < NOW() - INTERVAL 1 DAY");
    const challenge = { challenge_id: crypto.randomUUID(), user_id: userId, sends: 0 };
    await pool.query(
        "INSERT INTO sign_in_challenges (challenge_id, user_id, remember) VALUES (?, ?, ?)",
        [challenge.challenge_id, userId, remember ? 1 : 0]
    );
    return challenge;
}

// What the code step needs: the method in use (app, backup, sms, email or gmail),
// the methods this account may switch to ("Use another method"), where a code
// went, and, in demo mode, the code itself (never on a real server).
async function codeStepResponse(req, challenge, { method, methods, sentTo = null, code = null, needsPhone = false }) {
    const demoChannel = await getOtpChannel() === "demo";
    const showCode = method === "sms" && (demoChannel ? process.env.NODE_ENV !== "production" : demoCodeAllowed(req));
    return {
        two_step: true,
        challenge: challenge.challenge_id,
        method,
        methods,
        needs_phone: needsPhone,
        sent_to: sentTo,
        // Older pages read phone_hint.
        phone_hint: method === "sms" ? sentTo : null,
        expires_minutes: codeLifetimeMinutes,
        resend_after: method === "sms" || method === "email" || method === "gmail" ? resendWaitSeconds : 0,
        trust_days: trustDays,
        demo: method === "sms" && (smsDemoMode || demoChannel),
        ...(showCode && code ? { demo_code: code } : {})
    };
}

// Sends a code by text or email for this login and answers with the code step.
async function sendCodeAnswer(req, res, challenge, method, available) {
    const address = method === "gmail" ? { gmail: available.gmail } : method === "email" ? { email: available.email } : { phone: available.phone };
    const code = await sendSignInCode(challenge, address);
    return res.json({
        success: true,
        message: "Code sent.",
        data: await codeStepResponse(req, challenge, { method, methods: available.hints, sentTo: available.hints[method], code })
    });
}

// The code step after the password. The first method: the one picked in My
// Profile when it can be used now; else the authenticator app when
// OTP_CHANNEL=authenticator, else a text; else whatever the account has.
// A text or email goes out at once.
async function startCodeStep(res, user, remember, channel) {
    if (await codesBlocked(user.user_id)) return blockedAnswer(res);
    const challenge = await newChallenge(user.user_id, remember);
    const available = await otpMethodsFor(user.user_id, channel);
    const { hints } = available;
    const first = available.preferred && hints[available.preferred] ? available.preferred
        : channel === "authenticator" && hints.app ? "app"
        : hints.sms ? "sms"
        : hints.app ? "app"
        : hints.email ? "email"
        : hints.gmail ? "gmail"
        : null;
    if (first === "sms" || first === "email" || first === "gmail") {
        try {
            return await sendCodeAnswer(res.req, res, challenge, first, available);
        } catch (error) {
            if (sendProblem(res, error)) return;
            throw error;
        }
    }
    // No saved number but texts are possible: the person enters one.
    const needsPhone = !first && smsAvailable(channel);
    return res.status(200).json({
        success: true,
        message: first === "app" ? "Enter the code from your authenticator app." : "No mobile number saved.",
        data: await codeStepResponse(res.req, challenge, { method: first ?? "sms", methods: hints, needsPhone })
    });
}

// The login waiting for its code, if it is still open.
async function findChallenge(challengeId) {
    if (typeof challengeId !== "string" || challengeId.length !== 36) return null;
    const [[challenge]] = await pool.query(
        `SELECT c.*, c.code_expires_at < NOW() AS code_expired,
                TIMESTAMPDIFF(SECOND, c.last_sent_at, NOW()) AS seconds_since_send
         FROM sign_in_challenges c
         JOIN users u ON u.user_id = c.user_id AND u.status = 'active'
         WHERE c.challenge_id = ? AND c.created_at > NOW() - INTERVAL ${challengeLifetimeMinutes} MINUTE`,
        [challengeId]
    );
    return challenge ?? null;
}

const challengeExpired = (res) =>
    res.status(410).json({ success: false, code: "CHALLENGE_EXPIRED", message: messages.sessionExpired });
const notAvailable = (res) => res.status(400).json({ success: false, message: "Not available." });
// The methods that send a code somewhere; "app" and "backup" are read off the phone.
const sentMethods = ["sms", "email", "gmail"];

// A user without a mobile number enters one during login; the code sent to
// it proves the number is theirs before it is saved. body: { challenge, phone }
export async function setSignInPhone(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge) return challengeExpired(res);
        const channel = await getOtpChannel();
        if (!smsAvailable(channel)) return notAvailable(res);
        if (challenge.phone && !challenge.new_phone) {
            return res.status(400).json({ success: false, message: "Code already sent." });
        }
        const phone = normalizePhone(req.body.phone);
        if (!phone) {
            return res.status(400).json({ success: false, message: "Invalid mobile number." });
        }
        if (challenge.phone && Number(challenge.seconds_since_send) < resendWaitSeconds) {
            return res.status(429).json({ success: false, message: `Try again in ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds.` });
        }
        await pool.query("UPDATE sign_in_challenges SET new_phone = 1 WHERE challenge_id = ?", [challenge.challenge_id]);
        const available = await otpMethodsFor(challenge.user_id, channel);
        const code = await sendSignInCode(challenge, { phone });
        res.json({
            success: true,
            message: "Code sent.",
            data: await codeStepResponse(req, challenge, { method: "sms", methods: { ...available.hints, sms: maskPhone(phone) }, sentTo: maskPhone(phone), code })
        });
    } catch (error) {
        if (sendProblem(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Login phone error:", error);
        res.status(500).json({ success: false, message: "Unable to send code." });
    }
}

const waitBeforeResend = (res, challenge) =>
    res.status(429).json({ success: false, message: `Try again in ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds.` });

// "Use another method": a code by text, school email or personal Gmail.
// body: { challenge, method: "sms" | "email" | "gmail" }
export async function sendSignInCodeBy(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge) return challengeExpired(res);
        const method = sentMethods.includes(req.body.method) ? req.body.method : "sms";
        const available = await otpMethodsFor(challenge.user_id, await getOtpChannel());
        if (!available.hints[method]) return notAvailable(res);
        // No wait when switching; sendSignInCode still limits how many codes go out.
        return await sendCodeAnswer(req, res, challenge, method, available);
    } catch (error) {
        if (sendProblem(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Send login code error:", error);
        res.status(500).json({ success: false, message: "Unable to send code." });
    }
}

// "Resend code" (after 60 seconds), the same way. body: { challenge, method }
export async function resendSignInCode(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge) return challengeExpired(res);
        if (Number(challenge.seconds_since_send) < resendWaitSeconds) return waitBeforeResend(res, challenge);
        const method = sentMethods.includes(req.body.method) ? req.body.method : "sms";
        const available = await otpMethodsFor(challenge.user_id, await getOtpChannel());
        if (method === "sms" && challenge.new_phone && challenge.phone) {
            available.phone = challenge.phone;
            available.hints = { ...available.hints, sms: maskPhone(challenge.phone) };
        }
        if (!available.hints[method]) return notAvailable(res);
        return await sendCodeAnswer(req, res, challenge, method, available);
    } catch (error) {
        if (sendProblem(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Resend login code error:", error);
        res.status(500).json({ success: false, message: "Unable to send code." });
    }
}

// Checks a text/email code for this challenge. Returns null when right, or
// the answer to send ({ status, body }) when not.
async function wrongCode(challenge, given) {
    if (!challenge.code_hash) return { status: 410, body: { success: false, code: "CHALLENGE_EXPIRED", message: messages.sessionExpired } };
    if (challenge.attempts >= maxCodeAttempts) return { status: 429, body: { success: false, message: tooManyAttempts } };
    if (challenge.code_expired) return { status: 400, body: { success: false, code: "CODE_EXPIRED", message: "Code expired." } };
    const code = String(given ?? "").replace(/\s/g, "");
    const ok = /^\d{6}$/.test(code) && crypto.timingSafeEqual(Buffer.from(hashCode(challenge.challenge_id, code)), Buffer.from(challenge.code_hash));
    if (ok) return null;
    await pool.query("UPDATE sign_in_challenges SET attempts = attempts + 1 WHERE challenge_id = ?", [challenge.challenge_id]);
    const left = maxCodeAttempts - challenge.attempts - 1;
    return { status: left > 0 ? 401 : 429, body: { success: false, message: left > 0 ? `Incorrect code. ${left} ${left === 1 ? "attempt" : "attempts"} remaining.` : tooManyAttempts } };
}

// Second step: the right code finishes logging in.
// body: { challenge, code, method?: "app" (authenticator or backup code), remember_device }
export async function verifySignInCode(req, res) {
    try {
        if (req.body.method === "app") return await verifyAppSignIn(req, res);
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge) return challengeExpired(res);
        const codeMethod = challenge.phone ? "sms" : "email";
        const problem = await wrongCode(challenge, req.body.code);
        if (problem) {
            if (problem.status !== 410) await recordLogin(req, { userId: challenge.user_id, result: "failed", reason: "wrong_code", method: codeMethod });
            return res.status(problem.status).json(problem.body);
        }

        // The code is used up; a number entered during this login is now
        // known to be the user's and is saved to their profile.
        await pool.query("DELETE FROM sign_in_challenges WHERE challenge_id = ?", [challenge.challenge_id]);
        if (challenge.new_phone) {
            await pool.query(
                `INSERT INTO user_profiles (user_id, contact_number) VALUES (?, ?)
                 ON DUPLICATE KEY UPDATE contact_number = VALUES(contact_number)`,
                [challenge.user_id, challenge.phone]
            );
            await notifyBySchoolMail(challenge.user_id, schoolMailNotices.mobileChanged(phoneHint(challenge.phone)));
        }
        const [[user]] = await pool.query(
            "SELECT user_id, first_name, last_name, email, username, role FROM users WHERE user_id = ?",
            [challenge.user_id]
        );
        // Only when the person ticked "Remember this device" (not on a shared computer).
        if (req.body.remember_device === true) await trustThisDevice(res, user.user_id);
        return await finishSignIn(res, user, Boolean(challenge.remember), { method: codeMethod });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Verify login code error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// The code from the authenticator app, or a backup code, finishes logging in.
// body: { challenge, code, method: "app", remember_device }
async function verifyAppSignIn(req, res) {
    const challenge = await findChallenge(req.body.challenge);
    if (!challenge) return challengeExpired(res);
    if (challenge.attempts >= maxCodeAttempts) {
        return res.status(429).json({ success: false, message: tooManyAttempts });
    }
    const [[profile]] = await pool.query("SELECT totp_secret, totp_last_step FROM user_profiles WHERE user_id = ?", [challenge.user_id]);
    if (!profile?.totp_secret) return notAvailable(res);
    const code = String(req.body.code ?? "").trim();
    const appMethod = looksLikeBackupCode(code) ? "backup" : "authenticator";
    let accepted = false;
    if (looksLikeBackupCode(code)) {
        const left = await useBackupCode(challenge.user_id, code);
        if (left !== null) {
            accepted = true;
            await logActivity(req, "Backup code used", `user #${challenge.user_id}`, "Security", challenge.user_id);
            await notifyBySchoolMail(challenge.user_id, schoolMailNotices.backupCodeUsed(left));
        }
    } else {
        const step = matchingStep(profile.totp_secret, code);
        // A code works once: the same 30-second code cannot be replayed.
        if (step !== null && (profile.totp_last_step === null || step > Number(profile.totp_last_step))) {
            accepted = true;
            await pool.query("UPDATE user_profiles SET totp_last_step = ? WHERE user_id = ?", [step, challenge.user_id]);
        }
    }
    if (!accepted) {
        await recordLogin(req, { userId: challenge.user_id, result: "failed", reason: "wrong_code", method: appMethod });
        await pool.query("UPDATE sign_in_challenges SET attempts = attempts + 1 WHERE challenge_id = ?", [challenge.challenge_id]);
        const left = maxCodeAttempts - challenge.attempts - 1;
        return res.status(left > 0 ? 401 : 429).json({
            success: false,
            message: left > 0 ? `Incorrect code. ${left} ${left === 1 ? "attempt" : "attempts"} remaining.` : tooManyAttempts
        });
    }
    await pool.query("DELETE FROM sign_in_challenges WHERE challenge_id = ?", [challenge.challenge_id]);
    const [[user]] = await pool.query("SELECT user_id, first_name, last_name, email, username, role FROM users WHERE user_id = ?", [challenge.user_id]);
    if (req.body.remember_device === true) await trustThisDevice(res, user.user_id);
    return await finishSignIn(res, user, Boolean(challenge.remember), { method: appMethod });
}

// "Add your Gmail", the step after the authenticator app is linked, or later
// in My Profile for someone who chose "Set up later". The Gmail typed is
// saved only once the code sent to it comes back, so a typo never becomes
// the address login codes go to. A signed-in account may only add one it
// does not have yet: a saved Gmail is the way back into the account, and is
// not changed from an open session.
async function mayAddGmail(req) {
    if (req.user.pending) return req.user.step === "gmail";
    const [[row]] = await pool.query("SELECT recovery_email FROM users WHERE user_id = ?", [req.user.user_id]);
    return Boolean(row) && !row.recovery_email;
}

// A Gmail another account already has. Accounts share no Gmail
// (idx_users_recovery_email, migration 057).
async function gmailTaken(gmail, userId) {
    const [[same]] = await pool.query("SELECT 1 AS found FROM users WHERE LOWER(recovery_email) = ? AND user_id <> ?", [gmail, userId]);
    return Boolean(same);
}

// POST /auth/gmail/send  body: { gmail, challenge? }
// A new address, or the same one again after 60 seconds ("Resend code").
export async function sendGmailStepCode(req, res) {
    try {
        if (!gmailAvailable() || !(await mayAddGmail(req))) return notAvailable(res);
        const gmail = String(req.body.gmail ?? "").trim().toLowerCase();
        if (!gmail || gmail.length > 150 || !/^[^\s@]+@gmail\.com$/.test(gmail)) {
            return res.status(400).json({ success: false, message: "Enter a Gmail address that ends in @gmail.com." });
        }
        if (await gmailTaken(gmail, req.user.user_id)) {
            return res.status(409).json({ success: false, message: "This Gmail is already used by another account." });
        }
        let challenge = await findChallenge(req.body.challenge);
        if (challenge && challenge.user_id !== req.user.user_id) challenge = null;
        // Waiting applies to the same address; a corrected one goes at once
        // (the per-login and per-15-minute limits still count it).
        if (challenge && challenge.gmail === gmail && challenge.last_sent_at && Number(challenge.seconds_since_send) < resendWaitSeconds) return waitBeforeResend(res, challenge);
        if (!challenge && await codesBlocked(req.user.user_id)) return blockedAnswer(res);
        challenge ??= await newChallenge(req.user.user_id, Boolean(req.user.rm));
        await sendSignInCode(challenge, { confirmGmail: gmail });
        res.json({
            success: true,
            message: "Code sent.",
            data: { challenge: challenge.challenge_id, sent_to: maskEmail(gmail), expires_minutes: codeLifetimeMinutes, resend_after: resendWaitSeconds }
        });
    } catch (error) {
        if (sendProblem(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Gmail step send error:", error);
        res.status(500).json({ success: false, message: "Unable to send code." });
    }
}

// POST /auth/gmail/verify  body: { challenge, code }
// The right code saves the Gmail; the next step follows, or the portal opens.
export async function verifyGmailStepCode(req, res) {
    try {
        if (!(await mayAddGmail(req))) return notAvailable(res);
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge || challenge.user_id !== req.user.user_id || !challenge.gmail) return challengeExpired(res);
        const problem = await wrongCode(challenge, req.body.code);
        if (problem) return res.status(problem.status).json(problem.body);
        if (await gmailTaken(challenge.gmail, req.user.user_id)) {
            return res.status(409).json({ success: false, message: "This Gmail is already used by another account." });
        }
        await pool.query("UPDATE users SET recovery_email = ? WHERE user_id = ?", [challenge.gmail, req.user.user_id]);
        await pool.query("DELETE FROM sign_in_challenges WHERE challenge_id = ?", [challenge.challenge_id]);
        await logActivity(req, "Personal Gmail added", `${req.user.username} • ${maskEmail(challenge.gmail)}`, "Security");
        if (req.user.pending) return await advanceLogin(req, res);
        // From My Profile: the person is told in School Mail, as for any change.
        await notifyBySchoolMail(req.user.user_id, schoolMailNotices.gmailChanged(maskEmail(challenge.gmail)));
        res.json({ success: true, message: "Gmail saved.", data: { gmail: maskEmail(challenge.gmail) } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Gmail step verify error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// POST /auth/gmail/later: "Set up later" on the Gmail step. The login goes on
// without it, later logins do not ask again, and My Profile offers it.
export async function setUpGmailLater(req, res) {
    try {
        if (!req.user.pending || req.user.step !== "gmail") return notAvailable(res);
        await pool.query(
            `INSERT INTO user_profiles (user_id, gmail_skipped_at) VALUES (?, NOW())
             ON DUPLICATE KEY UPDATE gmail_skipped_at = COALESCE(gmail_skipped_at, NOW())`,
            [req.user.user_id]
        );
        await logActivity(req, "Personal Gmail set up later", req.user.username, "Security");
        return await advanceLogin(req, res);
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Gmail set up later error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// GET /auth/gmail: My Profile's "Personal Gmail": the one saved (masked), and
// whether one can be added here (a mail service is set up).
export async function getGmailStatus(req, res) {
    try {
        const [[row]] = await pool.query("SELECT recovery_email FROM users WHERE user_id = ?", [req.user.user_id]);
        res.json({ success: true, data: { gmail: row?.recovery_email ? maskEmail(row.recovery_email) : null, available: gmailAvailable() } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Gmail status error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}


// What this login still has to do before the portal opens, read from the
// account itself every time (never from the page or the token): change a
// temporary password, agree to the Privacy Notice and Terms of Use, link an
// authenticator app, add a Gmail. The authenticator step is the same test the
// password step makes: no app linked, and no code that could be delivered
// instead. The Gmail step follows a linked app: an account with the app but
// no personal Gmail is asked for one, so "Use another method" can send a code
// to it ("Send to your registered email"). It needs a mail service set up.
async function loginRequirements(userId, role, superAdmin) {
    const [[profile]] = await pool.query(
        "SELECT must_change_password, privacy_version, gmail_skipped_at FROM user_profiles WHERE user_id = ?",
        [userId]
    );
    // "Set up later" was chosen once: the Gmail is added in My Profile instead.
    const gmailLater = Boolean(profile?.gmail_skipped_at);
    const requirements = {
        mustChangePassword: Boolean(profile?.must_change_password),
        mustAcceptPrivacy: profile?.privacy_version !== privacyVersion,
        mustLinkAuthenticator: false,
        mustAddGmail: false,
        // Whether "Add your Gmail" comes in this login at all, now or once
        // the app is linked: the first-login step trail shows only the
        // steps this account will really get.
        willAddGmail: false,
    };
    // Admins and the Super Admin log in with the password alone
    // (utils/adminLogin.js), and OTP_CHANNEL=off asks nobody for a code:
    // neither has an authenticator app to link.
    if (!passwordOnly(role, superAdmin)) {
        const channel = await getOtpChannel();
        if (channel !== "off") {
            const { hints } = await otpMethodsFor(userId, channel);
            // The app is required on every channel, not only on
            // OTP_CHANNEL=authenticator: a text code alone (sms, demo) let a
            // new account in with just a mobile number and a new password.
            // There is no way around linking it: no "Set up later" and no
            // text or email code instead of the app on the link screen.
            if (!hints.app) requirements.mustLinkAuthenticator = true;
            requirements.mustAddGmail = hints.app && !hints.gmail && gmailAvailable() && !gmailLater;
            requirements.willAddGmail = (hints.app || requirements.mustLinkAuthenticator) && !hints.gmail && gmailAvailable() && !gmailLater;
        }
    }
    return requirements;
}

// The account as the login pages read it, plus which step is open.
async function loginAnswer(user, { superAdmin, requirements, step }) {
    return {
        user_id: user.user_id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        username: user.username,
        role: user.role,
        isOwner: superAdmin,
        pendingStep: step,
        mustChangePassword: requirements.mustChangePassword,
        mustAcceptPrivacy: requirements.mustAcceptPrivacy,
        mustLinkAuthenticator: requirements.mustLinkAuthenticator,
        mustAddGmail: requirements.mustAddGmail,
        willAddGmail: requirements.willAddGmail,
    };
}

// A login with a step still open: a pending token in its own short-lived
// cookie (utils/pendingLogin.js) and nothing more. No session, no Login
// Activity entry, no "last login": the portal has not opened. A refresh asks
// GET /auth/pending and comes back to this same step.
async function pendingAnswer(res, user, remember, { superAdmin, requirements, step, method, extra = null }) {
    const token = issuePendingToken({ ...user, m: method }, { step, remember });
    setPendingCookie(res, token, pendingLifetimeMs);
    return res.status(200).json({
        success: true,
        message: "Password accepted.",
        data: {
            ...extra,
            pending: true,
            step,
            expires_minutes: pendingLifetimeMinutes,
            user: await loginAnswer(user, { superAdmin, requirements, step })
        }
    });
}

// Every step is done: the session starts and the portal opens. This is the
// only place a full session is issued, and where the login is recorded.
async function openPortal(res, user, remember, { superAdmin, requirements, method, extra = null }) {
    const ip = requestIp(res.req);
    const device = describeDevice(res.req.headers["user-agent"]);
    const [[profile]] = await pool.query(
        "SELECT last_login_device FROM user_profiles WHERE user_id = ?",
        [user.user_id]
    );
    await pool.query(
        `INSERT INTO user_profiles (user_id, last_login_at, last_login_ip, last_login_device)
         VALUES (?, NOW(), ?, ?)
         ON DUPLICATE KEY UPDATE last_login_at = NOW(), last_login_ip = VALUES(last_login_ip), last_login_device = VALUES(last_login_device)`,
        [user.user_id, ip, device]
    );
    const admin = user.role === "admin";
    // An admin on a device never used for their logins before.
    let newDevice = false;
    if (admin && !superAdmin) {
        const [[seen]] = await pool.query(
            "SELECT COUNT(*) AS logins FROM activity_logs WHERE actor_id = ? AND action IN ('Logged in', 'Admin logged in') AND device <=> ?",
            [user.user_id, device]
        );
        newDevice = Number(seen.logins) === 0;
    }
    await logActivity(res.req, superAdmin ? "Super Admin logged in" : admin ? "Admin logged in" : "Logged in", `${user.first_name} ${user.last_name} (${user.username})`, "Security", user.user_id);
    await recordLogin(res.req, { userId: user.user_id, role: loginRole(user.role, superAdmin), result: "success", method });
    // A login from another kind of device than last time (not the first
    // login); for an admin, a new device; for the Super Admin, every login.
    const previousDevice = profile?.last_login_device;
    if (superAdmin || newDevice || (previousDevice && device && previousDevice !== device)) {
        await notifyBySchoolMail(user.user_id, schoolMailNotices.newLogin(device, ip));
    }

    // The token goes in an httpOnly cookie (utils/session.js), never to
    // the page's scripts. Setting it drops the pending cookie.
    await startSession(res, user, remember);

    return res.status(200).json({
        success: true,
        message: "Logged in.",
        data: { ...extra, user: await loginAnswer(user, { superAdmin, requirements, step: null }) }
    });
}

// The password (and the login code, where one is asked) are done. Either a
// step is still open — then only a pending token goes out — or the portal
// opens. method: how the login was proven, for Login Activity.
async function finishSignIn(res, user, remember, { method = "password" } = {}) {
    const superAdmin = await isSuperAdmin(user.user_id);
    const requirements = await loginRequirements(user.user_id, user.role, superAdmin);
    const step = pendingStep(requirements);
    if (step) return await pendingAnswer(res, user, remember, { superAdmin, requirements, step, method });
    return await openPortal(res, user, remember, { superAdmin, requirements, method });
}

// A step has just been completed, with the pending token on the request
// (req.user). What is left is read from the account again, so finishing one
// step can never open the portal while another is still required.
export async function advanceLogin(req, res, { method = null, extra = null } = {}) {
    const [[user]] = await pool.query(
        "SELECT user_id, first_name, last_name, email, username, role FROM users WHERE user_id = ?",
        [req.user.user_id]
    );
    const remember = Boolean(req.user.rm);
    const superAdmin = await isSuperAdmin(user.user_id);
    const requirements = await loginRequirements(user.user_id, user.role, superAdmin);
    const step = pendingStep(requirements);
    const how = method ?? req.user.m ?? "password";
    if (step) return await pendingAnswer(res, user, remember, { superAdmin, requirements, step, method: how, extra });
    return await openPortal(res, user, remember, { superAdmin, requirements, method: how, extra });
}

// GET /auth/pending: which login step is open, for a page that was refreshed
// or opened again. Answers 401 (middleware/auth.middleware.js) when the
// pending token has expired or the login is finished, so the page returns to
// the login screen rather than guessing from what the browser saved.
export async function getPendingLogin(req, res) {
    try {
        if (!req.user.pending) {
            return res.status(401).json({ success: false, code: "PENDING_LOGIN", message: "Finish logging in first." });
        }
        const [[user]] = await pool.query(
            "SELECT user_id, first_name, last_name, email, username, role FROM users WHERE user_id = ?",
            [req.user.user_id]
        );
        if (!user) return res.status(401).json({ success: false, code: "PENDING_LOGIN", message: "Finish logging in first." });
        const superAdmin = await isSuperAdmin(user.user_id);
        const requirements = await loginRequirements(user.user_id, user.role, superAdmin);
        const step = pendingStep(requirements);
        // Nothing left to do, yet no session: the step was finished
        // elsewhere. The pending token is spent; log in again.
        if (!step) {
            clearPendingCookie(res);
            return res.status(401).json({ success: false, code: "PENDING_LOGIN", message: messages.sessionExpired });
        }
        res.json({
            success: true,
            data: {
                pending: true,
                step,
                expires_minutes: pendingLifetimeMinutes,
                user: await loginAnswer(user, { superAdmin, requirements, step })
            }
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Pending login error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// The same message for a wrong password and an unknown account, so it does
// not reveal which emails and usernames have accounts. Both lock after
// loginMaxTries tries (middleware/rateLimit.js).
const wrongLoginMessage = "Incorrect username or password.";
function wrongPasswordMessage(triesLeft, lockMinutes = loginLockMinutes) {
    if (triesLeft !== null && triesLeft !== undefined && triesLeft <= 0) {
        return `Too many attempts. Try again in ${lockMinutes} minutes.`;
    }
    return wrongLoginMessage;
}

// POST /auth/login: every account except the Super Admin.
// POST /auth/owner-login: only the Super Admin (the hidden "System owner
// login" pop-up). On the wrong one, even the right password gets the
// wrong-password answer and counts toward the same lock, so neither page
// reveals that the account or the other login exists.
export const login = (req, res) => loginWith(req, res, { ownerForm: false });
export const ownerLogin = (req, res) => loginWith(req, res, { ownerForm: true });

async function loginWith(req, res, { ownerForm }) {
    try {
        // Accept username, email, or a generic identifier field from the frontend
        const { username, email, identifier, password } = req.body;
        
        const rawLogin = (identifier || username || email || "").toString().trim().toLowerCase();
        const rawPassword = (password || "").toString();

        // Check required fields
        if (!rawLogin || !rawPassword) {
            return res.status(400).json({
                success: false,
                message: "Email/username and password are required."
            });
        }

        // Find user by username OR email (case-insensitive search)
        const [users] = await pool.query(
            `SELECT
                user_id,
                first_name,
                last_name,
                email,
                username,
                password,
                role,
                status
             FROM users
             WHERE LOWER(username) = ? OR LOWER(email) = ?`,
            [rawLogin, rawLogin]
        );

        // User does not exist. Still check a password against a hash, so an
        // unknown username takes as long as a wrong password (the response
        // time does not reveal which usernames exist).
        if (users.length === 0) {
            await bcrypt.compare(rawPassword, unknownUserHash).catch(() => false);
            recordFailedLogin();
            // "Unknown account" with the typed name: Login Activity only.
            await recordLogin(req, { typedUsername: rawLogin, result: "failed", reason: "wrong_password", method: "password" });
            const triesLeft = await req.recordLoginFailure?.(null);
            return res.status(401).json({
                success: false,
                message: wrongPasswordMessage(triesLeft)
            });
        }

        const user = users[0];
        if (await req.loginLocked?.(user.user_id)) {
            await recordLogin(req, { userId: user.user_id, result: "failed", reason: "locked", method: "password" });
            return;
        }

        // Every stored password is a bcrypt hash, and it must match exactly
        // (spaces count as characters).
        const passwordMatch = await bcrypt.compare(rawPassword, user.password).catch(() => false);

        const superAdmin = await isSuperAdmin(user.user_id);
        const wrongForm = ownerForm !== superAdmin;
        if (!passwordMatch || wrongForm) {
            recordFailedLogin();
            await recordLogin(req, { userId: user.user_id, role: loginRole(user.role, superAdmin), result: "failed", reason: "wrong_password", method: "password" });
            const triesLeft = await req.recordLoginFailure?.(user.user_id);
            // The longer lock only from the pop-up: on the normal form the
            // Super Admin is locked and answered like any other account.
            const ownerLock = superAdmin && ownerForm;
            const lockMinutes = ownerLock ? superAdminLockMinutes : loginLockMinutes;
            // Shown to the admin in Reports & Logs (Security), with IP and device.
            if (user.role === "admin") await logActivity(req, superAdmin ? "Super Admin login failed" : "Admin login failed", `${user.first_name} ${user.last_name} (${user.username})`, "Security");
            if (triesLeft === 0) {
                if (ownerLock) await req.extendLoginLock?.(user.user_id, superAdminLockMinutes);
                await logActivity(req, "Account locked after 5 wrong passwords", `${user.first_name} ${user.last_name} (${user.username})`, "Security");
                await notifyBySchoolMail(user.user_id, schoolMailNotices.accountLocked(lockMinutes));
            }
            // The Super Admin's right password on the normal form (adviser's
            // choice): no message at all; the page only clears the password.
            // It still counts toward the lock and is in Login Activity, and
            // once locked the lock message shows like for anyone.
            if (passwordMatch && superAdmin && !ownerForm && triesLeft !== 0) {
                return res.status(401).json({ success: false, code: "NO_MESSAGE" });
            }
            return res.status(401).json({
                success: false,
                message: wrongPasswordMessage(triesLeft, lockMinutes)
            });
        }

        // Only someone with the right password learns the account is inactive.
        if (user.status !== "active") {
            await recordLogin(req, { userId: user.user_id, role: loginRole(user.role, superAdmin), result: "failed", reason: "inactive", method: "password" });
            return res.status(403).json({
                success: false,
                code: "ACCOUNT_ARCHIVED",
                message: "Account archived. Contact your school administrator."
            });
        }

        // A temporary password not used within its days: only an admin reset helps.
        const [[temporary]] = await pool.query(
            `SELECT must_change_password = 1 AND password_updated_at < NOW() - INTERVAL ${temporaryPasswordDays} DAY AS expired
             FROM user_profiles WHERE user_id = ?`,
            [user.user_id]
        );
        if (temporary?.expired) {
            await recordLogin(req, { userId: user.user_id, role: loginRole(user.role, superAdmin), result: "failed", reason: "inactive", method: "password" });
            await logActivity(req, "Temporary password expired", `${user.first_name} ${user.last_name} (${user.username})`, "Security");
            return res.status(403).json({
                success: false,
                code: "TEMPORARY_PASSWORD_EXPIRED",
                message: "Temporary password expired. Contact your school administrator."
            });
        }

        // A Super Admin or admin password from before the 12-character rule
        // (or a temporary one): it works this time, then must be changed
        // before the portal opens.
        if (user.role === "admin" && passwordProblem(rawPassword, { minLength: ownerMinLength })) {
            await pool.query("UPDATE user_profiles SET must_change_password = 1 WHERE user_id = ?", [user.user_id]);
        }

        // A new login in this browser replaces the one before it. Left in
        // place, an older session (an admin, say) would answer for this
        // login's code step, its first-login steps and its pages: codes
        // checked against the wrong account, "Access denied." on pages.
        clearSessionCookie(res);

        // Right password: the second step follows OTP_CHANNEL.
        const remember = req.body.remember === true;
        const channel = await getOtpChannel();
        if (channel === "off" || passwordOnly(user.role, superAdmin)) {
            return await finishSignIn(res, user, remember);
        }
        const available = await otpMethodsFor(user.user_id, channel);
        const { hints } = available;
        if ((channel === "authenticator" && !hints.app) || (!hints.app && !hints.sms && !hints.email && !hints.gmail && !smsAvailable(channel))) {
            // No app yet (new accounts and older ones): link one now, before
            // the portal, or "Use another method" (a text or email code, or
            // "Set up later"). finishSignIn finds the same thing and hands
            // out a pending token for the setup, never a session.
            return await finishSignIn(res, user, remember);
        }
        if (await isTrustedDevice(req, user.user_id)) return await finishSignIn(res, user, remember);
        return await startCodeStep(res, user, remember, channel);

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: messages.connection
        });
    }
}

// CHANGE OWN PASSWORD
// After an admin reset with "change required", the user may set a new password
// without the temporary one; otherwise the current password must be confirmed.
export async function changePassword(req, res) {
    try {
        const userId = req.user.user_id;
        const { current_password, new_password } = req.body;

        const problem = passwordProblem(new_password, { minLength: minLengthFor({ role: req.user.role, is_owner: await isSuperAdmin(userId) }) });
        if (problem) {
            return res.status(400).json({ success: false, message: problem });
        }

        const [users] = await pool.query(
            `SELECT u.password, COALESCE(p.must_change_password, 0) AS must_change_password
             FROM users u
             LEFT JOIN user_profiles p ON p.user_id = u.user_id
             WHERE u.user_id = ?`,
            [userId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        if (!users[0].must_change_password) {
            const matches = await bcrypt.compare(current_password || "", users[0].password).catch(() => false);
            if (!matches) {
                return res.status(401).json({
                    success: false,
                    message: "Incorrect current password."
                });
            }
        }

        const hashedPassword = await bcrypt.hash(new_password, 10);

        await pool.query("UPDATE users SET password = ? WHERE user_id = ?", [hashedPassword, userId]);
        // Older logins (other devices, a stolen token) stop working; this one
        // continues with the fresh token returned below.
        await pool.query(
            `INSERT INTO user_profiles (user_id, must_change_password, password_updated_at, tokens_valid_after)
             VALUES (?, 0, NOW(), NOW())
             ON DUPLICATE KEY UPDATE must_change_password = 0, password_updated_at = NOW(), tokens_valid_after = NOW()`,
            [userId]
        );
        await forgetTrustedDevices(userId);
        await notifyBySchoolMail(userId, schoolMailNotices.passwordChanged());

        // During a login (a temporary password): this step is done, so the
        // next one follows, or the portal opens. Nothing here can open it
        // while another step is still required.
        if (req.user.pending) {
            if (req.body.remember === true) req.user.rm = true;
            return await advanceLogin(req, res);
        }

        // Changing it from inside the portal: older logins stop working, so
        // this one gets a fresh session. Keep "remember me" as it was.
        await startSession(res, req.user, req.body.remember === true);

        return res.status(200).json({
            success: true,
            data: {},
            message: "Password changed."
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Change password error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to change password."
        });
    }
}


const meSelect = `
    SELECT
        u.user_id,
        u.first_name,
        u.last_name,
        u.email,
        u.username,
        u.role,
        p.class_name,
        IF(u.role = 'student', p.lrn, NULL) AS lrn,
        p.assignment,
        p.contact_number,
        p.office_hours,
        p.bio,
        p.avatar,
        p.pending_avatar,
        p.pending_avatar_at,
        p.avatar_review_note
    FROM users u
    LEFT JOIN user_profiles p ON p.user_id = u.user_id
    WHERE u.user_id = ?`;

// Largest profile photo accepted, as a data URL (about 2 MB of image data).
const maxAvatarLength = 3 * 1024 * 1024;


// GET MY PROFILE
export async function getMe(req, res) {
    try {
        const [users] = await pool.query(meSelect, [req.user.user_id]);

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.status(200).json({
            success: true,
            data: users[0]
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load profile."
        });
    }
}


// UPDATE MY PROFILE (contact details; name, email, role and the ID photo stay
// admin-managed). Students' and teachers' ID photos are added by the school
// administrator in User Management; only an admin changes their own here.
export async function updateMe(req, res) {
    try {
        const { contact_number, office_hours, bio, avatar } = req.body;
        if (avatar !== undefined && req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "ID photo is managed by the administrator."
            });
        }

        // Photos only: no SVG, which can carry scripts.
        if (avatar && (typeof avatar !== "string" || !/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(avatar) || avatar.length > maxAvatarLength)) {
            return res.status(400).json({
                success: false,
                message: "Photo must be PNG, JPG, GIF or WebP, max 2 MB."
            });
        }

        // The contact number receives login and recovery codes: a real
        // Philippine mobile number, saved as 09XXXXXXXXX. Students' contact
        // details are kept by the administrator (User Management).
        let phone;
        if (contact_number !== undefined) {
            if (req.user.role === "student") {
                return res.status(403).json({ success: false, message: "Contact number is managed by the administrator." });
            }
            phone = normalizePhone(contact_number);
            if (!phone) {
                return res.status(400).json({ success: false, message: "Invalid mobile number." });
            }
        }

        const [[before]] = await pool.query("SELECT contact_number FROM user_profiles WHERE user_id = ?", [req.user.user_id]);
        const mobileChanged = phone !== undefined && phone !== (before?.contact_number ?? null);

        // Only the fields sent are changed (e.g. a photo-only save keeps the contact number).
        const changes = { contact_number: phone, office_hours, bio };
        const columns = Object.keys(changes).filter((key) => changes[key] !== undefined);

        if (columns.length === 0 && avatar === undefined) {
            return res.status(400).json({
                success: false,
                message: "Nothing to update."
            });
        }

        if (columns.length > 0) {
            await pool.query(
                `INSERT INTO user_profiles (user_id, ${columns.join(", ")})
                 VALUES (?, ${columns.map(() => "?").join(", ")})
                 ON DUPLICATE KEY UPDATE ${columns.map((column) => `${column} = VALUES(${column})`).join(", ")}`,
                [req.user.user_id, ...columns.map((column) => changes[column] || null)]
            );
        }

        if (avatar !== undefined) {
            if (!avatar) {
                // Removing the photo (and any request waiting) needs no approval.
                await pool.query(
                    `INSERT INTO user_profiles (user_id, avatar) VALUES (?, NULL)
                     ON DUPLICATE KEY UPDATE avatar = NULL, pending_avatar = NULL, pending_avatar_at = NULL`,
                    [req.user.user_id]
                );
            } else if (req.user.role === "admin") {
                await pool.query(
                    `INSERT INTO user_profiles (user_id, avatar) VALUES (?, ?)
                     ON DUPLICATE KEY UPDATE avatar = VALUES(avatar)`,
                    [req.user.user_id, avatar]
                );
            }
        }

        const [users] = await pool.query(meSelect, [req.user.user_id]);


        if (mobileChanged) await notifyBySchoolMail(req.user.user_id, schoolMailNotices.mobileChanged(phoneHint(phone)));
        return res.status(200).json({
            success: true,
            message: "Profile saved.",
            data: users[0]
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Update profile error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to save profile."
        });
    }
}


// LOG OUT: cancels this login token on the server.
export async function logout(req, res) {
    try {
        if (req.user.jti && req.user.exp) {
            await pool.query(
                "INSERT IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)",
                [req.user.jti, new Date(req.user.exp * 1000)]
            );
            await endSessionRecord(req.user.jti, "logout");
        }
        // Cancelled tokens only matter until they would have expired anyway.
        await pool.query("DELETE FROM revoked_tokens WHERE expires_at < NOW()");
        clearSessionCookie(res);
        res.status(200).json({ success: true, message: "Logged out." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Logout error:", error);
        res.status(500).json({ success: false, message: "Failed to log out." });
    }
}

// GET /auth/privacy (public): the notice version and how long records are
// kept, for the Privacy Notice page.
export function getPrivacyInfo(req, res) {
    res.json({ success: true, data: { version: privacyVersion, retention } });
}

// POST /auth/privacy/accept  body: { agree: true }
// "I have read and agree to the Privacy Notice and Terms of Use": records
// when and which version.
export async function acceptPrivacy(req, res) {
    try {
        if (req.body.agree !== true) {
            return res.status(400).json({ success: false, message: "Agreement is required." });
        }
        await pool.query(
            `INSERT INTO user_profiles (user_id, privacy_accepted_at, privacy_version) VALUES (?, NOW(), ?)
             ON DUPLICATE KEY UPDATE privacy_accepted_at = NOW(), privacy_version = VALUES(privacy_version)`,
            [req.user.user_id, privacyVersion]
        );
        await logActivity(req, "Privacy Notice accepted", `${req.user.username} (version ${privacyVersion})`, "Security");
        // During a login: the next step, or the portal.
        if (req.user.pending) return await advanceLogin(req, res);
        res.json({ success: true, message: "Agreement saved.", data: { version: privacyVersion } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Accept privacy error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}
