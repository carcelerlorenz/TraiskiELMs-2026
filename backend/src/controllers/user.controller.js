import pool from "../config/database.js";
import { minLengthFor, nameTemporaryPassword, passwordProblem, personalTemporaryPassword } from "../utils/passwordRules.js";
import { clearLoginLock, loginMaxTries } from "../middleware/rateLimit.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import bcrypt from "bcrypt";
import { logActivity } from "../utils/activityLog.js";
import { forgetTrustedDevices } from "./auth.controller.js";
import { normalizePhone, phoneHint } from "../utils/sms.js";
import { maskEmail } from "../utils/otpMethods.js";
import { isOwner } from "../middleware/owner.middleware.js";
import { messages } from "../utils/messages.js";
import { notifyBySchoolMail, schoolMailNotices } from "../utils/schoolMail.js";
import { removeBackupCodes } from "../utils/backupCodes.js";

// Teaches (or co-teaches) active class `c`; for the subqueries below.
const teachesClass = `c.status = 'active' AND (c.teacher_id = u.user_id
    OR EXISTS (SELECT 1 FROM class_co_teachers ct WHERE ct.class_id = c.class_id AND ct.teacher_id = u.user_id))`;

// The birthdate is read as plain YYYY-MM-DD: as a date it would arrive as a
// timestamp at midnight, which JSON turns into UTC and shifts a day back for
// a clock ahead of it (Manila is UTC+8).
// Each account with where it is placed, taken from the class lists
// (Classes & Subjects): a student's sections and subject count, a teacher's
// classes and subjects. class_name is only a teacher's advisory section.
const userSelect = `
    SELECT
        u.user_id,
        u.first_name,
        u.middle_name,
        u.last_name,
        u.suffix,
        DATE_FORMAT(u.birthdate, '%Y-%m-%d') AS birthdate,
        u.sex,
        u.email,
        u.recovery_email,
        u.username,
        u.role,
        u.status,
        u.created_at,
        IF(u.role = 'teacher', p.class_name, NULL) AS class_name,
        IF(u.role = 'student', p.lrn, NULL) AS lrn,
        IF(u.role = 'teacher', p.employee_id, NULL) AS employee_id,
        IF(u.role = 'admin', p.position, NULL) AS position,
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
        p.last_login_at,
        p.last_login_ip,
        p.last_login_device,
        p.totp_enabled_at,
        COALESCE(p.is_owner, 0) AS is_owner,
        (SELECT f.reset_at FROM login_failures f
         WHERE f.bucket = CONCAT('login-user:', u.user_id) AND f.failures >= ${loginMaxTries} AND f.reset_at > NOW()) AS locked_until
    FROM users u
    LEFT JOIN user_profiles p ON p.user_id = u.user_id`;

// Last login time, IP and device are login data: the Super Admin only.
function withoutLoginData(user, owner) {
    if (owner || !user) return user;
    const { last_login_at: _at, last_login_ip: _ip, last_login_device: _device, ...rest } = user;
    return rest;
}

const schoolDomain = "srtvhs.edu.ph";
// What a suffix may be. "" is N/A, kept as NULL.
const suffixes = ["", "Jr.", "Sr.", "II", "III", "IV", "V"];
// N/A for a middle name or a suffix: nothing is stored, so CONCAT_WS skips it.
const orNull = (value) => {
    const text = String(value ?? "").trim();
    return text ? text : null;
};
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernamePattern = /^[A-Za-z0-9._@-]{3,30}$/;
// Names: letters only (ñ and accents too), words separated by one space:
// "Dela Cruz", "Ma Clara". No numbers, periods, hyphens or other symbols.
const namePattern = /^\p{L}[\p{L}\p{M}]*(?: \p{L}[\p{L}\p{M}]*)*$/u;
// Spaces at the ends removed and repeated spaces made one.
export const cleanName = (value) => String(value ?? "").trim().replace(/\s+/g, " ");
// Also refuses names that are not real, like "ssssss": the same letter 3
// times in a row, or a word of 4+ letters with no vowel ("Ng" is fine).
// The label is kept for callers that show the message away from the field.
export function nameProblem(label, value) {
    if (!namePattern.test(value)) return "Letters only.";
    const plain = value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    if (/(\p{L})\1\1/u.test(plain) || plain.split(/\s+/).some((word) => word.length >= 4 && !/[aeiouy]/.test(word))) {
        return "Invalid name.";
    }
    return "";
}

// A problem message that also names the account form field it belongs to
// (pages/admin/AccountForm.jsx), so the form can show it under that field.
// It is still a string: `problem || other()` and JSON both work as before.
const fieldProblem = (field, message) => Object.assign(new String(message), { field });
// The 400 answer for a problem from the checks below.
const problemResponse = (res, problem, status = 400) =>
    res.status(status).json({ success: false, message: String(problem), field: problem.field ?? null });

// The personal Gmail an account is recovered with. It must really be a
// Gmail address: the school's own domain receives no mail, so this is the
// only address a locked-out person can be reached at. It may be left blank:
// the person adds their own at login, after linking the authenticator app,
// and confirms it with a code ("Add your Gmail").
// An administrator must have one: it is how they get back in and get login
// codes when the authenticator app is not at hand.
const gmailProblem = (value, role = "") => {
    const mail = String(value ?? "").trim().toLowerCase();
    if (!mail) return role === "admin" ? fieldProblem("gmail", "Personal Gmail is required.") : "";
    if (mail.length > 150 || !emailPattern.test(mail)) return fieldProblem("gmail", "Invalid email address.");
    if (!mail.endsWith("@gmail.com")) return fieldProblem("gmail", "Must end in @gmail.com.");
    return "";
};

