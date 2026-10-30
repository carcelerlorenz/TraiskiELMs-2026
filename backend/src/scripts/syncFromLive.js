import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mysqlClient from "mysql2/promise";

dotenv.config({ quiet: true });

// Copies the live database onto this computer's database (DB_NAME in .env),
// so the local app shows what was done on the live website. One way only:
// the live database is read, never written. Anything changed in the local
// database since the last copy is replaced.
// Run with: npm run sync:live   (Windows Task Scheduler runs it every 15 minutes)
//
// The live connection is read from LIVE_ENV_FILE (default backups/live.env,
// which git ignores): DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME.
// Needs mysqldump and mysql: set MYSQLDUMP_PATH in .env (mysql is taken from
// the same folder) or have both on PATH.

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const liveEnvFile = path.resolve(backendDir, process.env.LIVE_ENV_FILE || "backups/live.env");
const syncDir = path.join(backendDir, "backups", "sync");
const logFile = path.join(syncDir, "sync.log");
const lockFile = path.join(syncDir, "sync.lock");
const dumpFile = path.join(syncDir, "live-latest.sql");

const mysqldump = process.env.MYSQLDUMP_PATH || "mysqldump";
const mysql = process.env.MYSQL_PATH
    || (process.env.MYSQLDUMP_PATH ? path.join(path.dirname(process.env.MYSQLDUMP_PATH), path.basename(process.env.MYSQLDUMP_PATH).replace(/mysqldump/i, "mysql")) : "mysql");

fs.mkdirSync(syncDir, { recursive: true });

function log(message) {
    const line = `${new Date().toLocaleString()}  ${message}`;
    console.log(line);
    fs.appendFileSync(logFile, `${line}\n`);
}

function fail(message) {
    log(`FAILED: ${message}`);
    fs.rmSync(lockFile, { force: true });
    process.exit(1);
}

// Runs a program; for mysql and mysqldump the password goes in a short-lived
// option file, not the command line (newer MySQL clients ignore MYSQL_PWD).
// Resolves with stderr when it exits 0.
function run(program, args, password, { stdout, stdin } = {}) {
    let optionFile = null;
    if (password !== undefined) {
        optionFile = path.join(syncDir, `client-${process.pid}-${Date.now()}.cnf`);
        const quoted = String(password ?? "").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
        fs.writeFileSync(optionFile, `[client]\npassword="${quoted}"\n`, { mode: 0o600 });
        // --defaults-extra-file must come first.
        args = [`--defaults-extra-file=${optionFile}`, ...args];
    }
    const cleanup = () => { if (optionFile) fs.rmSync(optionFile, { force: true }); };
    return new Promise((resolve, reject) => {
        const child = spawn(program, args);
        let errors = "";
        child.stderr.on("data", (chunk) => { errors += chunk; });
        if (stdout) child.stdout.pipe(stdout);
        if (stdin) {
            // mysql quitting early (cannot connect) is reported by "close" with its own message.
            child.stdin.on("error", () => {});
            stdin.pipe(child.stdin);
        }
        child.on("error", (error) => { cleanup(); reject(new Error(`could not run ${program} (${error.message}). Set MYSQLDUMP_PATH in .env.`)); });
        child.on("close", (code) => { cleanup(); code === 0 ? resolve(errors) : reject(new Error(`${path.basename(program)} exit code ${code}. ${errors.trim()}`)); });
    });
}

