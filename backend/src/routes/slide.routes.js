import express from "express";
import {
    createSlide,
    deleteSlide,
    getAllSlides,
    getMySlides,
    getSlideImage,
    moveSlide,
    updateSlide
} from "../controllers/slide.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";

const router = express.Router();

// Dashboard slides: students and teachers read, administrators manage.
router.get("/", authenticateToken, getMySlides);
router.get("/manage", authenticateToken, requireRole("admin"), getAllSlides);
router.get("/:id/image", authenticateToken, getSlideImage);
router.post("/", authenticateToken, requireRole("admin"), createSlide);
router.put("/:id", authenticateToken, requireRole("admin"), updateSlide);
router.patch("/:id/move", authenticateToken, requireRole("admin"), moveSlide);
router.delete("/:id", authenticateToken, requireRole("admin"), deleteSlide);

export default router;
