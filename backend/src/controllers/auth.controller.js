import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { recordFailedLogin } from "../utils/usageMonitor.js";
import { clearSessionCookie, deviceCookieName, readCookie, setDeviceCookie, setSessionCookie } from "../utils/session.js";
import { logActivity } from "../utils/activityLog.js";
import { notifyUsers } from "../utils/notify.js";
import { normalizePhone, phoneHint, sendSms, smsDemoMode } from "../utils/sms.js";

// A real bcrypt hash of a random value, compared when the username does not exist.
const unknownUserHash = bcrypt.hashSync(crypto.randomUUID(), 10);

// A sign-in token valid for one day. Its id (jti) lets sign-out cancel it.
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

// Signs the user in on this device. A student may be signed in on one device
// at a time: the newest sign-in becomes the only valid one, which signs out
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
// SIGN_IN_TRUST_DAYS in .env: after a correct code, skip the code on that
// device for this many days (0, the default, asks on every sign-in). Fewer
// codes means fewer paid SMS.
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
// Demo mode (no SMS service) shows the code on the sign-in page, but never on
// a real server.
const showDemoCode = smsDemoMode && process.env.NODE_ENV !== "production";
const codeLifetimeMinutes = 5;
const challengeLifetimeMinutes = 15;
const maxCodeAttempts = 5;
const maxSendsPerChallenge = 4;
const maxSendsPerUserPer15Minutes = 8;
const resendWaitSeconds = 60;

const hashCode = (challengeId, code) => crypto.createHash("sha256").update(`${challengeId}:${code}`).digest("hex");

// Sends a fresh 6-digit code for this sign-in. Throws a SendLimit error when
// too many codes went out recently (each SMS costs money).
class SendLimit extends Error {}
async function sendSignInCode(challenge, phone) {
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
    await sendSms(phone, `${code} is your TraiSki sign-in code. It expires in ${codeLifetimeMinutes} minutes. Do not share it with anyone.`);
    return code;
}

// What the sign-in page needs for the code step. In demo mode (no SMS
// service configured) the code itself is included so it can be shown.
function codeStepResponse(challenge, phone, code) {
    return {
        two_step: true,
        challenge: challenge.challenge_id,
        needs_phone: !phone,
        phone_hint: phone ? phoneHint(phone) : null,
        resend_after: phone ? resendWaitSeconds : 0,
        demo: showDemoCode,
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
    const phone = normalizePhone(profile?.contact_number);
    let code = null;
    if (phone) {
        try {
            code = await sendSignInCode(challenge, phone);
        } catch (error) {
            if (error instanceof SendLimit) return res.status(429).json({ success: false, message: error.message });
            throw error;
        }
    }
    return res.status(200).json({
        success: true,
        message: phone ? `We sent a code to ${phoneHint(phone)}.` : "Add your mobile number to finish signing in.",
        data: codeStepResponse(challenge, phone, code)
    });
}

// The sign-in waiting for its code, if it is still open.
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
    res.status(410).json({ success: false, code: "CHALLENGE_EXPIRED", message: "This sign-in expired. Please sign in again." });

// A user without a mobile number enters one during sign-in; the code sent to
// it proves the number is theirs before it is saved. body: { challenge, phone }
export async function setSignInPhone(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge) return challengeExpired(res);
        if (challenge.phone && !challenge.new_phone) {
            return res.status(400).json({ success: false, message: "A code was already sent to your saved number." });
        }
        const phone = normalizePhone(req.body.phone);
        if (!phone) {
            return res.status(400).json({ success: false, message: "Enter a Philippine mobile number, like 09171234567." });
        }
        if (challenge.phone && Number(challenge.seconds_since_send) < resendWaitSeconds) {
            return res.status(429).json({ success: false, message: `Please wait ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds before asking for another code.` });
        }
        await pool.query("UPDATE sign_in_challenges SET new_phone = 1 WHERE challenge_id = ?", [challenge.challenge_id]);
        const code = await sendSignInCode(challenge, phone);
        res.json({ success: true, message: `We sent a code to ${phoneHint(phone)}.`, data: codeStepResponse(challenge, phone, code) });
    } catch (error) {
        if (error instanceof SendLimit) return res.status(429).json({ success: false, message: error.message });
        if (dbErrorResponse(res, error)) return;
        console.error("Sign-in phone error:", error);
        res.status(500).json({ success: false, message: "The code could not be sent. Please try again." });
    }
}

