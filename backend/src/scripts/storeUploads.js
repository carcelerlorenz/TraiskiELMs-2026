// Loaded first so UPLOADS_DIR is set before utils/files.js reads it.
import "dotenv/config";
import fs from "fs/promises";
import pool from "../config/database.js";
import { resolveUpload } from "../utils/files.js";

// Copies the files uploaded before migration 061 from the uploads folder into
// the database (stored_files), so they survive a host that erases the folder.
// Only files the database still lists are copied, and only once: running it
// again skips what is already stored.
// Run with: npm run uploads:store
// For another database (the live one), give its connection first, e.g.
//   node --env-file=backups/live.env src/scripts/storeUploads.js

const listed = [
    ["submissions", "file_path"],
    ["submission_attempts", "file_path"],
    ["materials", "file_path"],
    ["module_materials", "file_path"],
    ["modules", "handout_path"],
    ["modules", "cover_path"],
];

try {
    const paths = new Set();
    for (const [table, column] of listed) {
        const [rows] = await pool.query(`SELECT DISTINCT \`${column}\` AS path FROM \`${table}\` WHERE \`${column}\` IS NOT NULL AND \`${column}\` <> ''`);
        for (const row of rows) paths.add(row.path);
    }
    const [storedRows] = await pool.query("SELECT path FROM stored_files");
    const stored = new Set(storedRows.map((row) => row.path));

    let added = 0;
    let bytes = 0;
    const missing = [];
    for (const relativePath of paths) {
        if (stored.has(relativePath)) continue;
        const fullPath = resolveUpload(relativePath);
        const data = fullPath ? await fs.readFile(fullPath).catch(() => null) : null;
        if (!data) {
            missing.push(relativePath);
            continue;
        }
        await pool.query("INSERT INTO stored_files (path, data, size) VALUES (?, ?, ?)", [relativePath, data, data.length]);
        added += 1;
        bytes += data.length;
    }

    console.log(`Database ${process.env.DB_NAME} on ${process.env.DB_HOST}: ${paths.size} files listed, ${stored.size} already stored, ${added} added (${(bytes / 1024 / 1024).toFixed(1)} MB).`);
    if (missing.length) {
        console.log(`${missing.length} not in the uploads folder either (upload them again):`);
        for (const relativePath of missing) console.log(`  ${relativePath}`);
    }
} catch (error) {
    console.error("Storing uploads failed:", error.message);
    process.exitCode = 1;
} finally {
    await pool.end();
}
