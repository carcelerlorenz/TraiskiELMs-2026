import express from 'express';
import {
  deleteNotification,
  getNotifications,
  markAllRead,
  setRead
} from '../controllers/notification.controller.js';
import { authenticateToken } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(authenticateToken);

router.get('/', getNotifications);
router.patch('/read-all', markAllRead);
router.patch('/:id/read', setRead);
router.delete('/:id', deleteNotification);

export default router;
