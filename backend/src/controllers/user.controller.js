import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import bcrypt from "bcrypt";
import { logActivity } from "../utils/activityLog.js";

// Teaches (or co-teaches) active class `c`; for the subqueries below.
const teachesClass = `c.status = 'active' AND (c.teacher_id = u.user_id
    OR EXISTS (SELECT 1 FROM class_co_teachers ct WHERE ct.class_id = c.class_id AND ct.teacher_id = u.user_id))`;

// Each account with where it is placed, taken from the class lists
// (Classes & Subjects): a student's sections and subject count, a teacher's
// classes and subjects. class_name is only a teacher's advisory section.
const userSelect = `
    SELECT
        u.user_id,
        u.first_name,
        u.last_name,
        u.email,
        u.username,
        u.role,
        u.status,
        u.created_at,
        IF(u.role = 'teacher', p.class_name, NULL) AS class_name,
        (SELECT GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ', ')
         FROM class_enrollments e JOIN classes c ON c.class_id = e.class_id
         WHERE e.student_id = u.user_id AND c.status = 'active') AS enrolled_sections,
        (SELECT COUNT(DISTINCT c.subject_id)
         FROM class_enrollments e JOIN classes c ON c.class_id = e.class_id
         WHERE e.student_id = u.user_id AND c.status = 'active') AS enrolled_subject_count,
        (SELECT COUNT(*) FROM classes c WHERE ${teachesClass}) AS taught_class_count,
        (SELECT GROUP_CONCAT(DISTINCT s.subject_name ORDER BY s.subject_name SEPARATOR ', ')
         FROM classes c JOIN subjects s ON s.subject_id = c.subject_id
         WHERE ${teachesClass}) AS taught_subjects,
        p.contact_number,
        p.address,
        p.guardian_name,
        p.guardian_contact,
        COALESCE(p.must_change_password, 0) AS must_change_password,
        p.password_updated_at,
        p.last_login_at
    FROM users u
    LEFT JOIN user_profiles p ON p.user_id = u.user_id`;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernamePattern = /^[A-Za-z0-9._@-]{3,100}$/;

// Checks the account fields shared by create and update; returns a message or "".
function accountProblem({ first_name, last_name, email, username }) {
    const first = String(first_name ?? "").trim();
    const last = String(last_name ?? "").trim();
    const mail = String(email ?? "").trim();
    if (!first || !last) return "First and last name are required.";
    if (first.length > 100 || last.length > 100) return "Names must be 100 characters or fewer.";
    if (!emailPattern.test(mail) || mail.length > 150) return "Enter a valid email address (for example name@srtvhs.edu.ph).";
    if (!usernamePattern.test(String(username ?? "").trim())) {
        return "Username must be 3 to 100 characters with no spaces: letters, numbers, dots, dashes, underscores or @.";
    }
    return "";
}

// An admin cannot lock themselves out, and the school always keeps at least
// one active administrator. Returns a message or "".
async function adminLockoutProblem(req, targetId, nextRole, nextStatus) {
    const [[target]] = await pool.query("SELECT role, status FROM users WHERE user_id = ?", [targetId]);
    if (!target) return "";
    const staysActiveAdmin = nextRole === "admin" && nextStatus === "active";
    if (Number(targetId) === Number(req.user.user_id) && !staysActiveAdmin) {
        return "You cannot deactivate your own account or remove your own administrator role.";
    }
    if (target.role === "admin" && target.status === "active" && !staysActiveAdmin) {
        const [[others]] = await pool.query(
            "SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND status = 'active' AND user_id <> ?",
            [targetId]
        );
        if (others.n === 0) return "At least one active administrator account is required.";
    }
    return "";
}

// Inserts or updates the profile row that holds details `users` has no columns for.
// Classes and subjects come from enrollment, so the only class detail kept
// here is a teacher's advisory section.
async function saveProfile(userId, body) {
    await pool.query(
        `INSERT INTO user_profiles
            (user_id, class_name, assignment, contact_number, address, guardian_name, guardian_contact)
         VALUES (?, ?, NULL, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            class_name = VALUES(class_name),
            assignment = NULL,
            contact_number = VALUES(contact_number),
            address = VALUES(address),
            guardian_name = VALUES(guardian_name),
            guardian_contact = VALUES(guardian_contact)`,
        [
            userId,
            body.role === "teacher" ? String(body.class_name ?? "").trim().slice(0, 100) || null : null,
            body.contact_number || null,
            body.address || null,
            body.guardian_name || null,
            body.guardian_contact || null
        ]
    );
}


// GET ALL USERS
export async function getUsers(req, res) {
    try {
        const [users] = await pool.query(`${userSelect} ORDER BY u.user_id DESC`);

        res.status(200).json({
            success: true,
            data: users
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Error getting users:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve users"
        });
    }
}


