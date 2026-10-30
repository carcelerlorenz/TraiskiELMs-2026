import bcrypt from "bcrypt";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { temporaryPassword } from "../utils/passwordRules.js";

dotenv.config();

// Creates the System Owner (super admin): the one administrator who can
// create and change administrator accounts. Logs in only through the hidden
// "System owner login" pop-up (never the normal login page) as "owner" with
// the temporary password printed below, and must choose a new password at
// first login. Runs once; an existing owner is left alone.
//
// Run with: npm run seed:owner (after npm run migrate)
// Lost the owner's password? npm run seed:owner -- --reset prints a new
// temporary one (run it on the server only; it needs the database login).
// With more than one Super Admin (User Management > Add account), name the
// one to reset: npm run seed:owner -- --reset juan.delacruz (else the first).

const reset = process.argv.includes("--reset");
const resetUsername = reset ? process.argv[process.argv.indexOf("--reset") + 1] ?? null : null;

async function seedOwner() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        const [[existing]] = await db.query(
            `SELECT u.username FROM users u JOIN user_profiles p ON p.user_id = u.user_id
             WHERE p.is_owner = 1 ${resetUsername ? "AND u.username = ?" : ""} ORDER BY u.user_id LIMIT 1`,
            resetUsername ? [resetUsername] : []
        );
        if (resetUsername && !existing) {
            console.log(`No Super Admin with the username ${resetUsername}. Nothing changed.`);
            return;
        }
        if (existing && reset) {
            const password = temporaryPassword(12);
            await db.query("UPDATE users SET password = ? WHERE username = ?", [await bcrypt.hash(password, 10), existing.username]);
            await db.query(
                `UPDATE user_profiles p JOIN users u ON u.user_id = p.user_id
                 SET p.must_change_password = 1, p.password_updated_at = NOW(), p.tokens_valid_after = NOW()
                 WHERE u.username = ?`,
                [existing.username]
            );
            await db.query("DELETE FROM login_failures WHERE bucket LIKE ?", [`%${existing.username}%`]);
            console.log("New temporary password for the System Owner:");
            console.log(`  Username: ${existing.username}`);
            console.log(`  Temporary password: ${password}`);
            console.log("Copy it now; it is shown only once. You will choose your own password at login.");
            return;
        }
        if (existing) {
            console.log(`The System Owner already exists (username: ${existing.username}). Nothing changed.`);
            console.log("Lost the password? Run: npm run seed:owner -- --reset");
            return;
        }
        const password = temporaryPassword(12);
        const [result] = await db.query(
            "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, 'admin', 'active')",
            ["System", "Owner", "owner@srtvhs.edu.ph", "owner", await bcrypt.hash(password, 10)]
        );
        await db.query(
            `INSERT INTO user_profiles (user_id, is_owner, must_change_password, password_updated_at)
             VALUES (?, 1, 1, NOW())`,
            [result.insertId]
        );
        console.log("System Owner created. Log in through the System owner login pop-up with:");
        console.log("  Username: owner");
        console.log(`  Temporary password: ${password}`);
        console.log("You will choose your own password at first login. Keep these private.");
    } finally {
        await db.end();
    }
}

seedOwner().catch((error) => {
    console.error("Creating the System Owner failed:", error.message);
    process.exit(1);
});