// Birthdate and sex. The age is worked out from the birthdate, never stored,
// and has to be one a student or a teacher could really be.
const ageOn = (birthdate, now = new Date()) => {
    const born = new Date(birthdate);
    let age = now.getFullYear() - born.getFullYear();
    const beforeBirthday = now.getMonth() < born.getMonth()
        || (now.getMonth() === born.getMonth() && now.getDate() < born.getDate());
    return beforeBirthday ? age - 1 : age;
};

const personalProblem = ({ birthdate, sex, role }) => {
    // Administrators are not asked for a birthdate or sex.
    if (role === "admin") return "";
    const date = String(birthdate ?? "").trim();
    if (!date) return fieldProblem("birthdate", "Birthdate is required.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(date).getTime())) {
        return fieldProblem("birthdate", "Invalid birthdate.");
    }
    if (new Date(date).getTime() > Date.now()) return fieldProblem("birthdate", "Birthdate cannot be in the future.");
    const age = ageOn(date);
    // Students have a minimum age only (an older, returning learner is fine);
    // teachers and admins are adults.
    if (role === "student" && age < 10) {
        return fieldProblem("birthdate", "Must be at least 10 years old.");
    }
    if (role !== "student" && age < 18) {
        return fieldProblem("birthdate", "Must be at least 18 years old.");
    }
    if (age > 100) return fieldProblem("birthdate", "Invalid birthdate.");
    if (!["male", "female"].includes(String(sex ?? "").trim().toLowerCase())) {
        return fieldProblem("sex", "Select male or female.");
    }
    return "";
};

// Checks the account fields shared by create and update; returns a problem or "".
// strict = false for a status-only change (archive/restore), so an older
// account with a name or email from before these rules can still be switched.
function accountProblem(body, strict = true) {
    const { first_name, last_name, middle_name, email, username } = body;
    const first = cleanName(first_name);
    const last = cleanName(last_name);
    // Blank means "N/A": the person has no middle name, which is kept as NULL.
    const middle = cleanName(middle_name);
    const mail = String(email ?? "").trim();
    // Administrators have no name of their own (see adminName).
    if (body.role === "admin") return loginProblem(mail, username, strict);
    if (!first) return fieldProblem("firstName", "First name is required.");
    if (!last) return fieldProblem("lastName", "Last name is required.");
    if (first.length > 50) return fieldProblem("firstName", "Maximum 50 characters.");
    if (last.length > 50) return fieldProblem("lastName", "Maximum 50 characters.");
    if (middle.length > 50) return fieldProblem("middleName", "Maximum 50 characters.");
    if (strict) {
        const firstBad = nameProblem("First name", first);
        if (firstBad) return fieldProblem("firstName", firstBad);
        const lastBad = nameProblem("Last name", last);
        if (lastBad) return fieldProblem("lastName", lastBad);
        const middleBad = middle ? nameProblem("Middle name", middle) : "";
        if (middleBad) return fieldProblem("middleName", middleBad);
        if (!suffixes.includes(String(body.suffix ?? "").trim())) {
            return fieldProblem("suffix", "Select a suffix or N/A.");
        }
    }
    return loginProblem(mail, username, strict);
}

// The school email and username every account has.
function loginProblem(mail, username, strict) {
    if (!emailPattern.test(mail) || mail.length > 60) return fieldProblem("emailName", "Invalid email address.");
    if (strict && !mail.toLowerCase().endsWith(`@${schoolDomain}`)) return fieldProblem("emailName", `Email must end in @${schoolDomain}.`);
    if (!usernamePattern.test(String(username ?? "").trim())) {
        return fieldProblem("username", "Invalid username.");
    }
    return "";
}

// Administrators (Admin and Super Admin) are not asked for a name: the
// account is shown by its position ("ICT Coordinator"), or its username when
// it has none. Fills the name fields in place, before any check.
function adminName(body) {
    if (body.role !== "admin") return;
    const position = String(body.position ?? "").trim().replace(/\s+/g, " ");
    body.first_name = position || String(body.username ?? "").trim();
    body.middle_name = "";
    body.last_name = "";
    body.suffix = "";
}

// Username, school email and (when new or changed) mobile number already used
// by another account. Returns a problem or "". userId: the account being edited.
async function duplicateProblem(body, userId = null) {
    const [[sameUsername]] = await pool.query("SELECT 1 AS found FROM users WHERE username = ? AND user_id <> ?", [String(body.username ?? "").trim(), userId ?? 0]);
    if (sameUsername) return fieldProblem("username", "Username already exists.");
    const [[sameEmail]] = await pool.query("SELECT 1 AS found FROM users WHERE email = ? AND user_id <> ?", [String(body.email ?? "").trim(), userId ?? 0]);
    if (sameEmail) return fieldProblem("emailName", "School email already exists.");
    const gmail = String(body.recovery_email ?? "").trim().toLowerCase();
    if (gmail) {
        const [[sameGmail]] = await pool.query(
            "SELECT 1 AS found FROM users WHERE LOWER(recovery_email) = ? AND user_id <> ?",
            [gmail, userId ?? 0]
        );
        if (sameGmail) return fieldProblem("gmail", "This Gmail is already used by another account.");
    }
    const phone = normalizePhone(body.contact_number);
    if (phone && await mobileTaken(phone, userId)) return fieldProblem("contactNumber", "Mobile number already exists.");
    return "";
}

