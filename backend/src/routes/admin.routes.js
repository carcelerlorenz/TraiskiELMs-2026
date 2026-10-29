import express from "express";
import {
    addBlockedWord,
    getActivityLogs,
    getBlockedWords,
    getContent,
    getDiscussionsForModeration,
    getTeachingActivity,
    moderateDiscussion,
    moderateReply,
    removeBlockedWord,
    updateContentStatus
} from "../controllers/admin.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import { usageSnapshot } from "../utils/usageMonitor.js";
import { checkStorage, storageStatus } from "../utils/storageUsage.js";
import { requireRestorePin } from "../utils/restorePin.js";
import { getRestorePin, setRestorePin } from "../controllers/restorePin.controller.js";
import { approveStorageCleanup, getStorageCleanup, rejectStorageCleanup, requestStorageCleanup } from "../controllers/storage.controller.js";
import { requireOwner } from "../middleware/owner.middleware.js";
import { extendSettingsUnlock, getSystemSettings, lockSystemSettings, settingsLockStatus, unlockSettings, updateOtpChannel } from "../controllers/system.controller.js";
import { requireSettingsUnlock } from "../utils/settingsLock.js";
import { reviewDiscussion } from "../controllers/discussion.controller.js";
import { endActiveSession, exportLoginActivity, getActiveSessions, getLoginActivity } from "../controllers/loginActivity.controller.js";
import { accountDeletionCheck, archiveItem, deleteAccountPermanently, getArchivedAccounts, getArchivedItems, getArchivedSubjects, restoreAccount, restoreItem, restoreSubject } from "../controllers/archive.controller.js";
import { getAllGradingPeriods, saveGradingPeriods } from "../controllers/gradingPeriod.controller.js";
import { addSlot, deleteSlot, getSectionSchedule, updateSlot } from "../controllers/schedule.controller.js";

const router = express.Router();

router.use(authenticateToken, requireRole("admin"));

// Last hour of API traffic and the alert thresholds (see utils/usageMonitor.js).
router.get("/usage", (req, res) => res.json({ success: true, data: usageSnapshot() }));
// How full the server's storage is (utils/storageUsage.js); near the limit it
// is also written to the Audit Logs. Every admin sees it on the dashboard.
router.get("/storage", async (req, res) => {
    try {
        const status = await storageStatus();
        if (status.level !== "ok") await checkStorage();
        res.json({ success: true, data: status });
    } catch (error) {
        console.error("Storage status error:", error.message);
        res.status(500).json({ success: false, message: "Unable to read storage." });
    }
});
// Freeing storage: an admin asks, the Super Admin approves or rejects.
router.get("/storage/cleanup", getStorageCleanup);
router.post("/storage/cleanup", requestStorageCleanup);
router.post("/storage/cleanup/:id/approve", requireOwner, requireSettingsUnlock, approveStorageCleanup);
router.post("/storage/cleanup/:id/reject", requireOwner, requireSettingsUnlock, rejectStorageCleanup);
// System Owner only: SMS and billing, security settings.
// Locked until unlocked with the password and an authenticator code (5 minutes, extended by activity).
router.get("/system/lock", requireOwner, settingsLockStatus);
router.post("/system/unlock", requireOwner, unlockSettings);
router.post("/system/unlock/extend", requireOwner, requireSettingsUnlock, extendSettingsUnlock);
router.post("/system/lock", requireOwner, lockSystemSettings);
router.get("/system", requireOwner, requireSettingsUnlock, getSystemSettings);
router.put("/system/otp-channel", requireOwner, requireSettingsUnlock, updateOtpChannel);
// Login Activity (Reports & Logs): System Owner only.
router.get("/login-activity", requireOwner, getLoginActivity);
router.get("/login-activity/export", requireOwner, exportLoginActivity);
router.get("/login-activity/sessions", requireOwner, getActiveSessions);
router.post("/login-activity/sessions/:id/end", requireOwner, endActiveSession);

router.get("/content", getContent);
router.patch("/content/:source/:id/status", updateContentStatus);
router.get("/discussions", getDiscussionsForModeration);
router.patch("/discussions/:id/status", moderateDiscussion);
router.patch("/discussions/:id/review", reviewDiscussion);
router.patch("/discussion-replies/:id/status", moderateReply);
router.get("/blocked-words", getBlockedWords);
router.post("/blocked-words", addBlockedWord);
router.delete("/blocked-words/:id", removeBlockedWord);
router.get("/logs", getActivityLogs);
// Records: archived (never deleted) accounts and subjects.
// Restoring anything archived asks for the admin's 6-digit restore PIN
// (utils/restorePin.js), set once with their password.
router.get("/restore-pin", getRestorePin);
router.post("/restore-pin", setRestorePin);
router.get("/archives/accounts", getArchivedAccounts);
router.post("/archives/accounts/:id/restore", requireRestorePin, restoreAccount);
// Permanent delete: the Super Admin only.
router.get("/archives/accounts/:id/delete", requireOwner, accountDeletionCheck);
router.delete("/archives/accounts/:id", requireOwner, deleteAccountPermanently);
router.get("/archives/subjects", getArchivedSubjects);
router.post("/archives/subjects/:id/restore", requireRestorePin, restoreSubject);
// Classes & Subjects: archive a section, class or subject; restore it from Records.
router.get("/archives/items", getArchivedItems);
router.post("/archives/archive", archiveItem);
router.post("/archives/restore", requireRestorePin, restoreItem);
router.get("/teaching-activity", getTeachingActivity);
// The class schedule (Admin and Super Admin; the router already requires an admin).
router.get("/schedule", getSectionSchedule);
router.post("/schedule", addSlot);
router.put("/schedule/:id", updateSlot);
router.delete("/schedule/:id", deleteSlot);
router.get("/grading-periods", getAllGradingPeriods);
router.put("/grading-periods", saveGradingPeriods);

export default router;
