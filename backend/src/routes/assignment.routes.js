import express from "express";
import { getAssignments, createAssignment } from "../controllers/assignment.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

// Older endpoints the portals no longer use; kept for administrators only.
router.use(authenticateToken, requireRole("admin"));

router.get("/", getAssignments);
router.post("/", createAssignment);

export default router;