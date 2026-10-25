import express from "express";
import {
    addModuleMaterial,
    archiveAssignment,
    archiveModule,
    restoreModule,
    createAssignment,
    createModule,
    getLesson,
    getOverview,
    messageStudents,
    giveAssignment,
    removeModuleHandout,
    removeModuleMaterial,
    saveGrade,
    saveModuleHandout,
    saveQuizSettings,
    setTermHidden,
    takeBackAssignment,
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
router.patch("/assignments/:id/give", giveAssignment);
router.patch("/assignments/:id/take-back", takeBackAssignment);
router.post("/assignments/:id/message", messageStudents);
router.put("/assignments/:id/grades/:studentId", saveGrade);
router.post("/classes/:classId/modules", createModule);
router.put("/classes/:classId/hidden-terms/:period", setTermHidden);
router.put("/modules/:id", updateModule);
router.patch("/modules/:id/archive", archiveModule);
router.patch("/modules/:id/restore", restoreModule);
router.put("/modules/:id/handout", saveModuleHandout);
router.delete("/modules/:id/handout", removeModuleHandout);
router.post("/modules/:id/materials", addModuleMaterial);
router.delete("/materials/:id", removeModuleMaterial);
router.get("/lessons/:id", getLesson);
router.patch("/lessons/:id/quiz-settings", saveQuizSettings);

export default router;
