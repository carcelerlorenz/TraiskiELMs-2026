import express from 'express';
import {
  approveReply,
  createDiscussion,
  createReply,
  deleteDiscussion,
  deleteReply,
  getDiscussions,
  getPeerActivity,
  markPeerSeen,
  reportContent,
  resolveReports,
  setReplyHelpful,
  toggleLike
} from '../controllers/discussion.controller.js';
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

router.use(authenticateToken, requireRole('student', 'teacher'));

router.get('/', getDiscussions);
router.get('/activity', getPeerActivity);
router.post('/seen', markPeerSeen);
router.post('/', createDiscussion);
router.post('/reports', reportContent);
router.patch('/replies/:id/helpful', setReplyHelpful);
router.patch('/replies/:id/approve', requireRole('teacher'), approveReply);
router.delete('/replies/:id', deleteReply);
router.post('/:id/replies', createReply);
router.post('/:id/like', toggleLike);
router.patch('/:id/reports/resolve', requireRole('teacher'), resolveReports);
router.delete('/:id', deleteDiscussion);

export default router;
