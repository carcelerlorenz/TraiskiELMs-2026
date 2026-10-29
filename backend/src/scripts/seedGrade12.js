import bcrypt from "bcrypt";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// Adds Grade 12 STEM from the school's real class schedule (Room 2B,
// section Aristotle, adviser R. Silva): its subjects, teachers, classes with
// their meeting times, and three demo students. The schedule only gives the
// teachers' initials, so their first names are the initials until the school
// shares its records. Anything that already exists is left alone.
//
// Run with: npm run seed:grade12 (after npm run seed:demo)

const password = process.env.SEED_EXAMPLE_PASSWORD || (process.env.NODE_ENV === "production" ? "" : "Srtvhs@2026");
if (!password) {
    console.error("Set SEED_EXAMPLE_PASSWORD in .env before adding demo accounts in production.");
    process.exit(1);
}

const section = "STEM 12-Aristotle";
const gradeLevel = "Grade 12 STEM";

// [username, first name, last name]
const teachers = [
    ["r.silva", "R.", "Silva"],
    ["r.payod", "R.", "Payod"],
    ["l.matoguina", "L.", "Matoguina"],
    ["k.pecjo", "K.", "Pecjo"],
    ["m.lachica", "M.", "Lachica"],
    ["r.royo", "R.", "Royo"],
];

// [code, name, teacher, schedule]. Schedules are "days • usual time", with
// the days at another time in brackets. The 7:30-10:00 AM asynchronous
// period is not listed.
const subjects = [
    ["GENCHEM1", "General Chemistry 1", "r.silva", "Mon, Tue, Wed, Thu & Fri • 10:00 AM (Tue 11:00 AM)"],
    ["GENPHYS1", "General Physics 1", "r.payod", "Mon, Tue, Wed, Thu & Fri • 1:00 PM (Mon 11:00 AM, Fri 4:00 PM)"],
    ["CPAR", "Contemporary Philippine Arts from the Regions", "l.matoguina", "Mon, Tue, Wed, Thu & Fri • 2:00 PM (Mon 1:00 PM, Fri 3:00 PM)"],
    ["ENTREP", "Entrepreneurship", "k.pecjo", "Mon, Tue, Wed, Thu & Fri • 3:00 PM (Mon & Fri 2:00 PM, Thu 11:00 AM)"],
    ["III", "Inquiries, Investigations and Immersion", "m.lachica", "Mon, Tue, Wed & Thu • 3:00 PM (Tue 10:00 AM, Wed 4:00 PM, Thu until 5:00 PM)"],
    ["HGP", "Homeroom Guidance Program", "r.silva", "Wed • 11:00 AM"],
    ["HOPE", "Health Optimizing Physical Education", "r.royo", "Fri • 11:00 AM to 1:00 PM"],
];

// Demo students, so Grade 12 can be tried out (password as above).
const students = [
    ["carlos.dimaculangan", "Carlos", "Dimaculangan"],
    ["jessa.manalo", "Jessa", "Manalo"],
    ["paolo.villareal", "Paolo", "Villareal"],
];

async function seedGrade12() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        const hash = await bcrypt.hash(password, 10);
        const added = { accounts: 0, subjects: 0, classes: 0 };
        await db.beginTransaction();

        const userIds = {};
        for (const [username, first, last, role] of [
            ...teachers.map((row) => [...row, "teacher"]),
            ...students.map((row) => [...row, "student"]),
        ]) {
            const email = `${username}@srtvhs.edu.ph`;
            const [[existing]] = await db.query("SELECT user_id FROM users WHERE username = ? OR email = ?", [username, email]);
            if (existing) {
                userIds[username] = existing.user_id;
                continue;
            }
            const [result] = await db.query(
                "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, ?, 'active')",
                [first, last, email, username, hash, role]
            );
            userIds[username] = result.insertId;
            added.accounts += 1;
        }
        // R. Silva is the section's adviser.
        await db.query(
            `INSERT INTO user_profiles (user_id, class_name) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE class_name = COALESCE(class_name, VALUES(class_name))`,
            [userIds["r.silva"], section]
        );

        const classIds = [];
        for (const [code, name, teacher, schedule] of subjects) {
            let [[subject]] = await db.query("SELECT subject_id FROM subjects WHERE subject_code = ?", [code]);
            if (!subject) {
                const [result] = await db.query(
                    "INSERT INTO subjects (subject_code, subject_name, grade_level, status) VALUES (?, ?, ?, 'active')",
                    [code, name, gradeLevel]
                );
                subject = { subject_id: result.insertId };
                added.subjects += 1;
            }
            const [[existing]] = await db.query("SELECT class_id FROM classes WHERE name = ? AND subject_id = ?", [section, subject.subject_id]);
            if (existing) {
                classIds.push(existing.class_id);
                continue;
            }
            const [result] = await db.query(
                "INSERT INTO classes (name, subject_id, teacher_id, schedule, status) VALUES (?, ?, ?, ?, 'active')",
                [section, subject.subject_id, userIds[teacher], schedule]
            );
            classIds.push(result.insertId);
            added.classes += 1;
        }

        await db.query(
            "INSERT IGNORE INTO class_enrollments (class_id, student_id) VALUES ?",
            [classIds.flatMap((classId) => students.map(([username]) => [classId, userIds[username]]))]
        );
        await db.commit();

        console.log(added.accounts || added.subjects || added.classes
            ? `Grade 12: added ${added.accounts} accounts, ${added.subjects} subjects, ${added.classes} ${section} classes.`
            : "Grade 12 is already in the database.");
    } catch (error) {
        await db.rollback().catch(() => {});
        throw error;
    } finally {
        await db.end();
    }
}

seedGrade12().catch((error) => {
    console.error("Adding Grade 12 failed (nothing was saved):", error.message);
    process.exit(1);
});
