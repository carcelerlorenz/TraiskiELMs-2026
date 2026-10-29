import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { sampleAnswer } from "./sampleAnswers.js";

dotenv.config();

// Replaces the old one-line placeholder answers ("Juan's answer for ...") in
// an existing database with the realistic sample answers. Only rows whose
// text is still exactly the placeholder are changed; real student answers
// are never touched. Run with: npm run seed:answers
const db = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
});

try {
    const [rows] = await db.query(
        `SELECT s.submission_id, s.submission_text, a.title, u.first_name
         FROM submissions s
         JOIN assignments a ON a.assignment_id = s.assignment_id
         JOIN users u ON u.user_id = s.student_id
         ORDER BY s.submission_id`
    );
    let changed = 0;
    for (const [index, row] of rows.entries()) {
        if (row.submission_text !== `${row.first_name}'s answer for ${row.title}.`) continue;
        await db.query("UPDATE submissions SET submission_text = ? WHERE submission_id = ?", [sampleAnswer(row.title, index, row.first_name), row.submission_id]);
        changed += 1;
    }
    console.log(`Updated ${changed} placeholder answer${changed === 1 ? "" : "s"}.`);
} finally {
    await db.end();
}
