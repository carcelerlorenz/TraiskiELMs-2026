import express from "express";
import {
    changePassword,
    getMe,
    login,
    logout,
    resendSignInCode,
    sendSignInCodeBy,
    setSignInPhone,
    updateMe,
    verifySignInCode
} from "../controllers/auth.controller.js";
import { removePersonalEmail, sendPersonalEmailCode, skipPersonalEmail, verifyPersonalEmail } from "../controllers/personalEmail.controller.js";
import { emailRecoveryCode, resendRecoveryCode, setRecoveredPassword, startRecovery, textRecoveryCode, verifyRecoveryCode } from "../controllers/recovery.controller.js";
import { confirmAuthenticator, getAuthenticator, removeAuthenticator, startAuthenticatorSetup } from "../controllers/authenticator.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/login", login);
// "Can't access your account?": a texted code, then a new password.
router.post("/recover/start", startRecovery);
router.post("/recover/text", textRecoveryCode);
router.post("/recover/email", emailRecoveryCode);
router.post("/recover/resend", resendRecoveryCode);
router.post("/recover/verify", verifyRecoveryCode);
router.post("/recover/password", setRecoveredPassword);
router.post("/login/send", sendSignInCodeBy);
router.post("/login/phone", setSignInPhone);
router.post("/login/resend", resendSignInCode);
router.post("/login/verify", verifySignInCode);
router.post("/change-password", authenticateToken, changePassword);
router.get("/authenticator", authenticateToken, getAuthenticator);
router.post("/authenticator/setup", authenticateToken, startAuthenticatorSetup);
router.post("/authenticator/confirm", authenticateToken, confirmAuthenticator);
router.post("/authenticator/remove", authenticateToken, removeAuthenticator);
router.post("/logout", authenticateToken, logout);
router.get("/me", authenticateToken, getMe);
// The person's own inbox for codes, saved after its code is entered.
router.post("/personal-email/send", authenticateToken, sendPersonalEmailCode);
router.post("/personal-email/verify", authenticateToken, verifyPersonalEmail);
router.post("/personal-email/skip", authenticateToken, skipPersonalEmail);
router.delete("/personal-email", authenticateToken, removePersonalEmail);
router.put("/me", authenticateToken, updateMe);

export default router;