// CREATE USER
export async function createUser(req, res) {
    try {
        const {
            first_name,
            last_name,
            email,
            username,
            password,
            role
        } = req.body;
        const status = req.body.status || "active";

        if (
            !first_name ||
            !last_name ||
            !email ||
            !username ||
            !password ||
            !role
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        const allowedRoles = ["admin", "teacher", "student"];

        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role must be admin, teacher, or student."
            });
        }

        if (!["active", "inactive"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be active or inactive."
            });
        }

        const problem = accountProblem(req.body);
        if (problem) {
            return res.status(400).json({ success: false, message: problem });
        }
        if (String(password).length < 8) {
            return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
        }

        const [existingUsers] = await pool.query(
            `SELECT user_id
             FROM users
             WHERE email = ? OR username = ?`,
            [email, username]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email or username already exists."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await pool.query(
            `INSERT INTO users
                (first_name, last_name, email, username, password, role, status)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                String(first_name).trim(),
                String(last_name).trim(),
                String(email).trim(),
                String(username).trim(),
                hashedPassword,
                role,
                status
            ]
        );

        await saveProfile(result.insertId, req.body);
        await logActivity(req, "Account created", `${first_name} ${last_name}`, "User");

        const [users] = await pool.query(`${userSelect} WHERE u.user_id = ?`, [result.insertId]);

        res.status(201).json({
            success: true,
            message: "User created successfully.",
            data: users[0]
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Create user error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create user."
        });
    }
}


// GET USER BY ID
export async function getUserById(req, res) {
    try {
        const { id } = req.params;

        const [users] = await pool.query(`${userSelect} WHERE u.user_id = ?`, [id]);

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        res.status(200).json({
            success: true,
            data: users[0]
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get user by ID error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve user."
        });
    }
}


// RESET PASSWORD
export async function resetPassword(req, res) {
    try {
        const { id } = req.params;
        const { new_password } = req.body;
        const mustChangePassword = req.body.must_change_password ? 1 : 0;

        if (!new_password) {
            return res.status(400).json({
                success: false,
                message: "New password is required."
            });
        }

        if (new_password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 8 characters."
            });
        }

        const [users] = await pool.query(
            `SELECT user_id, first_name, last_name
             FROM users
             WHERE user_id = ?`,
            [id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        const hashedPassword = await bcrypt.hash(new_password, 10);

        await pool.query(
            `UPDATE users
             SET password = ?
             WHERE user_id = ?`,
            [hashedPassword, id]
        );

        await pool.query(
            // The old password's sign-ins stop working (e.g. a lost phone).
            `INSERT INTO user_profiles (user_id, must_change_password, password_updated_at, tokens_valid_after)
             VALUES (?, ?, NOW(), NOW())
             ON DUPLICATE KEY UPDATE
                must_change_password = VALUES(must_change_password),
                password_updated_at = VALUES(password_updated_at),
                tokens_valid_after = VALUES(tokens_valid_after)`,
            [id, mustChangePassword]
        );

        const name = `${users[0].first_name} ${users[0].last_name}`;
        await logActivity(
            req,
            "Password reset",
            mustChangePassword ? `${name} • Change required on next sign-in` : name,
            "Security"
        );

        res.status(200).json({
            success: true,
            message: "Password reset successfully."
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Reset password error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to reset password."
        });
    }
}
// UPDATE USER
export async function updateUser(req, res) {
    try {
        const { id } = req.params;

        const {
            first_name,
            last_name,
            email,
            username,
            role,
            status
        } = req.body;

        if (
            !first_name ||
            !last_name ||
            !email ||
            !username ||
            !role ||
            !status
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        const allowedRoles = ["admin", "teacher", "student"];

        if (!allowedRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role must be admin, teacher, or student."
            });
        }

        const allowedStatus = ["active", "inactive"];

        if (!allowedStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be active or inactive."
            });
        }

        const [existingUser] = await pool.query(
            "SELECT user_id, status FROM users WHERE user_id = ?",
            [id]
        );

        if (existingUser.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        const problem = accountProblem(req.body) || await adminLockoutProblem(req, id, role, status);
        if (problem) {
            return res.status(400).json({ success: false, message: problem });
        }

        const [duplicateUser] = await pool.query(
            `SELECT user_id
             FROM users
             WHERE (email = ? OR username = ?)
             AND user_id != ?`,
            [email, username, id]
        );

        if (duplicateUser.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email or username already exists."
            });
        }

        await pool.query(
            `UPDATE users
             SET first_name = ?, last_name = ?, email = ?,
                 username = ?, role = ?, status = ?
             WHERE user_id = ?`,
            [String(first_name).trim(), String(last_name).trim(), String(email).trim(), String(username).trim(), role, status, id]
        );

        // Status-only toggles (deactivate/reactivate) do not send profile fields.
        if (req.body.profile !== false) {
            await saveProfile(id, req.body);
        }

        const name = `${first_name} ${last_name}`;
        const previousStatus = existingUser[0].status;
        await logActivity(
            req,
            previousStatus !== status
                ? status === "active" ? "Account reactivated" : "Account deactivated"
                : "Account updated",
            name,
            "User"
        );

        const [users] = await pool.query(`${userSelect} WHERE u.user_id = ?`, [id]);

        res.status(200).json({
            success: true,
            message: "User updated successfully.",
            data: users[0]
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Update user error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update user."
        });
    }
}
// DEACTIVATE USER
export async function deactivateUser(req, res) {
    try {
        const { id } = req.params;

        const [[target]] = await pool.query("SELECT role FROM users WHERE user_id = ?", [id]);
        const problem = target ? await adminLockoutProblem(req, id, target.role, "inactive") : "";
        if (problem) {
            return res.status(400).json({ success: false, message: problem });
        }

        const [result] = await pool.query(
            `UPDATE users
             SET status = 'inactive'
             WHERE user_id = ?`,
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        await logActivity(req, "Account deactivated", `User #${id}`, "User");

        res.status(200).json({
            success: true,
            message: "User deactivated successfully."
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Deactivate user error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to deactivate user."
        });
    }
}
