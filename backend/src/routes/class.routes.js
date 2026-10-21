import express from "express";
import {
    createClass,
    createSection,
    enrollSection,
    removeFromSection,
    getClasses,
    updateClass
} from "../controllers/class.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

router.get("/", authenticateToken, getClasses);
router.post("/", authenticateToken, requireRole("admin"), createClass);
router.put("/:id", authenticateToken, requireRole("admin"), updateClass);
router.post("/sections", authenticateToken, requireRole("admin"), createSection);
router.post("/sections/enroll", authenticateToken, requireRole("admin"), enrollSection);
router.post("/sections/remove", authenticateToken, requireRole("admin"), removeFromSection);

export default router;
