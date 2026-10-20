import express from 'express';
import {
  clearConversation,
  createGroupConversation,
  deleteMessage,
  getConversationMessages,
  listContacts,
  listConversations,
  sendMessage,
  startDirectConversation,
  updateConversationSettings
} from '../controllers/message.controller.js';
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

router.use(authenticateToken, requireRole('student', 'teacher'));

router.get('/contacts', listContacts);
router.get('/conversations', listConversations);
router.post('/conversations/direct', startDirectConversation);
router.post('/conversations/group', requireRole('teacher'), createGroupConversation);
router.get('/conversations/:id/messages', getConversationMessages);
router.post('/conversations/:id/messages', sendMessage);
router.patch('/conversations/:id/settings', updateConversationSettings);
router.delete('/conversations/:id', clearConversation);
router.delete('/messages/:messageId', deleteMessage);

export default router;
