import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { recordFailedLogin } from "../utils/usageMonitor.js";
import { clearSessionCookie, setSessionCookie } from "../utils/session.js";
import { logActivity } from "../utils/activityLog.js";
import { notifyUsers } from "../utils/notify.js";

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
        await startSession(res, user, req.body.remember === true);

        // Send successful response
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
