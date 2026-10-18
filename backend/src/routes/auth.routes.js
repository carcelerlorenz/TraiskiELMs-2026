import express from "express";
import {
    changePassword,
    getMe,
    login,
    logout,
    requestPasswordReset,
    resendSignInCode,
    setSignInPhone,
    updateMe,
    verifySignInCode
} from "../controllers/auth.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/login", login);
router.post("/login/phone", setSignInPhone);
router.post("/login/resend", resendSignInCode);
router.post("/login/verify", verifySignInCode);
router.post("/forgot-password", requestPasswordReset);
router.post("/change-password", authenticateToken, changePassword);
router.post("/logout", authenticateToken, logout);
router.get("/me", authenticateToken, getMe);
router.put("/me", authenticateToken, updateMe);

export default router;
