import "dotenv/config";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import pool from "../config/database.js";
import { uploadsRoot } from "./files.js";

// How full the server's storage (the "cloud") is: uploaded files, the
// database and the backups, against STORAGE_LIMIT_GB in .env (the disk the
// hosting plan gives TraiSki). The admin dashboard shows it, and when it
// reaches STORAGE_WARN_PERCENT (default 80) or 95% an entry "Storage almost
// full" goes to the Audit Logs (category System), at most once a day per level.
const numberFromEnv = (name, fallback) => {
    const value = Number(process.env[name]);
    return Number.isFinite(value) && value > 0 ? value : fallback;
};
export const storageLimitBytes = numberFromEnv("STORAGE_LIMIT_GB", 20) * 1024 ** 3;
export const storageWarnPercent = Math.min(94, numberFromEnv("STORAGE_WARN_PERCENT", 80));
const criticalPercent = 95;
const backupDir = path.resolve(process.env.BACKUP_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), "../../backups"));

// Bytes of every file under `dir` (0 when it does not exist).
async function folderBytes(dir) {
    let entries;
    try {
        entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
        return 0;
    }
    let total = 0;
    for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) total += await folderBytes(full);
        else if (entry.isFile()) total += (await fs.stat(full).catch(() => ({ size: 0 }))).size;
    }
    return total;
}

async function databaseBytes() {
    const [[row]] = await pool.query(
        "SELECT COALESCE(SUM(data_length + index_length), 0) AS bytes FROM information_schema.tables WHERE table_schema = DATABASE()"
    );
    return Number(row.bytes);
}

// Measuring walks every upload, so an answer is kept for 10 minutes.
let cached = null;
const cacheMs = 10 * 60_000;

// { limit, used, percent, level: "ok" | "warning" | "critical", parts, warn_percent, checked_at }
export async function storageStatus({ fresh = false } = {}) {
    if (!fresh && cached && Date.now() - cached.at < cacheMs) return cached.status;
    const [files, database, backups] = await Promise.all([folderBytes(uploadsRoot), databaseBytes(), folderBytes(backupDir)]);
    const used = files + database + backups;
    const percent = Math.round((used / storageLimitBytes) * 1000) / 10;
    const status = {
        limit: storageLimitBytes,
        used,
        percent,
        level: percent >= criticalPercent ? "critical" : percent >= storageWarnPercent ? "warning" : "ok",
        warn_percent: storageWarnPercent,
        parts: { files, database, backups },
        checked_at: new Date().toISOString(),
    };
    cached = { at: Date.now(), status };
    return status;
}

// The database backups made by npm run backup (traiski-<date>.sql), newest
// first. Nothing else in the folder is ever listed or removed: it also holds
// records kept from earlier fixes.
const backupName = /^traiski-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}\.sql$/;
export async function listBackups() {
    let names;
    try {
        names = await fs.readdir(backupDir);
    } catch {
        return [];
    }
    const backups = [];
    for (const name of names.filter((item) => backupName.test(item))) {
        const stat = await fs.stat(path.join(backupDir, name)).catch(() => null);
        if (stat?.isFile()) backups.push({ name, size: stat.size, modified: stat.mtime.toISOString() });
    }
    // The name carries the date, so it sorts newest first on its own.
    return backups.sort((a, b) => b.name.localeCompare(a.name));
}

// What keeping the newest `keep` backups would remove.
export async function backupsBeyond(keep) {
    const removed = (await listBackups()).slice(keep);
    return { removed, bytes: removed.reduce((sum, item) => sum + item.size, 0) };
}

// Deletes every backup but the newest `keep` (an approved cleanup request).
export async function removeBackupsBeyond(keep) {
    const { removed } = await backupsBeyond(keep);
    let count = 0;
    let bytes = 0;
    for (const item of removed) {
        try {
            await fs.unlink(path.join(backupDir, item.name));
            count += 1;
            bytes += item.size;
        } catch (error) {
            console.error(`Could not remove backup ${item.name}:`, error.message);
        }
    }
    cached = null;
    return { count, bytes };
}

const gb = (bytes) => `${(bytes / 1024 ** 3).toFixed(2)} GB`;

// Writes "Storage almost full" to the Audit Logs when storage is at a warning
// level and the same level was not logged in the last day.
export async function checkStorage() {
    try {
        const status = await storageStatus({ fresh: true });
        if (status.level === "ok") return status;
        const action = status.level === "critical" ? "Storage almost full (critical)" : "Storage almost full";
        const [[recent]] = await pool.query(
            "SELECT 1 AS found FROM activity_logs WHERE action = ? AND created_at > NOW() - INTERVAL 1 DAY",
            [action]
        );
        if (!recent) {
            const detail = `${status.percent}% used: ${gb(status.used)} of ${gb(status.limit)} (files ${gb(status.parts.files)}, database ${gb(status.parts.database)}, backups ${gb(status.parts.backups)})`;
            console.warn(`[STORAGE] ${action}: ${detail}`);
            await pool.query("INSERT INTO activity_logs (actor_id, action, target, category) VALUES (NULL, ?, ?, 'System')", [action, detail.slice(0, 250)]);
        }
        return status;
    } catch (error) {
        console.error("Storage check error:", error.message);
        return null;
    }
}

// Once shortly after start, then every hour.
setTimeout(checkStorage, 30_000).unref();
setInterval(checkStorage, 60 * 60_000).unref();
