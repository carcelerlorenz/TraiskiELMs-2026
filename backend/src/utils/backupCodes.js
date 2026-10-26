import crypto from "crypto";
import pool from "../config/database.js";

// Backup codes: 8 one-time codes made when an authenticator app is linked,
// for a lost or dead phone. Shown once; only their hashes are kept.

const codeCount = 8;
const letters = "abcdefghjkmnpqrstuvwxyz23456789"; // no 0/o, 1/l/i look-alikes
const hash = (userId, code) => crypto.createHash("sha256").update(`backup:${userId}:${code}`).digest("hex");
// "ab3k-9xqe" -> "ab3k9xqe"; what people type, with or without the dash.
const clean = (code) => String(code ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

// New codes (the old ones stop working). Returns them as "xxxx-xxxx".
export async function newBackupCodes(userId) {
    const codes = Array.from({ length: codeCount }, () => {
        const chars = Array.from({ length: 8 }, () => letters[crypto.randomInt(letters.length)]).join("");
        return `${chars.slice(0, 4)}-${chars.slice(4)}`;
    });
    await pool.query("DELETE FROM authenticator_backup_codes WHERE user_id = ?", [userId]);
    await pool.query(
        "INSERT INTO authenticator_backup_codes (user_id, code_hash) VALUES ?",
        [codes.map((code) => [userId, hash(userId, clean(code))])]
    );
    return codes;
}

export async function backupCodesLeft(userId) {
    const [[row]] = await pool.query("SELECT COUNT(*) AS n FROM authenticator_backup_codes WHERE user_id = ? AND used_at IS NULL", [userId]);
    return Number(row.n);
}

export const looksLikeBackupCode = (code) => /^[a-z0-9]{8}$/.test(clean(code)) && !/^\d{8}$/.test(clean(code));

// Uses a code: the number left afterwards, or null when it is wrong or used.
export async function useBackupCode(userId, code) {
    const [result] = await pool.query(
        "UPDATE authenticator_backup_codes SET used_at = NOW() WHERE user_id = ? AND code_hash = ? AND used_at IS NULL",
        [userId, hash(userId, clean(code))]
    );
    if (!result.affectedRows) return null;
    return backupCodesLeft(userId);
}

export async function removeBackupCodes(userId) {
    await pool.query("DELETE FROM authenticator_backup_codes WHERE user_id = ?", [userId]);
}
