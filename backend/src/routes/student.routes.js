import express from "express";
import {
    completeLesson,
    downloadModuleHandout,
    downloadModuleMaterial,
    downloadSubmissionFile,
    finishModule,
    getLesson,
    getModuleCover,
    getOverview,
    requestExtension,
    saveSubmission,
    startQuiz,
    submitQuiz
} from "../controllers/student.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

router.get("/overview", authenticateToken, requireRole("student"), getOverview);
// The 15 MB body limit for this route is set in app.js.
router.put("/assignments/:id/submission", authenticateToken, requireRole("student"), saveSubmission);
router.post("/assignments/:id/extension-request", authenticateToken, requireRole("student"), requestExtension);
router.get("/submissions/:id/file", authenticateToken, downloadSubmissionFile);
router.get("/submissions/:id/attempts/:attemptNo/file", authenticateToken, downloadSubmissionFile);
router.get("/modules/:id/handout", authenticateToken, downloadModuleHandout);
router.get("/materials/:id/file", authenticateToken, downloadModuleMaterial);
router.get("/modules/:id/cover", authenticateToken, getModuleCover);
router.get("/lessons/:id", authenticateToken, requireRole("student"), getLesson);
router.post("/lessons/:id/complete", authenticateToken, requireRole("student"), completeLesson);
router.post("/modules/:id/finish", authenticateToken, requireRole("student"), finishModule);
router.post("/lessons/:id/quiz/start", authenticateToken, requireRole("student"), startQuiz);
router.post("/lessons/:id/quiz", authenticateToken, requireRole("student"), submitQuiz);

export default router;
