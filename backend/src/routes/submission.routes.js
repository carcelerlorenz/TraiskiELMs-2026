import express from 'express';
import { getSubmissions, createSubmission } from '../controllers/submission.controller.js';
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

// Older endpoints the portals no longer use; kept for administrators only.
router.use(authenticateToken, requireRole("admin"));

router.get('/', getSubmissions);
router.post('/', createSubmission);

export default router;