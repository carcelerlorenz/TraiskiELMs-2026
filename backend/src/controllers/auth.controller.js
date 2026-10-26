import pool from "../config/database.js";
import { passwordProblem } from "../utils/passwordRules.js";
import { logActivity } from "../utils/activityLog.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { recordFailedLogin } from "../utils/usageMonitor.js";
import { loginLockMinutes } from "../middleware/rateLimit.js";
import { describeDevice, requestIp } from "../utils/device.js";
import { clearSessionCookie, deviceCookieName, readCookie, setDeviceCookie, setSessionCookie } from "../utils/session.js";
import { demoCodeAllowed, normalizePhone, phoneHint, sendSms, smsDemoMode, SmsError } from "../utils/sms.js";
import { emailEnabled, EmailError, sendEmail } from "../utils/email.js";
import { loginCodeEmail } from "../utils/emailTemplates.js";
import { codeEmailProblem } from "./user.controller.js";

// A real bcrypt hash of a random value, compared when the username does not exist.
const unknownUserHash = bcrypt.hashSync(crypto.randomUUID(), 10);

// A login token valid for one day. Its id (jti) lets sign-out cancel it.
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

// Signs the user in on this device. A student may be logged in on one device
// at a time: the newest login becomes the only valid one, which signs out
// any older device (auth.middleware.js).
async function startSession(res, user, remember) {
    const token = issueToken(user);
    if (user.role === "student") {
        await pool.query(
            `INSERT INTO user_profiles (user_id, current_session_jti) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE current_session_jti = VALUES(current_session_jti)`,
            [user.user_id, jwt.decode(token).jti]
        );
    }
    setSessionCookie(res, token, remember);
}

// SIGN_IN_CODES in .env: "sms" (the default) texts a code after the password;
// "off" signs in with the password alone.
const signInCodesOn = (process.env.SIGN_IN_CODES ?? "sms").toLowerCase() !== "off";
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
// Demo mode (no SMS service) shows the code on the login page, but never on
// a real server.
const codeLifetimeMinutes = 5;
const challengeLifetimeMinutes = 15;
const maxCodeAttempts = 5;
const maxSendsPerChallenge = 4;
const maxSendsPerUserPer15Minutes = 8;
const resendWaitSeconds = 60;

const hashCode = (challengeId, code) => crypto.createHash("sha256").update(`${challengeId}:${code}`).digest("hex");

// Sends a fresh 6-digit code for this login by text ({ phone }) or email
// ({ email }). Throws a SendLimit error when too many codes went out recently
// (each SMS costs money).
class SendLimit extends Error {}
async function sendSignInCode(challenge, { phone = null, email = null }) {
    const [[recent]] = await pool.query(
        `SELECT COALESCE(SUM(sends), 0) AS sends FROM sign_in_challenges
         WHERE user_id = ? AND created_at > NOW() - INTERVAL 15 MINUTE`,
        [challenge.user_id]
    );
    if (Number(recent.sends) >= maxSendsPerUserPer15Minutes || challenge.sends >= maxSendsPerChallenge) {
        throw new SendLimit("Too many codes were requested. Please wait 15 minutes and try again.");
    }
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    await pool.query(
        `UPDATE sign_in_challenges
         SET phone = ?, code_hash = ?, code_expires_at = NOW() + INTERVAL ${codeLifetimeMinutes} MINUTE,
             attempts = 0, sends = sends + 1, last_sent_at = NOW()
         WHERE challenge_id = ?`,
        [phone, hashCode(challenge.challenge_id, code), challenge.challenge_id]
    );
    const text = `${code} is your TraiSki login code. It expires in ${codeLifetimeMinutes} minutes. Do not share it with anyone.`;
    if (email) {
        const message = loginCodeEmail(code, codeLifetimeMinutes);
        await sendEmail(email, message.subject, message.text, { html: message.html, attachments: message.attachments });
    } else {
        await sendSms(phone, text);
    }
    return code;
}

