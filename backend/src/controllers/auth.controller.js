import pool from "../config/database.js";
import { minLengthFor, ownerMinLength, passwordProblem } from "../utils/passwordRules.js";
import { logActivity } from "../utils/activityLog.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { recordFailedLogin } from "../utils/usageMonitor.js";
import { loginLockMinutes } from "../middleware/rateLimit.js";
import { describeDevice, requestIp } from "../utils/device.js";
import { clearSessionCookie, deviceCookieName, oneSessionOnly, readCookie, setDeviceCookie, setSessionCookie } from "../utils/session.js";
import { demoCodeAllowed, normalizePhone, phoneHint, sendSms, smsDemoMode, SmsError } from "../utils/sms.js";
import { messages } from "../utils/messages.js";
import { notifyBySchoolMail, schoolMailNotices } from "../utils/schoolMail.js";
import { getOtpChannel, smsAllowed } from "../utils/otpChannel.js";
import { backupCodesLeft, looksLikeBackupCode, useBackupCode } from "../utils/backupCodes.js";
import { matchingStep } from "../utils/totp.js";
import { setupGrace } from "../utils/authenticatorGrace.js";
import { passwordOnly } from "../utils/adminLogin.js";

// A real bcrypt hash of a random value, compared when the username does not exist.
const unknownUserHash = bcrypt.hashSync(crypto.randomUUID(), 10);

// A login token valid for one day. Its id (jti) lets sign-out cancel it.
// link: the person must link an authenticator app first; until then the
// server allows only the setup (auth.middleware.js). rm: "Remember me", kept
// for the full session that follows.
export function issueToken(user, { link = false, remember = false } = {}) {
    return jwt.sign(
        {
            user_id: user.user_id,
            username: user.username,
            email: user.email,
            role: user.role,
            ...(link ? { link: true, rm: remember } : {})
        },
        process.env.JWT_SECRET,
        { expiresIn: "1d", jwtid: crypto.randomUUID() }
    );
}

// Signs the user in on this device. With SINGLE_SESSION (utils/session.js)
// an account is logged in on one device at a time: the newest login becomes
// the only valid one, which signs out any older device (auth.middleware.js).
async function startSession(res, user, remember, { link = false } = {}) {
    const token = issueToken(user, { link, remember });
    if (oneSessionOnly(user.role)) {
        await pool.query(
            `INSERT INTO user_profiles (user_id, current_session_jti) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE current_session_jti = VALUES(current_session_jti)`,
            [user.user_id, jwt.decode(token).jti]
        );
    }
    setSessionCookie(res, token, remember);
}

// After the authenticator app is linked: the full session replaces the setup-only one.
export async function finishAuthenticatorLink(res, tokenUser) {
    await startSession(res, tokenUser, Boolean(tokenUser.rm));
}

// The second step after the password follows OTP_CHANNEL (utils/otpChannel.js)
// for students and teachers. The Super Admin (System Owner) and admins log in
// with the password alone (utils/adminLogin.js), decided here after the
// password is checked; nothing the page sends can change it.
// Instead: a 12-character password, a lock after 5 wrong passwords (15
// minutes for the Super Admin), an audit log entry for every login and failed
// login, a School Mail notice for a new device (the Super Admin: every
// login), and one session per account (SINGLE_SESSION).
const superAdminLockMinutes = 15;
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
// Demo mode (no SMS service) shows the code on the login page, but never on
// a real server.
const codeLifetimeMinutes = 5;
const challengeLifetimeMinutes = 15;
const maxCodeAttempts = 5;
const maxSendsPerChallenge = 4;
const maxSendsPerUserPer15Minutes = 8;
const resendWaitSeconds = 60;

const hashCode = (challengeId, code) => crypto.createHash("sha256").update(`${challengeId}:${code}`).digest("hex");

// Sends a fresh 6-digit code for this login by text. Throws a SendLimit
// error when too many codes went out recently (each SMS costs money).
class SendLimit extends Error {}
async function sendSignInCode(challenge, phone) {
    const [[recent]] = await pool.query(
        `SELECT COALESCE(SUM(sends), 0) AS sends FROM sign_in_challenges
         WHERE user_id = ? AND created_at > NOW() - INTERVAL 15 MINUTE`,
        [challenge.user_id]
    );
    if (Number(recent.sends) >= maxSendsPerUserPer15Minutes || challenge.sends >= maxSendsPerChallenge) {
        throw new SendLimit("Too many attempts. Try again in 15 minutes.");
    }
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    await pool.query(
        `UPDATE sign_in_challenges
         SET phone = ?, code_hash = ?, code_expires_at = NOW() + INTERVAL ${codeLifetimeMinutes} MINUTE,
             attempts = 0, sends = sends + 1, last_sent_at = NOW()
         WHERE challenge_id = ?`,
        [phone, hashCode(challenge.challenge_id, code), challenge.challenge_id]
    );
    if (await getOtpChannel() === "demo") {
        console.log(`[demo] Login code for ${phoneHint(phone)}: ${code}`);
    } else {
        await sendSms(phone, `${code} is your TraiSki login code. It expires in ${codeLifetimeMinutes} minutes. Do not share it with anyone.`);
    }
    return code;
}

