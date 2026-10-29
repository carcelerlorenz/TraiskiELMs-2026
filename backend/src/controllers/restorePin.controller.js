import bcrypt from "bcrypt";
import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { messages } from "../utils/messages.js";
import { pinPattern, restorePinStatus } from "../utils/restorePin.js";
import { notifyBySchoolMail } from "../utils/schoolMail.js";

// GET /admin/restore-pin: whether this admin has a restore PIN, and whether
// restoring is locked by wrong PINs.
export async function getRestorePin(req, res) {
    try {
        res.json({ success: true, data: await restorePinStatus(req.user.user_id) });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Restore PIN status error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}

// One digit six times, or six in a row up or down, is guessed first.
function easyPin(pin) {
    if (/^(\d)\1{5}$/.test(pin)) return true;
    const steps = [...pin].slice(1).map((digit, index) => Number(digit) - Number(pin[index]));
    return steps.every((step) => step === 1) || steps.every((step) => step === -1);
}

// POST /admin/restore-pin  body: { pin, password }
// Creates the PIN, or changes it (a forgotten PIN too): the account password
// proves it is the admin. A change also clears a lock from wrong PINs.
export async function setRestorePin(req, res) {
    try {
        const pin = String(req.body.pin ?? "");
        if (!pinPattern.test(pin)) return res.status(400).json({ success: false, message: "The PIN must be exactly 6 digits." });
        if (easyPin(pin)) return res.status(400).json({ success: false, message: "Choose a harder PIN: not one digit six times or 123456." });
        const [[user]] = await pool.query("SELECT password FROM users WHERE user_id = ?", [req.user.user_id]);
        const ok = user && await bcrypt.compare(String(req.body.password ?? ""), user.password).catch(() => false);
        if (!ok) return res.status(401).json({ success: false, message: "Incorrect password." });
        const before = await restorePinStatus(req.user.user_id);
        await pool.query(
            `UPDATE user_profiles SET restore_pin_hash = ?, restore_pin_set_at = NOW(), restore_pin_failures = 0, restore_pin_locked_until = NULL
             WHERE user_id = ?`,
            [await bcrypt.hash(pin, 10), req.user.user_id]
        );
        await logActivity(req, before.set ? "Restore PIN changed" : "Restore PIN created", req.user.username, "Security");
        if (before.set) {
            await notifyBySchoolMail(req.user.user_id, {
                subject: "Your restore PIN was changed.",
                body: "The 6-digit PIN for restoring archived accounts, sections, classes and subjects was changed.\n\nIf this was not you, change your password and tell the System Owner.",
            });
        }
        res.json({ success: true, message: before.set ? "Restore PIN changed." : "Restore PIN created." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Set restore PIN error:", error);
        res.status(500).json({ success: false, message: messages.connection });
    }
}
