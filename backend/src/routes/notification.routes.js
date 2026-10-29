import express from 'express';
import {
  deleteNotification,
  getNotifications,
  markAllRead,
  setArchived,
  setRead
} from '../controllers/notification.controller.js';
import { authenticateToken } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(authenticateToken);

router.get('/', getNotifications);
router.patch('/read-all', markAllRead);
router.patch('/:id/read', setRead);
// Moving one to the Archive, or restoring it from there.
router.patch('/:id/archive', setArchived);
// "Delete permanently" (the Archive only).
router.delete('/:id', deleteNotification);

export default router;
