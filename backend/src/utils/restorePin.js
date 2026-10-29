import bcrypt from "bcrypt";
import pool from "../config/database.js";
import { logActivity } from "./activityLog.js";
import { messages } from "./messages.js";

// The admin's restore PIN (migration 064): 6 digits asked before anything
// archived is restored, like the PIN for Messenger's encrypted chats. Set once
// with the account password (controllers/restorePin.controller.js), kept only
// as a bcrypt hash. 5 wrong PINs lock restoring for 15 minutes.
export const pinPattern = /^\d{6}$/;
export const maxPinFailures = 5;
export const pinLockMinutes = 15;

export async function restorePinStatus(userId) {
    const [[row]] = await pool.query(
        `SELECT restore_pin_hash IS NOT NULL AS pin_set, restore_pin_set_at,
                IF(restore_pin_locked_until > NOW(), restore_pin_locked_until, NULL) AS locked_until
         FROM user_profiles WHERE user_id = ?`,
        [userId]
    );
    return { set: Boolean(row?.pin_set), set_at: row?.restore_pin_set_at ?? null, locked_until: row?.locked_until ?? null };
}

// Route guard for every restore: body.restore_pin must be this admin's PIN.
// Answers with a code the page acts on: RESTORE_PIN_NOT_SET (make one first),
// RESTORE_PIN_WRONG (try again; attempts_left), RESTORE_PIN_LOCKED.
export async function requireRestorePin(req, res, next) {
    try {
        const [[row]] = await pool.query(
            `SELECT restore_pin_hash, restore_pin_failures, restore_pin_locked_until > NOW() AS locked,
                    CEIL(TIMESTAMPDIFF(SECOND, NOW(), restore_pin_locked_until) / 60) AS minutes_left
             FROM user_profiles WHERE user_id = ?`,
            [req.user.user_id]
        );
        if (!row?.restore_pin_hash) {
            return res.status(428).json({ success: false, code: "RESTORE_PIN_NOT_SET", message: "Create your restore PIN first." });
        }
        if (row.locked) {
            const minutes = Math.max(1, Number(row.minutes_left));
            return res.status(429).json({ success: false, code: "RESTORE_PIN_LOCKED", message: `Too many wrong PINs. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.` });
        }
        const pin = String(req.body?.restore_pin ?? "");
        const right = pinPattern.test(pin) && await bcrypt.compare(pin, row.restore_pin_hash);
        if (!right) {
            const failures = Number(row.restore_pin_failures) + 1;
            const locks = failures >= maxPinFailures;
            await pool.query(
                `UPDATE user_profiles SET restore_pin_failures = ?, restore_pin_locked_until = ${locks ? `NOW() + INTERVAL ${pinLockMinutes} MINUTE` : "restore_pin_locked_until"} WHERE user_id = ?`,
                [locks ? 0 : failures, req.user.user_id]
            );
            await logActivity(req, locks ? "Restore PIN locked" : "Restore PIN wrong", req.user.username, "Security");
            if (locks) {
                return res.status(429).json({ success: false, code: "RESTORE_PIN_LOCKED", message: `Too many wrong PINs. Try again in ${pinLockMinutes} minutes.` });
            }
            const left = maxPinFailures - failures;
            return res.status(401).json({ success: false, code: "RESTORE_PIN_WRONG", attempts_left: left, message: `Wrong PIN. ${left} ${left === 1 ? "attempt" : "attempts"} left.` });
        }
        if (Number(row.restore_pin_failures)) {
            await pool.query("UPDATE user_profiles SET restore_pin_failures = 0 WHERE user_id = ?", [req.user.user_id]);
        }
        next();
    } catch (error) {
        console.error("Restore PIN check error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}
