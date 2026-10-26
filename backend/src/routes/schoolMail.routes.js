import express from "express";
import { getSchoolMail, getSchoolMailUnread, openSchoolMail } from "../controllers/schoolMail.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";

const router = express.Router();

// Everyone signed in reads their own School Mail (no sending).
router.use(authenticateToken);
router.get("/", getSchoolMail);
router.get("/unread", getSchoolMailUnread);
router.get("/:id", openSchoolMail);

export default router;
