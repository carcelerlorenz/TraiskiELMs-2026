import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

// Saves a full copy of the database to backups/traiski-<date>.sql (or
// BACKUP_DIR) and keeps the newest BACKUP_KEEP copies (default 14).
// Needs mysqldump: on PATH, or set MYSQLDUMP_PATH in .env.
// Run with: npm run backup   (schedule it daily on the server)
//
// Uploaded files are not in the database; back up the uploads folder
// (UPLOADS_DIR) with your host's disk snapshots or a file copy.

const backupDir = path.resolve(
    process.env.BACKUP_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), "../../backups")
);
const keep = Number(process.env.BACKUP_KEEP) || 14;
const mysqldump = process.env.MYSQLDUMP_PATH || "mysqldump";

fs.mkdirSync(backupDir, { recursive: true });
// The name carries the time on this computer's clock, not UTC. toISOString()
// is UTC, so in Manila every backup was named eight hours earlier than it was
// taken: a dump made at 12:17 pm was filed as 04-17-35 and looked like an old
// one from four in the morning. The name has to match what File Explorer
// shows beside it, or the newest backup is the hardest one to find.
const at = new Date();
const pad = (value) => String(value).padStart(2, "0");
const stamp = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}-${pad(at.getHours())}-${pad(at.getMinutes())}-${pad(at.getSeconds())}`;
const file = path.join(backupDir, `traiski-${stamp}.sql`);
const partial = `${file}.partial`;

const dump = spawn(
    mysqldump,
    [
        "-h", process.env.DB_HOST || "localhost",
        "-P", String(process.env.DB_PORT || 3306),
        "-u", process.env.DB_USER,
        "--single-transaction",
        "--routines",
        process.env.DB_NAME,
    ],
    // The password goes through the environment, not the command line.
    { env: { ...process.env, MYSQL_PWD: process.env.DB_PASSWORD ?? "" } }
);

const out = fs.createWriteStream(partial);
dump.stdout.pipe(out);
let errors = "";
dump.stderr.on("data", (chunk) => { errors += chunk; });

dump.on("error", (error) => {
    console.error(`Backup failed: could not run ${mysqldump} (${error.message}). Set MYSQLDUMP_PATH in .env.`);
    fs.rmSync(partial, { force: true });
    process.exit(1);
});

dump.on("close", (code) => {
    out.end(() => {
        const size = fs.existsSync(partial) ? fs.statSync(partial).size : 0;
        if (code !== 0 || size === 0) {
            fs.rmSync(partial, { force: true });
            console.error(`Backup failed (mysqldump exit code ${code}). ${errors.trim()}`);
            process.exit(1);
        }
        fs.renameSync(partial, file);

        const old = fs.readdirSync(backupDir)
            .filter((name) => /^traiski-.*\.sql$/.test(name))
            .sort()
            .reverse()
            .slice(keep);
        for (const name of old) fs.rmSync(path.join(backupDir, name));

        console.log(`Backup saved: ${file} (${(size / 1024).toFixed(0)} KB). Kept the newest ${keep}; removed ${old.length} older.`);
    });
});