// A code that could not go out: too many sends, or the SMS/email service failed.
function sendProblem(res, error) {
    if (error instanceof SendLimit) return res.status(429).json({ success: false, message: error.message });
    if (error instanceof SmsError || error instanceof EmailError) {
        console.error(error.message);
        const what = error instanceof EmailError ? "email" : "text message";
        return res.status(502).json({ success: false, message: `Could not send the ${what}. Please try again later.` });
    }
    return null;
}

// "ju•••@gmail.com"
const emailHint = (email) => {
    const [name, domain] = email.split("@");
    return `${name.slice(0, 2)}•••@${domain}`;
};

// Where emailed codes go: the account's "email for login codes" (the school
// email it logs in with may not receive mail). Null when not set.
async function accountEmail(userId) {
    if (!emailEnabled) return null;
    const [[profile]] = await pool.query("SELECT code_email FROM user_profiles WHERE user_id = ?", [userId]);
    return profile?.code_email || null;
}

// The ways this account can get a code, for "Other ways to get your code":
// its saved mobile number and its email for login codes (hints only).
async function codeWays(userId) {
    const [[profile]] = await pool.query("SELECT contact_number FROM user_profiles WHERE user_id = ?", [userId]);
    const phone = normalizePhone(profile?.contact_number);
    const email = await accountEmail(userId);
    return { text: phone ? phoneHint(phone) : null, email: email ? emailHint(email) : null };
}

// What the login page needs for the code step. In demo mode (no SMS
// service configured) the code itself is included so it can be shown.
// `req` decides whether a demo code may be shown (utils/sms.js demoCodeAllowed).
function codeStepResponse(req, challenge, phone, code, email = null, ways = null) {
    const showDemoCode = !email && demoCodeAllowed(req);
    return {
        ways,
        two_step: true,
        challenge: challenge.challenge_id,
        method: email ? "email" : "sms",
        needs_phone: !phone && !email,
        phone_hint: phone ? phoneHint(phone) : null,
        email_hint: email ? emailHint(email) : null,
        resend_after: phone || email ? resendWaitSeconds : 0,
        trust_days: trustDays,
        demo: !email && smsDemoMode,
        ...(showDemoCode && code ? { demo_code: code } : {})
    };
}

