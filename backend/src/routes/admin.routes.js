import express from "express";
import {
    getActivityLogs,
    getContent,
    getDiscussionsForModeration,
    moderateDiscussion,
    moderateReply,
    updateContentStatus
} from "../controllers/admin.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import { usageSnapshot } from "../utils/usageMonitor.js";

const router = express.Router();

router.use(authenticateToken, requireRole("admin"));

// Last hour of API traffic and the alert thresholds (see utils/usageMonitor.js).
router.get("/usage", (req, res) => res.json({ success: true, data: usageSnapshot() }));

router.get("/content", getContent);
router.patch("/content/:source/:id/status", updateContentStatus);
router.get("/discussions", getDiscussionsForModeration);
router.patch("/discussions/:id/status", moderateDiscussion);
router.patch("/discussion-replies/:id/status", moderateReply);
router.get("/logs", getActivityLogs);

export default router;
