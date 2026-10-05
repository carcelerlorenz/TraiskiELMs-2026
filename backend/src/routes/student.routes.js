import express from "express";
import {
    downloadSubmissionFile,
    getOverview,
    saveSubmission
} from "../controllers/student.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

router.get("/overview", authenticateToken, requireRole("student"), getOverview);
// The 15 MB body limit for this route is set in app.js.
router.put("/assignments/:id/submission", authenticateToken, requireRole("student"), saveSubmission);
router.get("/submissions/:id/file", authenticateToken, downloadSubmissionFile);

export default router;