// A code that could not go out: too many sends, or the SMS service failed.
function sendProblem(res, error) {
    if (error instanceof SendLimit) return res.status(429).json({ success: false, message: error.message });
    if (error instanceof SmsError) {
        console.error(error.message);
        return res.status(502).json({ success: false, message: "Unable to send text message." });
    }
    return null;
}

// The ways this account can get a code, for "Other ways to get your code":
// its saved mobile number (hint only) and a linked authenticator app.
async function codeWays(userId) {
    const [[profile]] = await pool.query("SELECT contact_number, totp_secret FROM user_profiles WHERE user_id = ?", [userId]);
    const phone = normalizePhone(profile?.contact_number);
    return { text: phone ? phoneHint(phone) : null, app: Boolean(profile?.totp_secret) };
}

// What the login page needs for the code step. In demo mode (no SMS
// service configured) the code itself is included so it can be shown.
// `req` decides whether a demo code may be shown (utils/sms.js demoCodeAllowed).
async function codeStepResponse(req, challenge, phone, code, ways = null) {
    const demoChannel = await getOtpChannel() === "demo";
    const showCode = demoChannel ? process.env.NODE_ENV !== "production" : demoCodeAllowed(req);
    return {
        ways,
        two_step: true,
        challenge: challenge.challenge_id,
        method: "sms",
        needs_phone: !phone,
        phone_hint: phone ? phoneHint(phone) : null,
        resend_after: phone ? resendWaitSeconds : 0,
        trust_days: trustDays,
        demo: smsDemoMode || demoChannel,
        ...(showCode && code ? { demo_code: code } : {})
    };
}

// The code step with an authenticator app: nothing is sent; the person types
// the app's code (or a backup code).
async function startAppChallenge(res, user, remember) {
    await pool.query("DELETE FROM sign_in_challenges WHERE created_at < NOW() - INTERVAL 1 DAY");
    const challengeId = crypto.randomUUID();
    await pool.query(
        "INSERT INTO sign_in_challenges (challenge_id, user_id, remember) VALUES (?, ?, ?)",
        [challengeId, user.user_id, remember ? 1 : 0]
    );
    return res.status(200).json({
        success: true,
        message: "Enter the code from your authenticator app.",
        data: {
            two_step: true,
            challenge: challengeId,
            method: "app",
            backup_codes_left: await backupCodesLeft(user.user_id),
            ways: { text: null, app: true },
            trust_days: trustDays
        }
    });
}

