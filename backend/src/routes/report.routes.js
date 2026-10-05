import express from 'express';
import { getSystemReport, getSubjectReport } from '../controllers/report.controller.js';
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

// Older endpoints the portals no longer use; kept for administrators only.
router.use(authenticateToken, requireRole("admin"));

router.get('/summary', getSystemReport);
router.get('/subject/:subjectId', getSubjectReport);

export default router;