async function startSignInChallenge(res, user, remember) {
    await pool.query("DELETE FROM sign_in_challenges WHERE created_at < NOW() - INTERVAL 1 DAY");
    const challenge = { challenge_id: crypto.randomUUID(), user_id: user.user_id, sends: 0 };
    await pool.query(
        "INSERT INTO sign_in_challenges (challenge_id, user_id, remember) VALUES (?, ?, ?)",
        [challenge.challenge_id, user.user_id, remember ? 1 : 0]
    );
    const [[profile]] = await pool.query("SELECT contact_number FROM user_profiles WHERE user_id = ?", [user.user_id]);
    let phone = normalizePhone(profile?.contact_number);
    const ways = await codeWays(user.user_id);

    // A text to the saved number first; email when there is no number.
    // "Other ways to get your code" switches (sendSignInCodeBy).
    let email = phone ? null : await accountEmail(user.user_id);
    let code = null;
    if (phone || email) {
        try {
            code = await sendSignInCode(challenge, phone ? { phone } : { email });
        } catch (error) {
            // The text did not go out: email it instead when the account has one.
            email = error instanceof SmsError ? await accountEmail(user.user_id) : null;
            try {
                if (!email) throw error;
                code = await sendSignInCode(challenge, { email });
                phone = null;
            } catch (finalError) {
                if (sendProblem(res, finalError)) return;
                throw finalError;
            }
        }
    }
    return res.status(200).json({
        success: true,
        message: phone ? `We sent a code to ${phoneHint(phone)}.` : email ? `We emailed a code to ${emailHint(email)}.` : "Add your mobile number to finish logging in.",
        data: codeStepResponse(res.req, challenge, phone, code, email, ways)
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
    res.status(410).json({ success: false, code: "CHALLENGE_EXPIRED", message: "Session expired. Please log in again." });

// A user without a mobile number enters one during login; the code sent to
// it proves the number is theirs before it is saved. body: { challenge, phone }
export async function setSignInPhone(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge) return challengeExpired(res);
        if (challenge.phone && !challenge.new_phone) {
            return res.status(400).json({ success: false, message: "Code already sent to your saved number." });
        }
        const phone = normalizePhone(req.body.phone);
        if (!phone) {
            return res.status(400).json({ success: false, message: "Invalid mobile number." });
        }
        if (challenge.phone && Number(challenge.seconds_since_send) < resendWaitSeconds) {
            return res.status(429).json({ success: false, message: `Please wait ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds before requesting a new code.` });
        }
        await pool.query("UPDATE sign_in_challenges SET new_phone = 1 WHERE challenge_id = ?", [challenge.challenge_id]);
        const code = await sendSignInCode(challenge, { phone });
        res.json({ success: true, message: `We sent a code to ${phoneHint(phone)}.`, data: codeStepResponse(req, challenge, phone, code, null, await codeWays(challenge.user_id)) });
    } catch (error) {
        if (sendProblem(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Login phone error:", error);
        res.status(500).json({ success: false, message: "The code could not be sent. Please try again." });
    }
}

const waitBeforeResend = (res, challenge) =>
    res.status(429).json({ success: false, message: `Please wait ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds before requesting a new code.` });

// "Other ways to get your code": sends it by text or email instead. body: { challenge, method: "sms" | "email" }
export async function sendSignInCodeBy(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge) return challengeExpired(res);
        // No wait here, so switching works at once; sendSignInCode still
        // limits how many codes go out.
        const ways = await codeWays(challenge.user_id);
        if (req.body.method === "email") {
            const email = await accountEmail(challenge.user_id);
            if (!email) return res.status(400).json({ success: false, message: "No email set up for login codes." });
            const code = await sendSignInCode(challenge, { email });
            return res.json({ success: true, message: `We emailed a code to ${emailHint(email)}.`, data: codeStepResponse(req, challenge, null, code, email, ways) });
        }
        const [[profile]] = await pool.query("SELECT contact_number FROM user_profiles WHERE user_id = ?", [challenge.user_id]);
        const phone = normalizePhone(profile?.contact_number);
        if (!phone) {
            return res.json({ success: true, message: "No mobile number saved.", data: codeStepResponse(req, challenge, null, null, null, ways) });
        }
        const code = await sendSignInCode(challenge, { phone });
        res.json({ success: true, message: `We sent a code to ${phoneHint(phone)}.`, data: codeStepResponse(req, challenge, phone, code, null, ways) });
    } catch (error) {
        if (sendProblem(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Send login code error:", error);
        res.status(500).json({ success: false, message: "The code could not be sent. Please try again." });
    }
}

// Sends the code again (after a short wait), the same way. body: { challenge, method }
export async function resendSignInCode(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge) return challengeExpired(res);
        if (Number(challenge.seconds_since_send) < resendWaitSeconds) return waitBeforeResend(res, challenge);
        if (req.body.method === "email") {
            const email = await accountEmail(challenge.user_id);
            if (!email) return res.status(400).json({ success: false, message: "No email set up for login codes." });
            const code = await sendSignInCode(challenge, { email });
            return res.json({ success: true, message: `We emailed a new code to ${emailHint(email)}.`, data: codeStepResponse(req, challenge, null, code, email, await codeWays(challenge.user_id)) });
        }
        if (!challenge.phone) return res.status(400).json({ success: false, message: "No mobile number saved." });
        const code = await sendSignInCode(challenge, { phone: challenge.phone });
        res.json({ success: true, message: `We sent a new code to ${phoneHint(challenge.phone)}.`, data: codeStepResponse(req, challenge, challenge.phone, code, null, await codeWays(challenge.user_id)) });
    } catch (error) {
        if (sendProblem(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Resend login code error:", error);
        res.status(500).json({ success: false, message: "The code could not be sent. Please try again." });
    }
}

// Second step: the right code finishes logging in. body: { challenge, code }
export async function verifySignInCode(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge || !challenge.code_hash) return challengeExpired(res);
        if (challenge.attempts >= maxCodeAttempts) {
            return res.status(429).json({ success: false, message: "Too many incorrect codes. Request a new code." });
        }
        if (challenge.code_expired) {
            return res.status(400).json({ success: false, code: "CODE_EXPIRED", message: "Code expired. Request a new code." });
        }
        const code = String(req.body.code ?? "").replace(/\s/g, "");
        const given = Buffer.from(hashCode(challenge.challenge_id, code));
        const expected = Buffer.from(challenge.code_hash);
        if (!/^\d{6}$/.test(code) || !crypto.timingSafeEqual(given, expected)) {
            await pool.query("UPDATE sign_in_challenges SET attempts = attempts + 1 WHERE challenge_id = ?", [challenge.challenge_id]);
            const left = maxCodeAttempts - challenge.attempts - 1;
            return res.status(401).json({
                success: false,
                message: left > 0 ? `Incorrect code. ${left} ${left === 1 ? "attempt" : "attempts"} left.` : "Too many incorrect codes. Request a new code."
            });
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
        }
        const [[user]] = await pool.query(
            "SELECT user_id, first_name, last_name, email, username, role FROM users WHERE user_id = ?",
            [challenge.user_id]
        );
        // Only when the person ticked "Remember this device" (not on a shared computer).
        if (req.body.remember_device === true) await trustThisDevice(res, user.user_id);
        return await finishSignIn(res, user, Boolean(challenge.remember));
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Verify login code error:", error);
        res.status(500).json({ success: false, message: "Something went wrong. Please try again later." });
    }
}

// Signs the user in on this device and answers with their account.
async function finishSignIn(res, user, remember) {
    const [profiles] = await pool.query(
        "SELECT must_change_password, is_owner FROM user_profiles WHERE user_id = ?",
        [user.user_id]
    );
    const mustChangePassword = Boolean(profiles[0]?.must_change_password);

    const ip = requestIp(res.req);
    const device = describeDevice(res.req.headers["user-agent"]);
    await pool.query(
        `INSERT INTO user_profiles (user_id, last_login_at, last_login_ip, last_login_device)
         VALUES (?, NOW(), ?, ?)
         ON DUPLICATE KEY UPDATE last_login_at = NOW(), last_login_ip = VALUES(last_login_ip), last_login_device = VALUES(last_login_device)`,
        [user.user_id, ip, device]
    );
    await logActivity(res.req, "Logged in", `${user.first_name} ${user.last_name} (${user.username})`, "Security", user.user_id);

    // The token goes in an httpOnly cookie (utils/session.js), never to
    // the page's scripts.
    await startSession(res, user, remember);

    return res.status(200).json({
        success: true,
        message: "Login successful.",
        data: {
            user: {
                user_id: user.user_id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                username: user.username,
                role: user.role,
                isOwner: Boolean(profiles[0]?.is_owner),
                mustChangePassword
            }
        }
    });
}

// The same message for a wrong password and an unknown account, so it does
// not reveal which emails and usernames have accounts. Both lock after
// loginMaxTries tries (middleware/rateLimit.js).
const wrongLoginMessage = "Incorrect email/username or password. Please try again.";
function wrongPasswordMessage(triesLeft) {
    if (triesLeft !== null && triesLeft !== undefined && triesLeft <= 0) {
        return `Too many failed attempts. Please try again in ${loginLockMinutes} minutes.`;
    }
    return wrongLoginMessage;
}

export async function login(req, res) {
    try {
        // Accept username, email, or a generic identifier field from the frontend
        const { username, email, identifier, password } = req.body;
        
        const rawLogin = (identifier || username || email || "").toString().trim().toLowerCase();
        const rawPassword = (password || "").toString();

        // Check required fields
        if (!rawLogin || !rawPassword) {
            return res.status(400).json({
                success: false,
                message: "Please enter your email/username and password."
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
            const triesLeft = await req.recordLoginFailure?.(null);
            return res.status(401).json({
                success: false,
                message: wrongPasswordMessage(triesLeft)
            });
        }

        const user = users[0];
        if (await req.loginLocked?.(user.user_id)) return;

        // Every stored password is a bcrypt hash, and it must match exactly
        // (spaces count as characters).
        const passwordMatch = await bcrypt.compare(rawPassword, user.password).catch(() => false);

        if (!passwordMatch) {
            recordFailedLogin();
            const triesLeft = await req.recordLoginFailure?.(user.user_id);
            // Shown to the admin in Reports & Logs (Security).
            if (triesLeft === 0) await logActivity(req, "Account locked after 5 wrong passwords", `${user.first_name} ${user.last_name} (${user.username})`, "Security");
            return res.status(401).json({
                success: false,
                message: wrongPasswordMessage(triesLeft)
            });
        }

        // Only someone with the right password learns the account is inactive.
        if (user.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive. Please contact your school administrator."
            });
        }

        // Right password: the second step is a code texted to the user's
        // mobile number (finished in verifySignInCode), unless login codes
        // are turned off in .env (SIGN_IN_CODES=off).
        if (!signInCodesOn || await isTrustedDevice(req, user.user_id)) {
            return await finishSignIn(res, user, req.body.remember === true);
        }
        return await startSignInChallenge(res, user, req.body.remember === true);

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong. Please try again later."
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

        const problem = passwordProblem(new_password);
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
                    message: "Current password is incorrect."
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
        // Keep "remember me" as it was: a cookie with an expiry was remembered.
        await startSession(res, req.user, req.body.remember === true);

        return res.status(200).json({
            success: true,
            data: {},
            message: "Password changed successfully."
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
        p.code_email,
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
            message: "Failed to load your profile."
        });
    }
}


// UPDATE MY PROFILE (contact details; name, email, role and the ID photo stay
// admin-managed). Students' and teachers' ID photos are added by the school
// administrator in User Management; only an admin changes their own here.
export async function updateMe(req, res) {
    try {
        const { contact_number, code_email, office_hours, bio, avatar } = req.body;
        if (avatar !== undefined && req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Your ID photo is added by the school's TraiSki administrator."
            });
        }

        // Photos only: no SVG, which can carry scripts.
        if (avatar && (typeof avatar !== "string" || !/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(avatar) || avatar.length > maxAvatarLength)) {
            return res.status(400).json({
                success: false,
                message: "Profile photo must be a PNG, JPG, GIF or WebP image smaller than 2 MB."
            });
        }

        // The contact number receives login and recovery codes: a real
        // Philippine mobile number, saved as 09XXXXXXXXX. Students' contact
        // details are kept by the administrator (User Management).
        let phone;
        if (contact_number !== undefined) {
            if (req.user.role === "student") {
                return res.status(403).json({ success: false, message: "Your contact number is kept by your school's TraiSki administrator." });
            }
            phone = normalizePhone(contact_number);
            if (!phone) {
                return res.status(400).json({ success: false, message: "Enter your mobile number: +63 and 10 digits starting with 9 (like +63 917 123 4567)." });
            }
        }

        let codeEmail;
        if (code_email !== undefined) {
            if (req.user.role === "student") {
                return res.status(403).json({ success: false, message: "Your contact details are kept by your school's TraiSki administrator." });
            }
            codeEmail = String(code_email ?? "").trim().toLowerCase();
            if (codeEmail && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(codeEmail) || codeEmail.length > 100)) {
                return res.status(400).json({ success: false, message: "Enter a valid email for login codes, like name@gmail.com." });
            }
            const taken = await codeEmailProblem(codeEmail, req.user.user_id);
            if (taken) return res.status(400).json({ success: false, message: taken });
        }

        // Only the fields sent are changed (e.g. a photo-only save keeps the contact number).
        const changes = { contact_number: phone, code_email: codeEmail, office_hours, bio };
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
            message: "Failed to save your profile."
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


