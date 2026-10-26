import express from "express";
import { getSchoolMail, getSchoolMailUnread, markAllSchoolMailRead, openSchoolMail, setSchoolMailRead } from "../controllers/schoolMail.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";

const router = express.Router();

// Everyone signed in reads their own School Mail (no sending).
router.use(authenticateToken);
router.get("/", getSchoolMail);
router.get("/unread", getSchoolMailUnread);
router.patch("/read-all", markAllSchoolMailRead);
router.patch("/:id/read", setSchoolMailRead);
router.get("/:id", openSchoolMail);

export default router;
