import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { syncActivityPoints } from "../utils/rubric.js";

dotenv.config();

// Makes the rubric on every activity lesson page add up to its linked
// assignment's points (see utils/rubric.js). Safe to run again.
// Run with: npm run sync:rubrics

async function syncRubrics() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });
    try {
        const [rows] = await db.query(
            "SELECT DISTINCT assignment_id FROM module_lessons WHERE kind = 'activity' AND assignment_id IS NOT NULL"
        );
        const changed = await syncActivityPoints(db, rows.map((row) => row.assignment_id));
        console.log(`Updated the rubric on ${changed} activity ${changed === 1 ? "page" : "pages"}.`);
    } finally {
        await db.end();
    }
}

syncRubrics().catch((error) => {
    console.error("Rubric sync failed:", error.message);
    process.exit(1);
});
