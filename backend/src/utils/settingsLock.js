import "dotenv/config";
import jwt from "jsonwebtoken";
import { clearSettingsCookie, readCookie, setSettingsCookie, settingsCookieName } from "./session.js";

// System Settings is locked until the Super Admin unlocks it with their
// password and an authenticator code (system.controller.js). Unlocking sets a
// short-lived signed cookie for this login session only; every settings
// request needs it and extends it, so it ends after settingsUnlockMinutes
// without activity, on leaving the page (POST /admin/system/lock) or on
// logging out.
export const settingsUnlockMinutes = 5;
const purpose = "system-settings";

// Unlocks (or keeps unlocked) for another settingsUnlockMinutes. Returns when it ends.
export function issueSettingsUnlock(req, res) {
    const token = jwt.sign({ purpose, uid: req.user.user_id, sid: req.user.jti }, process.env.JWT_SECRET, { expiresIn: settingsUnlockMinutes * 60 });
    setSettingsCookie(res, token, settingsUnlockMinutes * 60 * 1000);
    return new Date(Date.now() + settingsUnlockMinutes * 60 * 1000);
}

// True when this request carries a valid unlock for this user and login session.
export function settingsUnlocked(req) {
    const token = readCookie(req, settingsCookieName);
    if (!token) return false;
    try {
        const claims = jwt.verify(token, process.env.JWT_SECRET);
        return claims.purpose === purpose && claims.uid === req.user.user_id && claims.sid === req.user.jti;
    } catch {
        return false;
    }
}

export const lockSettings = (res) => clearSettingsCookie(res);

// Route guard for System Settings: refused while locked; each request keeps it
// unlocked for another settingsUnlockMinutes.
export function requireSettingsUnlock(req, res, next) {
    if (!settingsUnlocked(req)) {
        return res.status(403).json({ success: false, code: "SETTINGS_LOCKED", message: "System Settings locked." });
    }
    res.locals.settingsUnlockedUntil = issueSettingsUnlock(req, res);
    next();
}
