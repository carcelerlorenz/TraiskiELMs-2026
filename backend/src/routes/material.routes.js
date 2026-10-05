import express from 'express';
import { getMaterials, createMaterial } from '../controllers/material.controller.js';
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

// Older endpoints the portals no longer use; kept for administrators only.
router.use(authenticateToken, requireRole("admin"));

router.get('/', getMaterials);
router.post('/', createMaterial);

export default router;