import pool from "../config/database.js";
import { messages } from "../utils/messages.js";

// The System Owner (super admin): an admin account with user_profiles.is_owner.
export async function isOwner(userId) {
    const [[row]] = await pool.query("SELECT is_owner FROM user_profiles WHERE user_id = ?", [userId]);
    return Boolean(row?.is_owner);
}

// Administrator accounts can only be created or changed by the System Owner;
// other admins manage students and teachers.
export async function protectAdminAccounts(req, res, next) {
    try {
        if (await isOwner(req.user.user_id)) return next();
        const makesAdmin = req.body?.role === "admin";
        let target = null;
        if (req.params.id) {
            [[target]] = await pool.query(
                `SELECT u.role, COALESCE(p.is_owner, 0) AS is_owner
                 FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id
                 WHERE u.user_id = ?`,
                [req.params.id]
            );
        }
        if (makesAdmin || target?.role === "admin" || target?.is_owner) {
            const own = req.params.id && Number(req.params.id) === Number(req.user.user_id);
            return res.status(403).json({
                success: false,
                message: own
                    ? "Your own administrator account is managed by the System Owner. Ask them for changes."
                    : "Only the System Owner can manage administrator accounts."
            });
        }
        next();
    } catch (error) {
        console.error("Owner check error:", error);
        res.status(500).json({ success: false, message: "Failed to check permissions." });
    }
}

// Pages and actions for the System Owner alone (system settings, billing).
export async function requireOwner(req, res, next) {
    try {
        if (await isOwner(req.user.user_id)) return next();
        res.status(403).json({ success: false, message: messages.accessDenied });
    } catch (error) {
        console.error("Owner check error:", error);
        res.status(500).json({ success: false, message: "Failed to check permissions." });
    }
}