// Sends the code again (after a short wait). body: { challenge }
export async function resendSignInCode(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge) return challengeExpired(res);
        if (!challenge.phone) return res.status(400).json({ success: false, message: "Enter your mobile number first." });
        if (Number(challenge.seconds_since_send) < resendWaitSeconds) {
            return res.status(429).json({ success: false, message: `Please wait ${resendWaitSeconds - Number(challenge.seconds_since_send)} seconds before asking for another code.` });
        }
        const code = await sendSignInCode(challenge, challenge.phone);
        res.json({ success: true, message: `We sent a new code to ${phoneHint(challenge.phone)}.`, data: codeStepResponse(challenge, challenge.phone, code) });
    } catch (error) {
        if (error instanceof SendLimit) return res.status(429).json({ success: false, message: error.message });
        if (dbErrorResponse(res, error)) return;
        console.error("Resend sign-in code error:", error);
        res.status(500).json({ success: false, message: "The code could not be sent. Please try again." });
    }
}

// Second step: the right code finishes signing in. body: { challenge, code }
export async function verifySignInCode(req, res) {
    try {
        const challenge = await findChallenge(req.body.challenge);
        if (!challenge || !challenge.code_hash) return challengeExpired(res);
        if (challenge.attempts >= maxCodeAttempts) {
            return res.status(429).json({ success: false, message: "Too many wrong codes. Ask for a new code." });
        }
        if (challenge.code_expired) {
            return res.status(400).json({ success: false, code: "CODE_EXPIRED", message: "This code expired. Ask for a new code." });
        }
        const code = String(req.body.code ?? "").replace(/\s/g, "");
        const given = Buffer.from(hashCode(challenge.challenge_id, code));
        const expected = Buffer.from(challenge.code_hash);
        if (!/^\d{6}$/.test(code) || !crypto.timingSafeEqual(given, expected)) {
            await pool.query("UPDATE sign_in_challenges SET attempts = attempts + 1 WHERE challenge_id = ?", [challenge.challenge_id]);
            const left = maxCodeAttempts - challenge.attempts - 1;
            return res.status(401).json({
                success: false,
                message: left > 0 ? `That code is not right. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many wrong codes. Ask for a new code."
            });
        }

        // The code is used up; a number entered during this sign-in is now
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
        await trustThisDevice(res, user.user_id);
        return await finishSignIn(res, user, Boolean(challenge.remember));
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Verify sign-in code error:", error);
        res.status(500).json({ success: false, message: "Could not finish signing in. Please try again." });
    }
}

// Signs the user in on this device and answers with their account.
async function finishSignIn(res, user, remember) {
    const [profiles] = await pool.query(
        "SELECT must_change_password FROM user_profiles WHERE user_id = ?",
        [user.user_id]
    );
    const mustChangePassword = Boolean(profiles[0]?.must_change_password);

    await pool.query(
        `INSERT INTO user_profiles (user_id, last_login_at)
         VALUES (?, NOW())
         ON DUPLICATE KEY UPDATE last_login_at = NOW()`,
        [user.user_id]
    );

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
                mustChangePassword
            }
        }
    });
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
                message: "Username/Email and password are required."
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
            await req.recordLoginFailure?.();
            return res.status(401).json({
                success: false,
                message: "Incorrect email/username or password."
            });
        }

        const user = users[0];

        // Every stored password is a bcrypt hash. (A plain-text fallback used to
        // accept the stored hash itself as a password; it was removed.)
        const passwordMatch = await bcrypt.compare(rawPassword, user.password).catch(() => false);

        if (!passwordMatch) {
            recordFailedLogin();
            await req.recordLoginFailure?.();
            return res.status(401).json({
                success: false,
                message: "Incorrect email/username or password."
            });
        }

        // Only someone with the right password learns the account is inactive.
        if (user.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive. Please contact the school administrator."
            });
        }

        // Right password: the second step is a code texted to the user's
        // mobile number (finished in verifySignInCode), unless sign-in codes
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
            message: "Login failed due to a server error."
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

        if (!new_password || new_password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 8 characters."
            });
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
        // Older sign-ins (other devices, a stolen token) stop working; this one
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


// UPDATE MY PROFILE (contact details and photo; name, email and role stay admin-managed)
// A new photo from a student or teacher waits for an administrator's approval;
// until then everyone keeps seeing the current one. Removing a photo is instant.
export async function updateMe(req, res) {
    try {
        const { contact_number, office_hours, bio, avatar } = req.body;

        // Photos only: no SVG, which can carry scripts.
        if (avatar && (typeof avatar !== "string" || !/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(avatar) || avatar.length > maxAvatarLength)) {
            return res.status(400).json({
                success: false,
                message: "Profile photo must be a PNG, JPG, GIF or WebP image smaller than 2 MB."
            });
        }

        // Only the fields sent are changed (e.g. a photo-only save keeps the contact number).
        const changes = { contact_number, office_hours, bio };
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

        let photoSent = false;
        if (avatar !== undefined) {
            const [[current]] = await pool.query(
                "SELECT avatar, pending_avatar FROM user_profiles WHERE user_id = ?",
                [req.user.user_id]
            );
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
            } else if (avatar !== current?.avatar && avatar !== current?.pending_avatar) {
                await pool.query(
                    `INSERT INTO user_profiles (user_id, pending_avatar, pending_avatar_at) VALUES (?, ?, NOW())
                     ON DUPLICATE KEY UPDATE pending_avatar = VALUES(pending_avatar), pending_avatar_at = NOW(), avatar_review_note = NULL`,
                    [req.user.user_id, avatar]
                );
                photoSent = true;
            }
        }

        const [users] = await pool.query(meSelect, [req.user.user_id]);

        if (photoSent) {
            const me = users[0];
            const target = `${me.first_name} ${me.last_name} (${me.username})`;
            await logActivity(req, "Profile photo sent for approval", target, "Accounts");
            const [admins] = await pool.query("SELECT user_id FROM users WHERE role = 'admin' AND status = 'active'");
            await notifyUsers(admins.map((admin) => admin.user_id), {
                title: "Profile photo to review",
                message: `${target}, ${me.role}, sent a new profile photo. Review it in User Management.`,
                category: "Account",
                page: "User Management"
            });
        }

        return res.status(200).json({
            success: true,
            message: photoSent ? "Your new photo was sent to an administrator for approval." : "Profile saved.",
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


// SIGN OUT: cancels this sign-in token on the server.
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
        res.status(200).json({ success: true, message: "Signed out." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Logout error:", error);
        res.status(500).json({ success: false, message: "Failed to sign out." });
    }
}


// FORGOT PASSWORD: body { identifier }. There is no email server, so the
// school's administrators are notified and reset the password in User
// Management. The answer is the same whether or not the account exists, so
// it cannot be used to find out which usernames are real.
export async function requestPasswordReset(req, res) {
    const identifier = String(req.body.identifier ?? "").trim().toLowerCase().slice(0, 200);
    const answer = {
        success: true,
        message: "If this account exists, the school administrator has been told. Ask them for a new temporary password."
    };
    if (!identifier) {
        return res.status(400).json({ success: false, message: "Enter your username or email." });
    }

    try {
        const [[user]] = await pool.query(
            "SELECT user_id, first_name, last_name, username, role, status FROM users WHERE LOWER(username) = ? OR LOWER(email) = ?",
            [identifier, identifier]
        );
        if (!user || user.status !== "active") return res.status(200).json(answer);

        // One request an hour per account is enough.
        const target = `${user.first_name} ${user.last_name} (${user.username})`;
        const [[recent]] = await pool.query(
            "SELECT 1 AS found FROM activity_logs WHERE action = 'Password reset requested' AND target = ? AND created_at > NOW() - INTERVAL 1 HOUR",
            [target]
        );
        if (!recent) {
            await logActivity(req, "Password reset requested", target, "Accounts");
            const [admins] = await pool.query("SELECT user_id FROM users WHERE role = 'admin' AND status = 'active'");
            await notifyUsers(admins.map((admin) => admin.user_id), {
                title: "Password reset request",
                message: `${target}, ${user.role}, asked for a password reset. Reset it in User Management.`,
                category: "Account",
                page: "User Management"
            });
        }
        res.status(200).json(answer);
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Password reset request error:", error);
        res.status(500).json({ success: false, message: "The request could not be sent. Please try again." });
    }
}
