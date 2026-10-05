import express from "express";
import {
    archiveAssignment,
    archiveModule,
    createAssignment,
    createModule,
    getOverview,
    saveGrade,
    updateAssignment,
    updateModule
} from "../controllers/teacher.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

router.use(authenticateToken, requireRole("teacher"));

router.get("/overview", getOverview);
router.post("/classes/:classId/assignments", createAssignment);
router.put("/assignments/:id", updateAssignment);
router.patch("/assignments/:id/archive", archiveAssignment);
router.put("/assignments/:id/grades/:studentId", saveGrade);
router.post("/classes/:classId/modules", createModule);
router.put("/modules/:id", updateModule);
router.patch("/modules/:id/archive", archiveModule);

export default router;
