import bcrypt from "bcrypt";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// Adds the demo logins (admin, teacher123, student123, and the second pair
// teacher456 and student456 for testing teacher-to-teacher and
// student-to-student messages) to a fresh database, so a new copy of the project can log in and the example data
// (npm run seed:examples) has an admin to attach its records to.
// Accounts whose username or email already exists are left alone.
//
// Run with: npm run seed:demo (after npm run migrate)

// Same password rule as seedExamples.js: SEED_EXAMPLE_PASSWORD in .env, with
// the default "Srtvhs@2026" (it meets the password rule) only allowed outside production.
const password = process.env.SEED_EXAMPLE_PASSWORD || (process.env.NODE_ENV === "production" ? "" : "Srtvhs@2026");
if (!password) {
    console.error("Set SEED_EXAMPLE_PASSWORD in .env before adding demo accounts in production.");
    process.exit(1);
}

const accounts = [
    { first: "System", last: "Administrator", username: "admin", email: "admin12345@srtvhs.edu.ph", role: "admin" },
    { first: "Rowena", last: "Aquino", username: "teacher123", email: "teacher123@srtvhs.edu.ph", role: "teacher" },
    { first: "Kyla Marie", last: "Bernardo", username: "student123", email: "student123@srtvhs.edu.ph", role: "student" },
    { first: "Ma. Teresa", last: "Valdez", username: "teacher456", email: "teacher456@srtvhs.edu.ph", role: "teacher" },
    { first: "Rafael", last: "Domingo", username: "student456", email: "student456@srtvhs.edu.ph", role: "student" },
];

async function seedDemoAccounts() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        const hash = await bcrypt.hash(password, 10);
        for (const { first, last, username, email, role } of accounts) {
            const [[existing]] = await db.query("SELECT user_id FROM users WHERE username = ? OR email = ?", [username, email]);
            if (existing) {
                console.log(`${username}: already exists, skipped.`);
                continue;
            }
            await db.query(
                "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, ?, 'active')",
                [first, last, email, username, hash, role]
            );
            console.log(`${username}: added (${role}).`);
        }
        console.log(`Log in with admin, teacher123, student123, teacher456 or student456, password ${password}.`);
    } finally {
        await db.end();
    }
}

seedDemoAccounts().catch((error) => {
    console.error("Adding demo accounts failed:", error.message);
    process.exit(1);
});