// stored_files (migration 061) holds every uploaded file: copy only the ones
// the local database lacks, and drop the ones removed on live.
async function copyStoredFiles(live, local) {
    const connect = (db) => mysqlClient.createConnection({
        host: db.DB_HOST,
        port: Number(db.DB_PORT || 3306),
        user: db.DB_USER,
        password: db.DB_PASSWORD,
        database: db.DB_NAME,
        multipleStatements: true,
    });
    const from = await connect(live);
    const to = await connect(local);
    try {
        // Live is read only; a live database from before migration 061 has no files to copy.
        const [[hasTable]] = await from.query("SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'stored_files'");
        if (!hasTable.n) return { added: 0, removed: 0 };
        await to.query(fs.readFileSync(path.join(backendDir, "migrations", "061_stored_files.sql"), "utf8"));

        const [livePaths] = await from.query("SELECT path FROM stored_files");
        const [localPaths] = await to.query("SELECT path FROM stored_files");
        const onLive = new Set(livePaths.map((row) => row.path));
        const here = new Set(localPaths.map((row) => row.path));

        let added = 0;
        for (const filePath of onLive) {
            if (here.has(filePath)) continue;
            const [[row]] = await from.query("SELECT path, data, size, created_at FROM stored_files WHERE path = ?", [filePath]);
            if (!row) continue;
            await to.query("INSERT INTO stored_files (path, data, size, created_at) VALUES (?, ?, ?, ?)", [row.path, row.data, row.size, row.created_at]);
            added += 1;
        }
        const gone = [...here].filter((filePath) => !onLive.has(filePath));
        if (gone.length) await to.query("DELETE FROM stored_files WHERE path IN (?)", [gone]);
        return { added, removed: gone.length };
    } finally {
        await from.end();
        await to.end();
    }
}

if (!fs.existsSync(liveEnvFile)) fail(`no live connection file at ${liveEnvFile}.`);
const live = dotenv.parse(fs.readFileSync(liveEnvFile));
const local = {
    DB_HOST: process.env.DB_HOST || "localhost",
    DB_PORT: process.env.DB_PORT || "3306",
    DB_USER: process.env.DB_USER,
    DB_PASSWORD: process.env.DB_PASSWORD,
    DB_NAME: process.env.DB_NAME,
};
for (const key of ["DB_HOST", "DB_USER", "DB_NAME"]) {
    if (!live[key]) fail(`${key} is missing in ${liveEnvFile}.`);
    if (!local[key]) fail(`${key} is missing in .env.`);
}
// The copy is written over the local database: never let that be the live one.
if (local.DB_HOST.toLowerCase() === live.DB_HOST.toLowerCase()) {
    fail(".env points at the live database itself; the sync only copies live onto a local database.");
}

// One copy at a time; a lock older than 30 minutes is from a run that died.
if (fs.existsSync(lockFile) && Date.now() - fs.statSync(lockFile).mtimeMs < 30 * 60 * 1000) {
    console.log("A sync is already running.");
    process.exit(0);
}
fs.writeFileSync(lockFile, String(process.pid));

try {
    const partial = `${dumpFile}.partial`;
    const out = fs.createWriteStream(partial);
    await run(mysqldump, [
        "-h", live.DB_HOST,
        "-P", String(live.DB_PORT || 3306),
        "-u", live.DB_USER,
        "--single-transaction",
        "--routines",
        // The live server's replication ids mean nothing here and stop the import.
        "--set-gtid-purged=OFF",
        "--no-tablespaces",
        // The uploaded files are copied on their own below: only the new ones,
        // not every file again every 15 minutes.
        `--ignore-table=${live.DB_NAME}.stored_files`,
        live.DB_NAME,
    ], live.DB_PASSWORD, { stdout: out });
    await new Promise((resolve) => out.end(resolve));

    // Only a whole copy replaces the local database: a cut connection leaves
    // a dump without its closing line.
    const size = fs.statSync(partial).size;
    const tail = fs.readFileSync(partial, "utf8").slice(-200);
    if (size === 0 || !tail.includes("-- Dump completed")) fail("the copy of the live database is incomplete; the local database was not changed.");
    fs.renameSync(partial, dumpFile);

    await run(mysql, [
        "-h", local.DB_HOST,
        "-P", String(local.DB_PORT),
        "-u", local.DB_USER,
        local.DB_NAME,
    ], local.DB_PASSWORD, { stdin: fs.createReadStream(dumpFile) });

    const files = await copyStoredFiles(live, local);
    // The code here may be ahead of live (pulled but not deployed yet): bring
    // the copied database up to this code's migrations, as live will be.
    await run(process.execPath, [path.join(backendDir, "src", "scripts", "migrate.js")]);
    log(`OK: ${live.DB_NAME} on ${live.DB_HOST} copied to ${local.DB_NAME} on ${local.DB_HOST} (${(size / 1024).toFixed(0)} KB; files: ${files.added} new, ${files.removed} removed).`);
} catch (error) {
    fail(error.message);
}
fs.rmSync(lockFile, { force: true });