// The person's own mobile number belongs to one account. Only checked when it
// is new or changed, so accounts that already share one can still be edited.
// (Guardian numbers may repeat: brothers and sisters share a guardian.)
async function mobileTaken(phone, userId = null) {
    if (userId) {
        const [[current]] = await pool.query("SELECT contact_number FROM user_profiles WHERE user_id = ?", [userId]);
        if (current?.contact_number === phone) return false;
    }
    const [[taken]] = await pool.query("SELECT 1 AS found FROM user_profiles WHERE contact_number = ? AND user_id <> ?", [phone, userId ?? 0]);
    return Boolean(taken);
}

// Column names for import problems (field -> name in the sheet).
const importColumns = { firstName: "First name", lastName: "Last name", emailName: "Email", username: "Username" };

// GET /users/check?username=&email=&contact=&exclude= (admin): what the
// account form checks while the admin types. Nothing is renamed: a taken
// username is reported and the admin edits it.
export async function checkAccountFields(req, res) {
    try {
        const exclude = Number(req.query.exclude) || 0;
        const data = {};
        const username = String(req.query.username ?? "").trim().toLowerCase();
        if (username) {
            const [[same]] = await pool.query("SELECT 1 AS found FROM users WHERE LOWER(username) = ? AND user_id <> ?", [username, exclude]);
            data.username = { taken: Boolean(same) };
        }
        const email = String(req.query.email ?? "").trim().toLowerCase();
        if (email) {
            const [[same]] = await pool.query("SELECT 1 AS found FROM users WHERE LOWER(email) = ? AND user_id <> ?", [email, exclude]);
            data.email = { taken: Boolean(same) };
        }
        const gmail = String(req.query.gmail ?? "").trim().toLowerCase();
        if (gmail) {
            const [[same]] = await pool.query("SELECT 1 AS found FROM users WHERE LOWER(recovery_email) = ? AND user_id <> ?", [gmail, exclude]);
            data.gmail = { taken: Boolean(same) };
        }
        const phone = normalizePhone(req.query.contact);
        if (phone) data.contact = { taken: await mobileTaken(phone, exclude || null) };
        res.json({ success: true, data });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Check account fields error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// A student's LRN: 12 digits that no other account uses (required for a new
// student; older accounts may still have none). Returns a message or "".
const cleanLrn = (value) => String(value ?? "").replace(/\s+/g, "");
async function lrnProblem(body, userId = null) {
    const lrn = cleanLrn(body.lrn);
    if (body.role !== "student") return "";
    if (!lrn) return userId ? "" : fieldProblem("lrn", "LRN is required.");
    if (!/^\d{12}$/.test(lrn)) return fieldProblem("lrn", "LRN must be 12 digits.");
    const [[taken]] = await pool.query(
        `SELECT u.first_name, u.last_name FROM user_profiles p JOIN users u ON u.user_id = p.user_id
         WHERE p.lrn = ? AND p.user_id <> ?`,
        [lrn, userId ?? 0]
    );
    return taken ? fieldProblem("lrn", "LRN already exists.") : "";
}

// A teacher's Employee ID: 4 to 20 letters and numbers that no other account
// uses (required for a new teacher). Saved in capital letters.
const cleanEmployeeId = (value) => String(value ?? "").replace(/\s+/g, "").toUpperCase();
async function employeeIdProblem(body, userId = null) {
    const employeeId = cleanEmployeeId(body.employee_id);
    if (body.role !== "teacher") return "";
    if (!employeeId) return userId ? "" : fieldProblem("employeeId", "Employee ID is required.");
    if (!/^[A-Z0-9]{4,20}$/.test(employeeId)) return fieldProblem("employeeId", "Employee ID: 4 to 20 letters and numbers.");
    const [[taken]] = await pool.query("SELECT 1 AS found FROM user_profiles WHERE employee_id = ? AND user_id <> ?", [employeeId, userId ?? 0]);
    return taken ? fieldProblem("employeeId", "Employee ID already exists.") : "";
}

// An administrator's position ("ICT Coordinator"): optional, up to 80
// letters, numbers, spaces and . , & ( ) / -. Tidies body.position.
function positionProblem(body) {
    if (body.role !== "admin") return "";
    const position = String(body.position ?? "").trim().replace(/\s+/g, " ");
    body.position = position;
    if (position.length > 80) return fieldProblem("position", "Maximum 80 characters.");
    if (position && !/^[\p{L}\p{M}0-9 .,&()/-]+$/u.test(position)) return fieldProblem("position", "Letters, numbers and . , & ( ) / - only.");
    return "";
}

// A teacher's advisory section: one of the sections (Classes & Subjects), at
// most one per teacher and one class adviser per section (the other teachers
// of the section are its subject teachers, from the class lists). It is only
// their main (homeroom) section: the classes they teach, in any grade, still
// come from the class lists. Choosing a section that has an adviser replaces
// them, but only when the form says so (replace_adviser, after its warning).
// An older typed advisory that is not a section is kept as long as it is not
// changed. Tidies body.class_name; returns a problem or "".
async function advisoryProblem(body, userId = null) {
    if (body.role !== "teacher") return "";
    const advisory = String(body.class_name ?? "").trim();
    body.class_name = advisory;
    if (!advisory) return "";
    // Unchanged: always fine, so other details can be edited.
    if (userId) {
        const [[current]] = await pool.query("SELECT class_name FROM user_profiles WHERE user_id = ?", [userId]);
        if ((current?.class_name ?? "") === advisory) return "";
    }
    const [[section]] = await pool.query(
        `SELECT s.name, s.adviser_id, CONCAT_WS(' ', a.first_name, a.last_name) AS adviser, a.status AS adviser_status
         FROM sections s LEFT JOIN users a ON a.user_id = s.adviser_id WHERE s.name = ?`,
        [advisory]
    );
    if (!section) return fieldProblem("advisory", "Choose a section from the list.");
    if (section.adviser_id && Number(section.adviser_id) !== Number(userId ?? 0) && body.replace_adviser !== true) {
        return fieldProblem("advisory", `${section.name} already has an adviser: ${section.adviser}${section.adviser_status === "inactive" ? " (archived account)" : ""}.`);
    }
    body.class_name = section.name;
    return "";
}

// Keeps the section's adviser (shown on the schedule) the same as the
// teacher's advisory: the one chosen gets them, any other they had loses them.
// A section with another adviser changes hands only with replace_adviser: the
// one before loses it as their advisory too, and is told in School Mail.
// An old typed advisory that is not a section changes nothing here.
async function syncAdvisory(userId, body, db = pool) {
    if (body.role !== "teacher") return;
    const advisory = String(body.class_name ?? "").trim();
    let section = null;
    if (advisory) {
        [[section]] = await db.query("SELECT name, adviser_id FROM sections WHERE name = ?", [advisory]);
        if (!section) return;
    }
    await db.query("UPDATE sections SET adviser_id = NULL WHERE adviser_id = ? AND name <> ?", [userId, advisory]);
    if (!section) return;
    const previous = section.adviser_id && Number(section.adviser_id) !== Number(userId) ? section.adviser_id : null;
    if (previous && body.replace_adviser !== true) return;
    await db.query("UPDATE sections SET adviser_id = ? WHERE name = ?", [userId, section.name]);
    if (previous) {
        await db.query("UPDATE user_profiles SET class_name = NULL WHERE user_id = ? AND class_name = ?", [previous, section.name]);
        await notifyBySchoolMail(previous, {
            subject: `You are no longer the adviser of ${section.name}.`,
            body: `Another teacher is now the class adviser of ${section.name}. Your classes and subjects are not changed.\n\nIf this is a mistake, contact your school administrator.`,
        });
    }
}

// GET /users/advisory-sections (admin): the account form's advisory choice,
// every section with active classes, by grade level, with its adviser.
export async function getAdvisorySections(req, res) {
    try {
        const [rows] = await pool.query(
            `SELECT s.name, s.grade_level, s.adviser_id, CONCAT_WS(' ', a.first_name, a.last_name) AS adviser
             FROM sections s LEFT JOIN users a ON a.user_id = s.adviser_id
             WHERE EXISTS (SELECT 1 FROM classes c WHERE c.name = s.name AND c.status = 'active')
             ORDER BY s.grade_level, s.name`
        );
        res.json({ success: true, data: rows });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Advisory sections error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// An admin cannot lock themselves out, and the school always keeps at least
// one active administrator. Returns a message or "".
async function adminLockoutProblem(req, targetId, nextRole, nextStatus) {
    const [[target]] = await pool.query("SELECT role, status FROM users WHERE user_id = ?", [targetId]);
    if (!target) return "";
    const staysActiveAdmin = nextRole === "admin" && nextStatus === "active";
    if (Number(targetId) === Number(req.user.user_id) && !staysActiveAdmin) {
        return "Cannot archive or demote your own account.";
    }
    if (target.role === "admin" && target.status === "active" && !staysActiveAdmin) {
        const [[others]] = await pool.query(
            "SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND status = 'active' AND user_id <> ?",
            [targetId]
        );
        if (others.n === 0) return "At least 1 active administrator is required.";
    }
    return "";
}

// The contact details (required in the account form): Philippine mobile numbers (saved as
// 09XXXXXXXXX whatever the admin typed, e.g. +63 917 123 4567) and a
// guardian name with letters only. Fixes body in place; returns a message or "".
function profileProblem(body) {
    // Required: a mobile number for everyone; guardian and address for students.
    const isStudent = body.role === "student";
    const required = isStudent
        ? [["contact_number", "contactNumber", "Mobile number"], ["guardian_name", "guardianName", "Guardian's name"], ["guardian_contact", "guardianContact", "Guardian's mobile number"], ["address", "address", "Home address"]]
        : [["contact_number", "contactNumber", "Mobile number"]];
    const missing = required.find(([key]) => !String(body[key] ?? "").trim());
    if (missing) return fieldProblem(missing[1], `${missing[2]} is required.`);
    for (const [key, field] of [["contact_number", "contactNumber"], ["guardian_contact", "guardianContact"]]) {
        const value = String(body[key] ?? "").trim();
        if (!value) { body[key] = ""; continue; }
        const phone = normalizePhone(value);
        if (!phone) return fieldProblem(field, "Invalid mobile number.");
        body[key] = phone;
    }
    const guardian = cleanName(body.guardian_name);
    if (guardian.length > 100) return fieldProblem("guardianName", "Maximum 100 characters.");
    if (String(body.address ?? "").trim().length > 200) return fieldProblem("address", "Maximum 200 characters.");
    if (String(body.class_name ?? "").trim().length > 60) return fieldProblem("advisory", "Maximum 60 characters.");
    const guardianBad = guardian && nameProblem("Guardian's name", guardian);
    if (guardianBad) return fieldProblem("guardianName", guardianBad);
    body.guardian_name = guardian;
    return "";
}

// Inserts or updates the profile row that holds details `users` has no columns for.
// Classes and subjects come from enrollment, so the only class detail kept
// here is a teacher's advisory section; an administrator has a position.
// db: a connection inside a transaction.
async function saveProfile(userId, body, db = pool) {
    await db.query(
        `INSERT INTO user_profiles
            (user_id, class_name, lrn, employee_id, position, assignment, contact_number, address, guardian_name, guardian_contact)
         VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            class_name = VALUES(class_name),
            lrn = VALUES(lrn),
            employee_id = COALESCE(VALUES(employee_id), employee_id),
            position = VALUES(position),
            assignment = NULL,
            contact_number = VALUES(contact_number),
            address = VALUES(address),
            guardian_name = VALUES(guardian_name),
            guardian_contact = VALUES(guardian_contact)`,
        [
            userId,
            body.role === "teacher" ? String(body.class_name ?? "").trim().slice(0, 100) || null : null,
            body.role === "student" ? cleanLrn(body.lrn) || null : null,
            body.role === "teacher" ? cleanEmployeeId(body.employee_id) || null : null,
            body.role === "admin" ? String(body.position ?? "").trim().slice(0, 80) || null : null,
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
        // Only the System Owner sees the owner account.
        const owner = await isOwner(req.user.user_id);
        // Permanently deleted (anonymized) accounts are not listed anywhere.
        const [users] = await pool.query(`${userSelect} WHERE p.deleted_at IS NULL ${owner ? "" : "AND COALESCE(p.is_owner, 0) = 0"} ORDER BY u.user_id DESC`);

        res.status(200).json({
            success: true,
            data: users.map((user) => withoutLoginData(user, owner))
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Error getting users:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load users."
        });
    }
}


// A new account's temporary password. Students and teachers: last name + LRN
// / Employee ID, made here (the page cannot choose it). Admins: the random
// password from the page.
const personalRole = (role) => role === "student" || role === "teacher";
export const newAccountPassword = (body) => (personalRole(body.role)
    ? personalTemporaryPassword(body.last_name, body.role === "student" ? cleanLrn(body.lrn) : cleanEmployeeId(body.employee_id))
    : body.password);

// Everything a new account is checked for, in Add account and for each
// student of a batch registration (batch.controller.js). Tidies body in
// place. Returns { problem, status } or null when it can be created.
export async function newAccountProblem(body) {
    adminName(body);
    body.first_name = cleanName(body.first_name);
    body.last_name = cleanName(body.last_name);
    body.middle_name = cleanName(body.middle_name);
    const { first_name, last_name, email, username, role } = body;
    const status = body.status || "active";
    const personal = personalRole(role);
    const password = newAccountPassword(body);

    if (!first_name || (!last_name && role !== "admin") || !email || !username || (!personal && !password) || !role) {
        return { problem: "All fields are required.", status: 400 };
    }
    if (!["admin", "teacher", "student"].includes(role)) return { problem: "Invalid role.", status: 400 };
    if (!["active", "inactive"].includes(status)) return { problem: messages.invalidStatus, status: 400 };

    const problem = accountProblem(body)
        || personalProblem(body)
        || gmailProblem(body.recovery_email, body.role)
        || profileProblem(body)
        || await lrnProblem(body)
        || await employeeIdProblem(body)
        || positionProblem(body)
        || await advisoryProblem(body);
    if (problem) return { problem, status: 400 };
    const passwordIssue = personal ? "" : passwordProblem(password, { minLength: minLengthFor({ role }) });
    if (passwordIssue) return { problem: passwordIssue, status: 400 };

    const duplicate = await duplicateProblem(body);
    if (duplicate) return { problem: duplicate, status: 409 };
    return null;
}

// Saves an account that passed newAccountProblem; returns its user_id. Every
// new account changes its temporary password at first login.
// db: a connection inside a transaction.
export async function insertNewAccount(body, hashedPassword, db = pool) {
    const [result] = await db.query(
        `INSERT INTO users
            (first_name, middle_name, last_name, suffix, birthdate, sex,
             email, recovery_email, username, password, role, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            String(body.first_name).trim(),
            orNull(body.middle_name),
            String(body.last_name).trim(),
            orNull(body.suffix),
            orNull(body.birthdate),
            orNull(body.sex)?.toLowerCase() ?? null,
            String(body.email).trim(),
            String(body.recovery_email ?? "").trim().toLowerCase() || null,
            String(body.username).trim(),
            hashedPassword,
            body.role,
            body.status || "active"
        ]
    );
    await saveProfile(result.insertId, body, db);
    // super_admin: a Super Admin (System Owner) made by another one; createUser
    // checks who is asking before it gets here.
    await db.query(
        "UPDATE user_profiles SET must_change_password = 1, password_updated_at = NOW(), is_owner = ? WHERE user_id = ?",
        [body.role === "admin" && body.super_admin === true ? 1 : 0, result.insertId]
    );
    await syncAdvisory(result.insertId, body, db);
    return result.insertId;
}

// CREATE USER
export async function createUser(req, res) {
    try {
        // A Super Admin account: an administrator who is also a System Owner.
        // Only a Super Admin may make one (protectAdminAccounts already keeps
        // every administrator account to them; checked again here).
        const superAdmin = req.body.role === "admin" && req.body.super_admin === true;
        req.body.super_admin = superAdmin;
        if (superAdmin && !(await isOwner(req.user.user_id))) {
            return res.status(403).json({ success: false, message: "Only a Super Admin can create a Super Admin account." });
        }
        const issue = await newAccountProblem(req.body);
        if (issue) return problemResponse(res, issue.problem, issue.status);
        const { first_name, last_name, email, username } = req.body;
        const password = newAccountPassword(req.body);

        const hashedPassword = await bcrypt.hash(password, 10);
        const userId = await insertNewAccount(req.body, hashedPassword);
        await logActivity(req, superAdmin ? "Super Admin account created" : "Account created", `${first_name} ${last_name}`.trim(), "User");
        await notifyBySchoolMail(userId, schoolMailNotices.welcome({ email: String(email).trim(), username: String(username).trim() }));

        const [users] = await pool.query(`${userSelect} WHERE u.user_id = ?`, [userId]);
        users[0] = withoutLoginData(users[0], await isOwner(req.user.user_id));

        res.status(201).json({
            success: true,
            message: "User created.",
            // Shown once in the "Account created" pop-up.
            temporary_password: password,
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
        "SELECT u.first_name, u.last_name, u.email, u.username, u.role, p.lrn, p.employee_id FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id"
    );
    const byLrn = new Map(existing.filter((user) => user.lrn).map((user) => [user.lrn, user]));
    const lrnsInFile = new Set();
    const byEmployeeId = new Map(existing.filter((user) => user.employee_id).map((user) => [user.employee_id, user]));
    const employeeIdsInFile = new Set();
    const usedUsernames = new Set(existing.map((user) => user.username.toLowerCase()));
    const usedEmails = new Set(existing.map((user) => user.email.toLowerCase()));
    const people = new Map(existing.map((user) => [personKey(user.role, user.first_name, user.last_name), user]));
    const [sectionRows] = await pool.query("SELECT DISTINCT name FROM classes WHERE status = 'active'");
    const sections = new Map(sectionRows.map((row) => [row.name.trim().toLowerCase(), row.name]));
    const inFile = new Set();

    return input.map((raw, index) => {
        const row = {
            line: Number(raw.line) || index + 2,
            first_name: cleanName(raw.first_name),
            last_name: cleanName(raw.last_name),
            role: roleFrom(raw.role),
            section: cleanText(raw.section),
            email: cleanText(raw.email).toLowerCase(),
            username: cleanText(raw.username),
            lrn: cleanLrn(raw.lrn),
            employee_id: cleanEmployeeId(raw.employee_id),
            contact_number: cleanText(raw.contact_number),
            guardian_name: cleanText(raw.guardian_name),
            guardian_contact: cleanText(raw.guardian_contact),
            address: cleanText(raw.address).slice(0, 200)
        };
        const fail = (message) => ({ ...row, status: "problem", message });
        const skip = (message) => ({ ...row, status: "skipped", message });

        if (!row.first_name || !row.last_name) return fail("First and last name are required.");
        if (!row.role) return fail(`Invalid role: ${cleanText(raw.role)}.`);
        if (row.role !== "student") row.lrn = "";
        if (row.role !== "teacher") row.employee_id = "";
        // Names: letters only (checked here so the sheet names the column).
        for (const [key, label] of [["first_name", "First name"], ["last_name", "Last name"]]) {
            const bad = nameProblem(label, row[key]);
            if (bad) return fail(`${label}: ${bad}`);
        }
        if (row.role === "student" && !row.lrn) return fail("LRN is required.");
        if (row.lrn && !/^\d{12}$/.test(row.lrn)) return fail("LRN must be 12 digits.");
        if (row.role === "teacher" && !row.employee_id) return fail("Employee ID is required.");
        if (row.employee_id && !/^[A-Z0-9]{4,20}$/.test(row.employee_id)) return fail("Employee ID: 4 to 20 letters and numbers.");
        if (row.employee_id && byEmployeeId.has(row.employee_id)) return skip(`Already has an account (${byEmployeeId.get(row.employee_id).username}).`);
        if (row.employee_id && employeeIdsInFile.has(row.employee_id)) return skip("This Employee ID is listed more than once in this file.");
        if (row.employee_id) employeeIdsInFile.add(row.employee_id);
        if (row.lrn && byLrn.has(row.lrn)) return skip(`Already has an account (${byLrn.get(row.lrn).username}).`);
        if (row.lrn && lrnsInFile.has(row.lrn)) return skip("This LRN is listed more than once in this file.");
        if (row.lrn) lrnsInFile.add(row.lrn);
        const key = personKey(row.role, row.first_name, row.last_name);
        if (inFile.has(key)) return skip("Listed more than once in this file.");
        inFile.add(key);
        const match = people.get(key);
        if (match) return skip(`Already has an account (${match.username}).`);

        if (row.username) {
            if (usedUsernames.has(row.username.toLowerCase())) return fail("Username already exists.");
        } else {
            // first.last with no number added; a taken one needs a username in the sheet.
            row.username = `${usernamePart(row.first_name)}.${usernamePart(row.last_name)}`.slice(0, 30);
            if (row.username.length < 3) return fail("Username is required.");
            if (usedUsernames.has(row.username) || usedEmails.has(`${row.username}@${schoolDomain}`)) return fail(`Username already exists: ${row.username}.`);
        }
        if (!row.email) row.email = `${row.username.toLowerCase()}@${schoolDomain}`;
        else if (usedEmails.has(row.email)) return fail("Email already exists.");

        // The sheet has no fields under the message, so the column is named.
        const problem = accountProblem(row);
        if (problem) return fail(importColumns[problem.field] ? `${importColumns[problem.field]}: ${problem}` : problem);
        // Contact details: checked when given (saved as 09XXXXXXXXX); a row
        // without them is still imported, with a reminder to add them.
        for (const [key, label] of [["contact_number", "Mobile number"], ["guardian_contact", "Guardian's mobile number"]]) {
            if (!row[key]) continue;
            const phone = normalizePhone(row[key]);
            if (!phone) return fail(`${label}: Invalid mobile number.`);
            row[key] = phone;
        }
        row.guardian_name = cleanName(row.guardian_name);
        if (row.guardian_name) {
            const bad = nameProblem("Guardian's name", row.guardian_name);
            if (bad) return fail(`Guardian's name: ${bad}`);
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
        return res.status(400).json({ success: false, message: "No accounts in file." });
    }
    if (input.length > importLimit) {
        return res.status(400).json({ success: false, message: `Maximum ${importLimit} accounts per import.` });
    }

    const connection = await pool.getConnection();
    try {
        const checked = await checkImportRows(input);
        if (req.body.preview) {
            return res.status(200).json({ success: true, data: checked });
        }

        const ready = checked.filter((row) => row.status === "ready");
        if (!ready.length) {
            return res.status(400).json({ success: false, message: "No valid rows to import." });
        }

        // Last name + LRN / Employee ID, changed at first login.
        for (const row of ready) row.password = personalTemporaryPassword(row.last_name, row.role === "student" ? row.lrn : row.employee_id);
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
                `INSERT INTO user_profiles (user_id, class_name, lrn, employee_id, contact_number, guardian_name, guardian_contact, address, must_change_password, password_updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, NOW())`,
                [row.user_id, row.role === "teacher" ? row.section.slice(0, 100) || null : null, row.lrn || null, row.employee_id || null,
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
        for (const row of ready) {
            if (row.user_id) await notifyBySchoolMail(row.user_id, schoolMailNotices.welcome({ email: row.email, username: row.username }));
        }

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
        res.status(500).json({ success: false, message: "Import failed. Nothing saved." });
    } finally {
        connection.release();
    }
}


// DELETE (admin): archives the account instead; see Records > Archived Accounts.

export async function deleteUser(req, res) {
    // Nothing is deleted: the account is archived and can be
    // restored from Records > Archived Accounts.
    try {
        const [[user]] = await pool.query("SELECT user_id, username, first_name, last_name, role, status FROM users WHERE user_id = ?", [req.params.id]);
        if (!user) return res.status(404).json({ success: false, message: "User not found." });
        if (user.role === "admin") return res.status(400).json({ success: false, message: "Administrator accounts cannot be archived here." });
        if (Number(user.user_id) === Number(req.user.user_id)) return res.status(400).json({ success: false, message: "Cannot archive or demote your own account." });
        await pool.query("UPDATE users SET status = 'inactive' WHERE user_id = ?", [user.user_id]);
        await pool.query(
            `INSERT INTO user_profiles (user_id, archived_at, archived_by) VALUES (?, NOW(), ?)
             ON DUPLICATE KEY UPDATE archived_at = COALESCE(archived_at, NOW()), archived_by = COALESCE(archived_by, VALUES(archived_by))`,
            [user.user_id, req.user.user_id]
        );
        await logActivity(req, "Account archived", `${user.first_name} ${user.last_name} (${user.username})`, "User");
        res.status(200).json({ success: true, message: "Account archived." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Archive user error:", error);
        res.status(500).json({ success: false, message: "Failed to archive the account." });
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
        await notifyBySchoolMail(user.user_id, schoolMailNotices.accountUnlocked());
        res.json({ success: true, message: "Account unlocked." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Unlock user error:", error);
        res.status(500).json({ success: false, message: "Failed to unlock the account." });
    }
}

// RESET AUTHENTICATOR (admin): for a lost or replaced phone. The app and its
// backup codes stop working; the person links a new app at their next login.
export async function removeUserAuthenticator(req, res) {
    try {
        const [[user]] = await pool.query("SELECT user_id, username, first_name, last_name FROM users WHERE user_id = ?", [req.params.id]);
        if (!user) return res.status(404).json({ success: false, message: "User not found." });
        await pool.query(
            "UPDATE user_profiles SET totp_secret = NULL, totp_pending_secret = NULL, totp_enabled_at = NULL, totp_last_step = NULL WHERE user_id = ?",
            [user.user_id]
        );
        await removeBackupCodes(user.user_id);
        await logActivity(req, "Authenticator reset by admin", `${user.first_name} ${user.last_name} (${user.username})`, "Security");
        // With OTP_CHANNEL=authenticator they link a new app at their next login.
        await notifyBySchoolMail(user.user_id, schoolMailNotices.authenticatorReset());
        res.json({ success: true, message: "Authenticator reset." });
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
            return res.status(400).json({ success: false, message: "Photo must be PNG, JPG or WebP, max 2 MB." });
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
        const owner = await isOwner(req.user.user_id);
        if (users.length === 0 || (users[0].is_owner && !owner)) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }
        const [[photo]] = await pool.query("SELECT avatar FROM user_profiles WHERE user_id = ?", [id]);
        users[0] = withoutLoginData(users[0], owner);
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
            message: "Failed to load user."
        });
    }
}


// RESET PASSWORD
export async function resetPassword(req, res) {
    try {
        const { id } = req.params;
        const [[target]] = await pool.query(
            `SELECT u.role, u.first_name, u.last_name, p.is_owner, p.lrn, p.employee_id
             FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id WHERE u.user_id = ?`,
            [id]
        );
        if (!target) return res.status(404).json({ success: false, message: "User not found." });

        // from_name: the password is the person's own name ("Maria.Santos"),
        // worked out here rather than taken from the page, so a weak password
        // can never simply be posted. It skips the strength rule the same way
        // a new account's first password does, and must be changed at the
        // next login, which is not the admin's to turn off.
        const fromName = req.body.from_name === true;
        const new_password = fromName
            ? nameTemporaryPassword(target.first_name, target.last_name, target.lrn || target.employee_id || "")
            : req.body.new_password;
        const mustChangePassword = fromName || req.body.must_change_password ? 1 : 0;

        if (!new_password) {
            return res.status(400).json({
                success: false,
                message: "New password is required."
            });
        }

        if (!fromName) {
            const passwordIssue = passwordProblem(new_password, { minLength: minLengthFor(target) });
            if (passwordIssue) {
                return res.status(400).json({ success: false, message: passwordIssue });
            }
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

        await notifyBySchoolMail(id, schoolMailNotices.passwordResetByAdmin());
        const name = `${users[0].first_name} ${users[0].last_name}`;
        await logActivity(
            req,
            "Password reset",
            mustChangePassword ? `${name} • Change required on next login` : name,
            "Security"
        );

        res.status(200).json({
            success: true,
            message: "Password reset."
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

        // An administrator's name is filled in below (adminName).
        if (
            (!first_name && role !== "admin") ||
            (!last_name && role !== "admin") ||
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
                message: "Invalid role."
            });
        }

        const allowedStatus = ["active", "inactive"];

        if (!allowedStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: messages.invalidStatus
            });
        }

        // A permanently deleted (anonymized) account can't be edited.
        const [existingUser] = await pool.query(
            "SELECT u.user_id, u.status, u.role, u.recovery_email, u.first_name, u.last_name FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id WHERE u.user_id = ? AND p.deleted_at IS NULL",
            [id]
        );

        if (existingUser.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }
        // A role is set when the account is created and never changes.
        if (role !== existingUser[0].role) {
            return res.status(400).json({ success: false, message: "Role can't be changed." });
        }
        const fullEdit = req.body.profile !== false;
        // An administrator's name follows their position (or username); a
        // status-only change (archive, restore) leaves it as it is.
        if (fullEdit) {
            adminName(req.body);
        } else if (role === "admin") {
            req.body.first_name = existingUser[0].first_name;
            req.body.last_name = existingUser[0].last_name;
        }
        req.body.first_name = cleanName(req.body.first_name);
        req.body.last_name = cleanName(req.body.last_name);
        req.body.middle_name = cleanName(req.body.middle_name);

        const problem = accountProblem(req.body, fullEdit)
            || (fullEdit ? personalProblem(req.body) : "")
            || (fullEdit ? gmailProblem(req.body.recovery_email, role) : "")
            || (fullEdit ? profileProblem(req.body) : "")
            || await adminLockoutProblem(req, id, role, status)
            || (fullEdit ? await lrnProblem(req.body, id) : "")
            || (fullEdit ? await employeeIdProblem(req.body, id) : "")
            || (fullEdit ? positionProblem(req.body) : "")
            || (fullEdit ? await advisoryProblem(req.body, id) : "");
        if (problem) return problemResponse(res, problem);

        // A status-only change sends no contact number, so only the username and email are checked.
        const duplicate = await duplicateProblem(fullEdit ? req.body : { ...req.body, contact_number: null }, id);
        if (duplicate) return problemResponse(res, duplicate, 409);

        await pool.query(
            fullEdit
                ? `UPDATE users
                   SET first_name = ?, middle_name = ?, last_name = ?, suffix = ?,
                       birthdate = ?, sex = ?, email = ?, recovery_email = ?,
                       username = ?, role = ?, status = ?
                   WHERE user_id = ?`
                : `UPDATE users
                   SET first_name = ?, last_name = ?, email = ?,
                       username = ?, role = ?, status = ?
                   WHERE user_id = ?`,
            fullEdit
                ? [
                    req.body.first_name,
                    orNull(req.body.middle_name),
                    req.body.last_name,
                    orNull(req.body.suffix),
                    orNull(req.body.birthdate),
                    orNull(req.body.sex)?.toLowerCase() ?? null,
                    String(email).trim(),
                    String(req.body.recovery_email ?? "").trim().toLowerCase() || null,
                    String(username).trim(),
                    role,
                    status,
                    id,
                ]
                : [req.body.first_name, req.body.last_name, String(email).trim(), String(username).trim(), role, status, id]
        );

        // Archiving (status inactive) moves the account to Records > Archived
        // Accounts: who and when. Restoring takes it out again.
        if (existingUser[0].status !== status) {
            await pool.query(
                `INSERT INTO user_profiles (user_id, archived_at, archived_by) VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE archived_at = VALUES(archived_at), archived_by = VALUES(archived_by)`,
                status === "inactive" ? [id, new Date(), req.user.user_id] : [id, null, null]
            );
        }

        // The personal Gmail is on users, not the profile, and is only ever
        // set here; a change is told like a changed mobile number.
        const gmailBefore = existingUser[0].recovery_email ?? null;
        const gmailAfter = fullEdit ? String(req.body.recovery_email ?? "").trim().toLowerCase() || null : gmailBefore;
        if (gmailBefore && gmailAfter && gmailAfter !== gmailBefore) {
            await notifyBySchoolMail(id, schoolMailNotices.gmailChanged(maskEmail(gmailAfter)));
        }

        // Status-only toggles (archive/restore) do not send profile fields.
        if (req.body.profile !== false) {
            const [[before]] = await pool.query("SELECT contact_number FROM user_profiles WHERE user_id = ?", [id]);
            await saveProfile(id, req.body);
            await syncAdvisory(id, req.body);
            if (req.body.contact_number && before?.contact_number && before.contact_number !== req.body.contact_number) {
                await notifyBySchoolMail(id, schoolMailNotices.mobileChanged(phoneHint(req.body.contact_number)));
            }
        }

        const name = `${req.body.first_name} ${req.body.last_name}`.trim();
        const previousStatus = existingUser[0].status;
        await logActivity(
            req,
            previousStatus !== status
                ? status === "active" ? "Account restored" : "Account archived"
                : "Account updated",
            name,
            "User"
        );

        const [users] = await pool.query(`${userSelect} WHERE u.user_id = ?`, [id]);
        users[0] = withoutLoginData(users[0], await isOwner(req.user.user_id));

        res.status(200).json({
            success: true,
            message: "User updated.",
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
// ARCHIVE USER (the older /deactivate path)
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

        await logActivity(req, "Account archived", `User #${id}`, "User");

        res.status(200).json({
            success: true,
            message: "Account archived."
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Archive user error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to archive the account."
        });
    }
}
