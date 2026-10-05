import express from 'express';
import { getAnnouncements, createAnnouncement, updateAnnouncementStatus } from '../controllers/announcement.controller.js';
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

router.get('/', authenticateToken, getAnnouncements);
router.post('/', authenticateToken, requireRole('admin', 'teacher'), createAnnouncement);
router.patch('/:id/status', authenticateToken, requireRole('admin', 'teacher'), updateAnnouncementStatus);

export default router;
