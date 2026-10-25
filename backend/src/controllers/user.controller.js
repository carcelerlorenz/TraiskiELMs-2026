import pool from "../config/database.js";
import { passwordProblem, temporaryPassword } from "../utils/passwordRules.js";
import { clearLoginLock, loginMaxTries } from "../middleware/rateLimit.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import bcrypt from "bcrypt";
import { logActivity } from "../utils/activityLog.js";
import { forgetTrustedDevices } from "./auth.controller.js";
import { normalizePhone } from "../utils/sms.js";
import { isOwner } from "../middleware/owner.middleware.js";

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
        IF(u.role = 'student', p.lrn, NULL) AS lrn,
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
        p.code_email,
        p.address,
        p.guardian_name,
        p.guardian_contact,
        COALESCE(p.must_change_password, 0) AS must_change_password,
        p.password_updated_at,
        p.last_login_at,
        p.last_login_ip,
        p.last_login_device,
        p.totp_enabled_at,
        COALESCE(p.is_owner, 0) AS is_owner,
        (SELECT f.reset_at FROM login_failures f
         WHERE f.bucket = CONCAT('login-user:', u.user_id) AND f.failures >= ${loginMaxTries} AND f.reset_at > NOW()) AS locked_until
    FROM users u
    LEFT JOIN user_profiles p ON p.user_id = u.user_id`;

const schoolDomain = "srtvhs.edu.ph";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernamePattern = /^[A-Za-z0-9._@-]{3,30}$/;
// Names: letters (ñ and accents too), spaces, hyphens, periods and
// apostrophes, starting with a letter. No numbers or other symbols.
const namePattern = /^\p{L}[\p{L}\p{M} .'-]*$/u;
// Also refuses names that are not real, like "ssssss": the same letter 3
// times in a row, or a word of 4+ letters with no vowel ("Ng" is fine).
export function nameProblem(label, value) {
    if (!namePattern.test(value)) return `${label} can only have letters, spaces, hyphens (-), periods (.) and apostrophes ('). Remove numbers and symbols.`;
    const plain = value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    if (/(\p{L})\1\1/u.test(plain) || plain.split(/[\s.'-]+/).some((word) => word.length >= 4 && !/[aeiouy]/.test(word))) {
        return `${label} doesn't look like a real name. Check the spelling.`;
    }
    return "";
}

// Checks the account fields shared by create and update; returns a message or "".
// strict = false for a status-only change (deactivate/reactivate), so an older
// account with a name or email from before these rules can still be switched.
function accountProblem({ first_name, last_name, email, username }, strict = true) {
    const first = String(first_name ?? "").trim();
    const last = String(last_name ?? "").trim();
    const mail = String(email ?? "").trim();
    if (!first) return "Enter the first name.";
    if (!last) return "Enter the last name.";
    if (first.length > 50 || last.length > 50) return "First and last name must be 50 characters or fewer each.";
    if (strict) {
        const badName = nameProblem("The first name", first) || nameProblem("The last name", last);
        if (badName) return badName;
    }
    if (!emailPattern.test(mail) || mail.length > 60) return `Enter a valid email address (for example name@${schoolDomain}).`;
    if (strict && !mail.toLowerCase().endsWith(`@${schoolDomain}`)) return `Use the school email address, ending in @${schoolDomain}.`;
    if (!usernamePattern.test(String(username ?? "").trim())) {
        return "Username must be 3 to 30 characters with no spaces: letters, numbers, dots, dashes, underscores or @.";
    }
    return "";
}

// A student's LRN: empty, or 12 digits that no other account uses. Returns a message or "".
const cleanLrn = (value) => String(value ?? "").replace(/\s+/g, "");
async function lrnProblem(body, userId = null) {
    const lrn = cleanLrn(body.lrn);
    if (body.role !== "student" || !lrn) return "";
    if (!/^\d{12}$/.test(lrn)) return "The LRN must be exactly 12 digits.";
    const [[taken]] = await pool.query(
        `SELECT u.first_name, u.last_name FROM user_profiles p JOIN users u ON u.user_id = p.user_id
         WHERE p.lrn = ? AND p.user_id <> ?`,
        [lrn, userId ?? 0]
    );
    return taken ? `That LRN already belongs to ${taken.first_name} ${taken.last_name}.` : "";
}

// The email for login codes belongs to one account only. Returns a message or "".
export async function codeEmailProblem(codeEmail, userId = null) {
    if (!codeEmail) return "";
    const [[taken]] = await pool.query(
        `SELECT u.first_name, u.last_name FROM user_profiles p JOIN users u ON u.user_id = p.user_id
         WHERE p.code_email = ? AND p.user_id <> ?`,
        [codeEmail, userId ?? 0]
    );
    return taken ? `That email for login codes already belongs to ${taken.first_name} ${taken.last_name}. Each account needs its own.` : "";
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

// The contact details (required in the account form): Philippine mobile numbers (saved as
// 09XXXXXXXXX whatever the admin typed, e.g. +63 917 123 4567) and a
// guardian name with letters only. Fixes body in place; returns a message or "".
function profileProblem(body) {
    // Required: a mobile number for everyone; guardian and address for students.
    const isStudent = body.role === "student";
    const required = isStudent ? [["contact_number", "the mobile number"], ["guardian_contact", "the guardian's mobile number"], ["guardian_name", "the guardian's name"], ["address", "the home address"]] : [["contact_number", "the mobile number"]];
    const missing = required.filter(([key]) => !String(body[key] ?? "").trim()).map(([, label]) => label);
    if (missing.length) return `Enter ${missing.join(", ")}.`;
    for (const [key, label] of [["contact_number", "The contact number"], ["guardian_contact", "The guardian's contact number"]]) {
        const value = String(body[key] ?? "").trim();
        if (!value) { body[key] = ""; continue; }
        const phone = normalizePhone(value);
        if (!phone) return `${label} must be a Philippine mobile number: +63 and 10 digits starting with 9 (like +63 917 123 4567).`;
        body[key] = phone;
    }
    // Optional: a real inbox for login codes (the school email may not receive mail).
    const codeEmail = String(body.code_email ?? "").trim().toLowerCase();
    if (codeEmail && (!emailPattern.test(codeEmail) || codeEmail.length > 100)) return "Enter a valid email for login codes, like name@gmail.com.";
    body.code_email = codeEmail;
    const guardian = String(body.guardian_name ?? "").trim();
    if (guardian.length > 100) return "The guardian's name must be 100 characters or fewer.";
    if (String(body.address ?? "").trim().length > 200) return "The home address must be 200 characters or fewer.";
    if (String(body.class_name ?? "").trim().length > 60) return "The advisory section must be 60 characters or fewer.";
    if (guardian) {
        const bad = nameProblem("The guardian's name", guardian);
        if (bad) return bad;
    }
    body.guardian_name = guardian;
    return "";
}

// Inserts or updates the profile row that holds details `users` has no columns for.
// Classes and subjects come from enrollment, so the only class detail kept
// here is a teacher's advisory section.
async function saveProfile(userId, body) {
    await pool.query(
        `INSERT INTO user_profiles
            (user_id, class_name, lrn, assignment, contact_number, code_email, address, guardian_name, guardian_contact)
         VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            class_name = VALUES(class_name),
            lrn = VALUES(lrn),
            assignment = NULL,
            contact_number = VALUES(contact_number),
            code_email = VALUES(code_email),
            address = VALUES(address),
            guardian_name = VALUES(guardian_name),
            guardian_contact = VALUES(guardian_contact)`,
        [
            userId,
            body.role === "teacher" ? String(body.class_name ?? "").trim().slice(0, 100) || null : null,
            body.role === "student" ? cleanLrn(body.lrn) || null : null,
            body.contact_number || null,
            body.code_email || null,
            body.address || null,
            body.guardian_name || null,
            body.guardian_contact || null
        ]
    );
}


// GET ALL USERS
export async function getUsers(req, res) {
    try {
        // Only the System Owner sees the owner account.
        const owner = await isOwner(req.user.user_id);
        const [users] = await pool.query(`${userSelect} ${owner ? "" : "WHERE COALESCE(p.is_owner, 0) = 0"} ORDER BY u.user_id DESC`);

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

        const problem = accountProblem(req.body) || profileProblem(req.body) || await lrnProblem(req.body) || await codeEmailProblem(req.body.code_email);
        if (problem) {
            return res.status(400).json({ success: false, message: problem });
        }
        const passwordIssue = passwordProblem(password);
        if (passwordIssue) {
            return res.status(400).json({ success: false, message: passwordIssue });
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
        if (req.body.must_change_password) {
            await pool.query(
                "UPDATE user_profiles SET must_change_password = 1, password_updated_at = NOW() WHERE user_id = ?",
                [result.insertId]
            );
        }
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


// IMPORT ACCOUNTS (from the admin's Excel or CSV class list)
// body: { rows: [{ line, first_name, last_name, role, section, email, username }], preview }
// Every row is checked first: rows with a problem, and people who already
// have an account, are skipped. With preview nothing is saved; otherwise the
// ready rows are created together, each with its own temporary password
// (changed at first login), and students are enrolled in every active class
// of their section. The passwords are returned once, for the admin's list.
const importLimit = 1000;

const cleanText = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
// "Ma. Niña Dela Cruz" -> "maninadelacruz", for usernames.
const usernamePart = (text) =>
    cleanText(text).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const personKey = (role, first, last) => `${role}|${cleanText(first).toLowerCase()}|${cleanText(last).toLowerCase()}`;

function roleFrom(value) {
    const text = cleanText(value).toLowerCase();
    if (!text || text.startsWith("stud")) return "student";
    if (text.startsWith("teach") || text === "faculty") return "teacher";
    return null;
}

async function checkImportRows(input) {
    const [existing] = await pool.query(
        "SELECT u.first_name, u.last_name, u.email, u.username, u.role, p.lrn FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id"
    );
    const byLrn = new Map(existing.filter((user) => user.lrn).map((user) => [user.lrn, user]));
    const lrnsInFile = new Set();
    const usedUsernames = new Set(existing.map((user) => user.username.toLowerCase()));
    const usedEmails = new Set(existing.map((user) => user.email.toLowerCase()));
    const people = new Map(existing.map((user) => [personKey(user.role, user.first_name, user.last_name), user]));
    const [sectionRows] = await pool.query("SELECT DISTINCT name FROM classes WHERE status = 'active'");
    const sections = new Map(sectionRows.map((row) => [row.name.trim().toLowerCase(), row.name]));
    const inFile = new Set();

    return input.map((raw, index) => {
        const row = {
            line: Number(raw.line) || index + 2,
            first_name: cleanText(raw.first_name),
            last_name: cleanText(raw.last_name),
            role: roleFrom(raw.role),
            section: cleanText(raw.section),
            email: cleanText(raw.email).toLowerCase(),
            username: cleanText(raw.username),
            lrn: cleanLrn(raw.lrn),
            contact_number: cleanText(raw.contact_number),
            guardian_name: cleanText(raw.guardian_name),
            guardian_contact: cleanText(raw.guardian_contact),
            address: cleanText(raw.address).slice(0, 200)
        };
        const fail = (message) => ({ ...row, status: "problem", message });
        const skip = (message) => ({ ...row, status: "skipped", message });

        if (!row.first_name || !row.last_name) return fail("First and last name are required.");
        if (!row.role) return fail(`Role "${cleanText(raw.role)}" should be Student or Teacher.`);
        if (row.role !== "student") row.lrn = "";
        if (row.lrn && !/^\d{12}$/.test(row.lrn)) return fail(`The LRN ${row.lrn} should be exactly 12 digits.`);
        if (row.lrn && byLrn.has(row.lrn)) return skip(`Already has an account (${byLrn.get(row.lrn).username}).`);
        if (row.lrn && lrnsInFile.has(row.lrn)) return skip("This LRN is listed more than once in this file.");
        if (row.lrn) lrnsInFile.add(row.lrn);
        const key = personKey(row.role, row.first_name, row.last_name);
        if (inFile.has(key)) return skip("Listed more than once in this file.");
        inFile.add(key);
        const match = people.get(key);
        if (match) return skip(`Already has an account (${match.username}).`);

        if (row.username) {
            if (usedUsernames.has(row.username.toLowerCase())) return fail(`The username ${row.username} is already used.`);
        } else {
            const base = `${usernamePart(row.first_name)}.${usernamePart(row.last_name)}`.slice(0, 27);
            if (base.length < 3) return fail("Add a username: the name has no letters to make one from.");
            row.username = base;
            for (let n = 2; usedUsernames.has(row.username) || usedEmails.has(`${row.username}@${schoolDomain}`); n += 1) {
                row.username = `${base}${n}`;
            }
        }
        if (!row.email) row.email = `${row.username.toLowerCase()}@${schoolDomain}`;
        else if (usedEmails.has(row.email)) return fail(`The email ${row.email} is already used.`);

        const problem = accountProblem(row);
        if (problem) return fail(problem);
        // Contact details: checked when given (saved as 09XXXXXXXXX); a row
        // without them is still imported, with a reminder to add them.
        for (const [key, label] of [["contact_number", "mobile number"], ["guardian_contact", "guardian's mobile number"]]) {
            if (!row[key]) continue;
            const phone = normalizePhone(row[key]);
            if (!phone) return fail(`The ${label} ${row[key]} is not a Philippine mobile number (like 0917 123 4567).`);
            row[key] = phone;
        }
        if (row.guardian_name) {
            const bad = nameProblem("The guardian's name", row.guardian_name);
            if (bad) return fail(bad);
        }
        if (row.role !== "student") Object.assign(row, { guardian_name: "", guardian_contact: "", address: "" });
        const missing = row.role === "student"
            ? !row.contact_number || !row.guardian_name || !row.guardian_contact || !row.address
            : !row.contact_number;
        row.reminder = missing ? "Contact details are missing; add them later in User Management (needed for login codes)." : "";
        usedUsernames.add(row.username.toLowerCase());
        usedEmails.add(row.email);

        // Students join their section's classes; a teacher's section is their advisory class.
        if (row.role === "student" && row.section) {
            const section = sections.get(row.section.toLowerCase());
            if (!section) {
                return { ...row, status: "ready", message: [`No classes for ${row.section} yet, so the account is created without classes.`, row.reminder].filter(Boolean).join(" "), section: "" };
            }
            row.section = section;
        }
        return { ...row, status: "ready", message: row.reminder };
    });
}

export async function importUsers(req, res) {
    const input = Array.isArray(req.body.rows) ? req.body.rows : [];
    if (!input.length) {
        return res.status(400).json({ success: false, message: "The file has no accounts in it." });
    }
    if (input.length > importLimit) {
        return res.status(400).json({ success: false, message: `Import at most ${importLimit} accounts at a time.` });
    }

    const connection = await pool.getConnection();
    try {
        const checked = await checkImportRows(input);
        if (req.body.preview) {
            return res.status(200).json({ success: true, data: checked });
        }

        const ready = checked.filter((row) => row.status === "ready");
        if (!ready.length) {
            return res.status(400).json({ success: false, message: "Nothing to import: every row is skipped or has a problem." });
        }

        for (const row of ready) row.password = temporaryPassword();
        const hashes = await Promise.all(ready.map((row) => bcrypt.hash(row.password, 10)));
        const [classRows] = await connection.query("SELECT class_id, name FROM classes WHERE status = 'active'");

        await connection.beginTransaction();
        for (const [index, row] of ready.entries()) {
            const [result] = await connection.query(
                `INSERT INTO users (first_name, last_name, email, username, password, role, status)
                 VALUES (?, ?, ?, ?, ?, ?, 'active')`,
                [row.first_name, row.last_name, row.email, row.username, hashes[index], row.role]
            );
            row.user_id = result.insertId;
            await connection.query(
                `INSERT INTO user_profiles (user_id, class_name, lrn, contact_number, guardian_name, guardian_contact, address, must_change_password, password_updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
                [row.user_id, row.role === "teacher" ? row.section.slice(0, 100) || null : null, row.lrn || null,
                    row.contact_number || null, row.guardian_name || null, row.guardian_contact || null, row.address || null]
            );
            const classIds = row.role === "student" && row.section
                ? classRows.filter((item) => item.name === row.section).map((item) => item.class_id)
                : [];
            if (classIds.length) {
                await connection.query(
                    "INSERT IGNORE INTO class_enrollments (class_id, student_id) VALUES ?",
                    [classIds.map((classId) => [classId, row.user_id])]
                );
            }
        }
        await connection.commit();

        const students = ready.filter((row) => row.role === "student").length;
        await logActivity(
            req,
            "Accounts imported",
            `${ready.length} accounts (${students} students, ${ready.length - students} teachers)`,
            "User"
        );
        res.status(201).json({
            success: true,
            message: `${ready.length} accounts created.`,
            data: checked.map(({ user_id, ...row }) => (row.status === "ready" ? { ...row, created: Boolean(user_id) } : row))
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        if (dbErrorResponse(res, error)) return;
        console.error("Import accounts error:", error);
        res.status(500).json({ success: false, message: "The accounts could not be imported. Nothing was saved." });
    } finally {
        connection.release();
    }
}


// DELETE (admin): only an inactive student or teacher account with no school
// records (a typo or test account). Anyone with classes, work, grades,
// posts or messages is kept and stays deactivated, so records are never lost.
const schoolRecords = [
    ["class enrollments", "SELECT COUNT(*) AS n FROM class_enrollments WHERE student_id = ?"],
    ["submitted work", "SELECT COUNT(*) AS n FROM submissions WHERE student_id = ?"],
    ["lesson progress", "SELECT COUNT(*) AS n FROM lesson_progress WHERE student_id = ?"],
    ["classes taught", "SELECT COUNT(*) AS n FROM classes WHERE teacher_id = ?"],
    ["co-taught classes", "SELECT COUNT(*) AS n FROM class_co_teachers WHERE teacher_id = ?"],
    ["assignments", "SELECT COUNT(*) AS n FROM assignments WHERE created_by = ?"],
    ["announcements", "SELECT COUNT(*) AS n FROM announcements WHERE created_by = ?"],
    ["Peer Learning posts", "SELECT COUNT(*) AS n FROM discussions WHERE created_by = ?"],
    ["Peer Learning comments", "SELECT COUNT(*) AS n FROM discussion_replies WHERE user_id = ?"],
    ["messages", "SELECT COUNT(*) AS n FROM chat_messages WHERE sender_id = ?"],
    ["help requests", "SELECT COUNT(*) AS n FROM support_concerns WHERE requester_id = ?"],
];

export async function deleteUser(req, res) {
    try {
        const [[user]] = await pool.query("SELECT user_id, username, first_name, last_name, role, status FROM users WHERE user_id = ?", [req.params.id]);
        if (!user) return res.status(404).json({ success: false, message: "User not found." });
        if (user.role === "admin") return res.status(400).json({ success: false, message: "Administrator accounts cannot be deleted." });
        if (user.status !== "inactive") return res.status(400).json({ success: false, message: "Deactivate the account first, then delete it." });
        const found = [];
        for (const [label, sql] of schoolRecords) {
            const [[row]] = await pool.query(sql, [user.user_id]);
            if (Number(row.n)) found.push(label);
        }
        if (found.length) {
            return res.status(409).json({
                success: false,
                message: `${user.first_name} ${user.last_name} has school records (${found.join(", ")}), so the account is kept. It stays deactivated and cannot log in.`
            });
        }
        await pool.query("DELETE FROM users WHERE user_id = ?", [user.user_id]);
        await logActivity(req, "Account deleted", `${user.first_name} ${user.last_name} (${user.username})`, "User");
        res.json({ success: true, message: "Account deleted." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Delete user error:", error);
        res.status(500).json({ success: false, message: "Failed to delete the account." });
    }
}


// UNLOCK (admin): an account locked by 5 wrong passwords can log in again at
// once, with the same password (e.g. the person remembered it).
export async function unlockUser(req, res) {
    try {
        const [[user]] = await pool.query("SELECT user_id, username, email, first_name, last_name FROM users WHERE user_id = ?", [req.params.id]);
        if (!user) return res.status(404).json({ success: false, message: "User not found." });
        await clearLoginLock(user);
        await logActivity(req, "Account unlocked", `${user.first_name} ${user.last_name} (${user.username})`, "Security");
        res.json({ success: true, message: "Account unlocked." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Unlock user error:", error);
        res.status(500).json({ success: false, message: "Failed to unlock the account." });
    }
}

// REMOVE AUTHENTICATOR (admin): for a lost or replaced phone; the person can
// link the new phone from their profile.
export async function removeUserAuthenticator(req, res) {
    try {
        const [[user]] = await pool.query("SELECT user_id, username, first_name, last_name FROM users WHERE user_id = ?", [req.params.id]);
        if (!user) return res.status(404).json({ success: false, message: "User not found." });
        await pool.query(
            "UPDATE user_profiles SET totp_secret = NULL, totp_pending_secret = NULL, totp_enabled_at = NULL, totp_last_step = NULL WHERE user_id = ?",
            [user.user_id]
        );
        await logActivity(req, "Authenticator app removed by admin", `${user.first_name} ${user.last_name} (${user.username})`, "Security");
        res.json({ success: true, message: "Authenticator app removed." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Remove user authenticator error:", error);
        res.status(500).json({ success: false, message: "Failed to remove the authenticator app." });
    }
}


// ID PHOTO AS A PICTURE: any signed-in user can see a person's ID photo next to
// their name (class lists, messages, peer learning). 404 when there is none,
// so the page shows initials instead. Cached briefly by the browser.
export async function getUserAvatar(req, res) {
    try {
        const [[row]] = await pool.query("SELECT avatar FROM user_profiles WHERE user_id = ?", [req.params.id]);
        const match = /^data:(image\/(?:png|jpe?g|webp));base64,(.+)$/i.exec(row?.avatar ?? "");
        if (!match) return res.status(404).json({ success: false, message: "No photo." });
        const etag = `"${row.avatar.length}-${row.avatar.slice(-24).replace(/[^A-Za-z0-9]/g, "")}"`;
        res.set({ "Cache-Control": "private, max-age=300", ETag: etag });
        if (req.headers["if-none-match"] === etag) return res.status(304).end();
        res.type(match[1]).send(Buffer.from(match[2], "base64"));
    } catch (error) {
        console.error("Get avatar error:", error);
        res.status(500).json({ success: false, message: "Failed to load the photo." });
    }
}


// ID PHOTO (admin): body { photo } as a PNG, JPG or WebP data URL, or null to remove.
// Photos are ID pictures the school takes; students and teachers cannot change them.
const maxPhotoLength = 3 * 1024 * 1024;
export async function setUserPhoto(req, res) {
    try {
        const photo = req.body.photo ?? null;
        if (photo !== null && (typeof photo !== "string" || !/^data:image\/(png|jpe?g|webp);base64,/i.test(photo) || photo.length > maxPhotoLength)) {
            return res.status(400).json({ success: false, message: "The ID photo must be a PNG, JPG or WebP image smaller than 2 MB." });
        }
        const [[user]] = await pool.query("SELECT user_id, first_name, last_name, role FROM users WHERE user_id = ?", [req.params.id]);
        if (!user) return res.status(404).json({ success: false, message: "User not found." });
        await pool.query(
            `INSERT INTO user_profiles (user_id, avatar) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE avatar = VALUES(avatar), pending_avatar = NULL, pending_avatar_at = NULL, avatar_review_note = NULL`,
            [user.user_id, photo]
        );
        await logActivity(req, photo ? "ID photo updated" : "ID photo removed", `${user.first_name} ${user.last_name}`, "User");
        res.status(200).json({ success: true, message: photo ? "ID photo saved." : "ID photo removed." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Set user photo error:", error);
        res.status(500).json({ success: false, message: "Failed to save the ID photo." });
    }
}


// GET USER BY ID (with the ID photo, which the list leaves out to stay small)
export async function getUserById(req, res) {
    try {
        const { id } = req.params;

        const [users] = await pool.query(`${userSelect} WHERE u.user_id = ?`, [id]);

        // The System Owner stays hidden from other admins, by id too.
        if (users.length === 0 || (users[0].is_owner && !(await isOwner(req.user.user_id)))) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }
        const [[photo]] = await pool.query("SELECT avatar FROM user_profiles WHERE user_id = ?", [id]);
        users[0].photo = photo?.avatar ?? null;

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

        const passwordIssue = passwordProblem(new_password);
        if (passwordIssue) {
            return res.status(400).json({ success: false, message: passwordIssue });
        }

        const [users] = await pool.query(
            `SELECT user_id, first_name, last_name, username, email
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
            // The old password's logins stop working (e.g. a lost phone).
            `INSERT INTO user_profiles (user_id, must_change_password, password_updated_at, tokens_valid_after)
             VALUES (?, ?, NOW(), NOW())
             ON DUPLICATE KEY UPDATE
                must_change_password = VALUES(must_change_password),
                password_updated_at = VALUES(password_updated_at),
                tokens_valid_after = VALUES(tokens_valid_after)`,
            [id, mustChangePassword]
        );
        await forgetTrustedDevices(id);
        // A person locked out by wrong passwords can log in with the new one right away.
        await clearLoginLock(users[0]);

        const name = `${users[0].first_name} ${users[0].last_name}`;
        await logActivity(
            req,
            "Password reset",
            mustChangePassword ? `${name} • Change required on next login` : name,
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

        const fullEdit = req.body.profile !== false;
        const problem = accountProblem(req.body, fullEdit)
            || (fullEdit ? profileProblem(req.body) : "")
            || await adminLockoutProblem(req, id, role, status)
            || (fullEdit ? await lrnProblem(req.body, id) : "")
            || (fullEdit ? await codeEmailProblem(req.body.code_email, id) : "");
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