async function startSignInChallenge(res, user, remember) {
    await pool.query("DELETE FROM sign_in_challenges WHERE created_at < NOW() - INTERVAL 1 DAY");
    const challenge = { challenge_id: crypto.randomUUID(), user_id: user.user_id, sends: 0 };
    await pool.query(
        "INSERT INTO sign_in_challenges (challenge_id, user_id, remember) VALUES (?, ?, ?)",
        [challenge.challenge_id, user.user_id, remember ? 1 : 0]
    );
    const [[profile]] = await pool.query("SELECT contact_number FROM user_profiles WHERE user_id = ?", [user.user_id]);
    const phone = normalizePhone(profile?.contact_number);

    let code = null;
    if (phone) {
        try {
            code = await sendSignInCode(challenge, phone);
        } catch (error) {
            if (sendProblem(res, error)) return;
            throw error;
        }
    }
    return res.status(200).json({
        success: true,
        message: phone ? "Code sent." : "No mobile number saved.",
        data: await codeStepResponse(res.req, challenge, phone, code, await codeWays(user.user_id))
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

// A user without a mobile number enters one during login; the code sent to
// it proves the number is theirs before it is saved. body: { challenge, phone }
export async function setSignInPhone(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge) return challengeExpired(res);
        if (!smsAllowed(await getOtpChannel())) return res.status(400).json({ success: false, message: "Not available." });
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
        const code = await sendSignInCode(challenge, phone);
        res.json({ success: true, message: "Code sent.", data: await codeStepResponse(req, challenge, phone, code, await codeWays(challenge.user_id)) });
    } catch (error) {
        if (sendProblem(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Login phone error:", error);
        res.status(500).json({ success: false, message: "Unable to send code." });
    }
}

const waitBeforeResend = (res, challenge) =>
    res.status(429).json({ success: false, message: `Try again in ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds.` });

// "Other ways to get your code" > Text: sends the code to the saved number.
// body: { challenge }
export async function sendSignInCodeBy(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge) return challengeExpired(res);
        if (!smsAllowed(await getOtpChannel())) return res.status(400).json({ success: false, message: "Not available." });
        // No wait here, so it works at once; sendSignInCode still limits how
        // many codes go out.
        const ways = await codeWays(challenge.user_id);
        const [[profile]] = await pool.query("SELECT contact_number FROM user_profiles WHERE user_id = ?", [challenge.user_id]);
        const phone = normalizePhone(profile?.contact_number);
        if (!phone) {
            return res.json({ success: true, message: "No mobile number saved.", data: await codeStepResponse(req, challenge, null, null, ways) });
        }
        const code = await sendSignInCode(challenge, phone);
        res.json({ success: true, message: "Code sent.", data: await codeStepResponse(req, challenge, phone, code, ways) });
    } catch (error) {
        if (sendProblem(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Send login code error:", error);
        res.status(500).json({ success: false, message: "Unable to send code." });
    }
}

// Sends the code again (after a short wait). body: { challenge }
export async function resendSignInCode(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge) return challengeExpired(res);
        if (!smsAllowed(await getOtpChannel())) return res.status(400).json({ success: false, message: "Not available." });
        if (Number(challenge.seconds_since_send) < resendWaitSeconds) return waitBeforeResend(res, challenge);
        if (!challenge.phone) return res.status(400).json({ success: false, message: "No mobile number saved." });
        const code = await sendSignInCode(challenge, challenge.phone);
        res.json({ success: true, message: "Code sent.", data: await codeStepResponse(req, challenge, challenge.phone, code, await codeWays(challenge.user_id)) });
    } catch (error) {
        if (sendProblem(res, error)) return;
        if (dbErrorResponse(res, error)) return;
        console.error("Resend login code error:", error);
        res.status(500).json({ success: false, message: "Unable to send code." });
    }
}

// Second step: the right code finishes logging in. body: { challenge, code }
export async function verifySignInCode(req, res) {
    try {
        if (req.body.method === "app") return await verifyAppSignIn(req, res);
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge || !challenge.code_hash) return challengeExpired(res);
        if (challenge.attempts >= maxCodeAttempts) {
            return res.status(429).json({ success: false, message: "Too many attempts. Request a new code." });
        }
        if (challenge.code_expired) {
            return res.status(400).json({ success: false, code: "CODE_EXPIRED", message: "Code expired." });
        }
        const code = String(req.body.code ?? "").replace(/\s/g, "");
        const given = Buffer.from(hashCode(challenge.challenge_id, code));
        const expected = Buffer.from(challenge.code_hash);
        if (!/^\d{6}$/.test(code) || !crypto.timingSafeEqual(given, expected)) {
            await pool.query("UPDATE sign_in_challenges SET attempts = attempts + 1 WHERE challenge_id = ?", [challenge.challenge_id]);
            const left = maxCodeAttempts - challenge.attempts - 1;
            return res.status(401).json({
                success: false,
                message: left > 0 ? `Incorrect code. ${left} ${left === 1 ? "attempt" : "attempts"} remaining.` : "Too many attempts. Request a new code."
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
            await notifyBySchoolMail(challenge.user_id, schoolMailNotices.mobileChanged(phoneHint(challenge.phone)));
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
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// The code from the authenticator app, or a backup code, finishes logging in.
// body: { challenge, code, method: "app", remember_device }
async function verifyAppSignIn(req, res) {
    const challenge = await findChallenge(req.body.challenge);
    if (!challenge) return challengeExpired(res);
    if (challenge.attempts >= maxCodeAttempts) {
        return res.status(429).json({ success: false, message: "Too many attempts. Log in again." });
    }
    const [[profile]] = await pool.query("SELECT totp_secret, totp_last_step FROM user_profiles WHERE user_id = ?", [challenge.user_id]);
    if (!profile?.totp_secret) return res.status(400).json({ success: false, message: "Not available." });
    const code = String(req.body.code ?? "").trim();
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
        await pool.query("UPDATE sign_in_challenges SET attempts = attempts + 1 WHERE challenge_id = ?", [challenge.challenge_id]);
        const left = maxCodeAttempts - challenge.attempts - 1;
        return res.status(401).json({
            success: false,
            message: left > 0 ? `Incorrect code. ${left} ${left === 1 ? "attempt" : "attempts"} remaining.` : "Too many attempts. Log in again."
        });
    }
    await pool.query("DELETE FROM sign_in_challenges WHERE challenge_id = ?", [challenge.challenge_id]);
    const [[user]] = await pool.query("SELECT user_id, first_name, last_name, email, username, role FROM users WHERE user_id = ?", [challenge.user_id]);
    if (req.body.remember_device === true) await trustThisDevice(res, user.user_id);
    return await finishSignIn(res, user, Boolean(challenge.remember));
}

// Signs the user in on this device and answers with their account.
// link: the account must link an authenticator app before anything else.
async function finishSignIn(res, user, remember, { link = false } = {}) {
    const [profiles] = await pool.query(
        "SELECT must_change_password, is_owner, last_login_device FROM user_profiles WHERE user_id = ?",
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
    const superAdmin = Boolean(profiles[0]?.is_owner);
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
    // A login from another kind of device than last time (not the first
    // login); for an admin, a new device; for the Super Admin, every login.
    const previousDevice = profiles[0]?.last_login_device;
    if (superAdmin || newDevice || (previousDevice && device && previousDevice !== device)) {
        await notifyBySchoolMail(user.user_id, schoolMailNotices.newLogin(device, ip));
    }

    // The token goes in an httpOnly cookie (utils/session.js), never to
    // the page's scripts.
    await startSession(res, user, remember, { link });

    return res.status(200).json({
        success: true,
        message: "Logged in.",
        data: {
            user: {
                user_id: user.user_id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                username: user.username,
                role: user.role,
                isOwner: Boolean(profiles[0]?.is_owner),
                mustChangePassword,
                mustLinkAuthenticator: link,
                // "Set up later" left (null when the app does not have to be linked now).
                authenticatorGrace: link ? await setupGrace(user.user_id) : null
            }
        }
    });
}

// The same message for a wrong password and an unknown account, so it does
// not reveal which emails and usernames have accounts. Both lock after
// loginMaxTries tries (middleware/rateLimit.js).
const wrongLoginMessage = "Incorrect email/username or password.";
function wrongPasswordMessage(triesLeft, lockMinutes = loginLockMinutes) {
    if (triesLeft !== null && triesLeft !== undefined && triesLeft <= 0) {
        return `Too many attempts. Try again in ${lockMinutes} minutes.`;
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

        const superAdmin = await isSuperAdmin(user.user_id);
        // The hidden "System owner login" form (owner_only) is only a shortcut:
        // any other account gets exactly the wrong-password answer, and it
        // counts as a wrong try. The normal form accepts the Super Admin too.
        const notOwnerOnOwnerForm = req.body.owner_only === true && !superAdmin;
        if (!passwordMatch || notOwnerOnOwnerForm) {
            recordFailedLogin();
            const triesLeft = await req.recordLoginFailure?.(user.user_id);
            const lockMinutes = superAdmin ? superAdminLockMinutes : loginLockMinutes;
            // Shown to the admin in Reports & Logs (Security), with IP and device.
            if (user.role === "admin") await logActivity(req, superAdmin ? "Super Admin login failed" : "Admin login failed", `${user.first_name} ${user.last_name} (${user.username})`, "Security");
            if (triesLeft === 0) {
                if (superAdmin) await req.extendLoginLock?.(user.user_id, superAdminLockMinutes);
                await logActivity(req, "Account locked after 5 wrong passwords", `${user.first_name} ${user.last_name} (${user.username})`, "Security");
                await notifyBySchoolMail(user.user_id, schoolMailNotices.accountLocked(lockMinutes));
            }
            return res.status(401).json({
                success: false,
                message: wrongPasswordMessage(triesLeft, lockMinutes)
            });
        }

        // Only someone with the right password learns the account is inactive.
        if (user.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Account inactive."
            });
        }

        // A Super Admin or admin password from before the 12-character rule
        // (or a temporary one): it works this time, then must be changed
        // before the portal opens.
        if (user.role === "admin" && passwordProblem(rawPassword, { minLength: ownerMinLength })) {
            await pool.query("UPDATE user_profiles SET must_change_password = 1 WHERE user_id = ?", [user.user_id]);
        }

        // Right password: the second step follows OTP_CHANNEL.
        const remember = req.body.remember === true;
        const channel = await getOtpChannel();
        if (channel === "off" || passwordOnly(user.role, superAdmin)) {
            return await finishSignIn(res, user, remember);
        }
        const [[security]] = await pool.query("SELECT totp_secret FROM user_profiles WHERE user_id = ?", [user.user_id]);
        if (channel === "authenticator" && !security?.totp_secret) {
            // No app yet (new accounts and older ones): link one now, before the portal.
            return await finishSignIn(res, user, remember, { link: true });
        }
        if (await isTrustedDevice(req, user.user_id)) return await finishSignIn(res, user, remember);
        if (channel === "authenticator") return await startAppChallenge(res, user, remember);
        return await startSignInChallenge(res, user, remember);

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
        // Keep "remember me" as it was: a cookie with an expiry was remembered.
        await startSession(res, req.user, req.body.remember === true, { link: Boolean(req.user.link) });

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


