import express from 'express';
import { getQuizzes, createQuiz } from '../controllers/quiz.controller.js';
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

// Older endpoints the portals no longer use; kept for administrators only.
router.use(authenticateToken, requireRole("admin"));

router.get('/', getQuizzes);
router.post('/', createQuiz);

export default router;