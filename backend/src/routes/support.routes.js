import express from "express";
import {
    createConcern,
    getConcerns,
    updateConcernStatus
} from "../controllers/support.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

router.get("/", authenticateToken, getConcerns);
router.post("/", authenticateToken, createConcern);
router.patch("/:id/status", authenticateToken, requireRole("admin"), updateConcernStatus);

export default router;
