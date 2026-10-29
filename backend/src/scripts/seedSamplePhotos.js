import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// Gives every student and teacher a drawn "SAMPLE ID PHOTO" (samples/id-photos)
// so demos show pictures before the school takes real ID photos. Students get
// the uniform pictures, teachers the blazer ones, spread out by account.
// Accounts that already have a photo are left alone, unless --replace is given.
// Not part of npm run setup: real photos are added by the admin in User Management.
//
// Run with: npm run seed:photos            (only accounts without a photo)
//           npm run seed:photos -- --replace (every student and teacher)

const replace = process.argv.includes("--replace");
const folder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../samples/id-photos");

function loadPhotos(prefix) {
    return fs.readdirSync(folder)
        .filter((name) => name.startsWith(prefix) && name.endsWith(".jpg"))
        .sort()
        .map((name) => `data:image/jpeg;base64,${fs.readFileSync(path.join(folder, name)).toString("base64")}`);
}

async function seedSamplePhotos() {
    const photos = { student: loadPhotos("student-"), teacher: loadPhotos("teacher-") };
    if (!photos.student.length || !photos.teacher.length) throw new Error(`No sample photos found in ${folder}.`);

    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        const [users] = await db.query(
            `SELECT u.user_id, u.role, p.avatar
             FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id
             WHERE u.role IN ('student', 'teacher')
             ORDER BY u.user_id`
        );
        let added = 0;
        for (const user of users) {
            if (user.avatar && !replace) continue;
            const choices = photos[user.role];
            await db.query(
                `INSERT INTO user_profiles (user_id, avatar) VALUES (?, ?)
                 ON DUPLICATE KEY UPDATE avatar = VALUES(avatar), pending_avatar = NULL, pending_avatar_at = NULL, avatar_review_note = NULL`,
                [user.user_id, choices[user.user_id % choices.length]]
            );
            added += 1;
        }
        console.log(`Sample ID photos added to ${added} of ${users.length} students and teachers.`);
    } finally {
        await db.end();
    }
}

seedSamplePhotos().catch((error) => {
    console.error("Adding sample photos failed:", error.message);
    process.exit(1);
});
