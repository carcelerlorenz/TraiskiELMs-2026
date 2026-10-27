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
import { requireOwner } from "../middleware/owner.middleware.js";
import { getSystemSettings, updateOtpChannel } from "../controllers/system.controller.js";
import { reviewDiscussion } from "../controllers/discussion.controller.js";
import { endActiveSession, exportLoginActivity, getActiveSessions, getLoginActivity } from "../controllers/loginActivity.controller.js";
import { getArchivedAccounts, getArchivedSubjects, restoreAccount, restoreSubject } from "../controllers/archive.controller.js";

const router = express.Router();

router.use(authenticateToken, requireRole("admin"));

// Last hour of API traffic and the alert thresholds (see utils/usageMonitor.js).
router.get("/usage", (req, res) => res.json({ success: true, data: usageSnapshot() }));
// System Owner only: SMS and billing, security settings.
router.get("/system", requireOwner, getSystemSettings);
router.put("/system/otp-channel", requireOwner, updateOtpChannel);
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
router.get("/archives/accounts", getArchivedAccounts);
router.post("/archives/accounts/:id/restore", restoreAccount);
router.get("/archives/subjects", getArchivedSubjects);
router.post("/archives/subjects/:id/restore", restoreSubject);
router.get("/teaching-activity", getTeachingActivity);

export default router;
