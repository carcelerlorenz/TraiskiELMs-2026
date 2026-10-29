import express from "express";
import {
    changePassword,
    getMe,
    getPendingLogin,
    login,
    logout,
    ownerLogin,
    acceptPrivacy,
    getPrivacyInfo,
    resendSignInCode,
    sendSignInCodeBy,
    setSignInPhone,
    updateMe,
    verifySignInCode,
    sendLinkAlternativeCode,
    verifyLinkAlternativeCode,
} from "../controllers/auth.controller.js";
import { emailRecoveryCode, resendRecoveryCode, setRecoveredPassword, startRecovery, textRecoveryCode, verifyRecoveryCode } from "../controllers/recovery.controller.js";
import { confirmAuthenticator, getAuthenticator, getLoginMethod, removeAuthenticator, renewBackupCodes, setLoginMethod, skipAuthenticatorSetup, startAuthenticatorSetup } from "../controllers/authenticator.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/login", login);
router.post("/owner-login", ownerLogin);
router.get("/privacy", getPrivacyInfo);
router.post("/privacy/accept", authenticateToken, acceptPrivacy);
// "Can't access your account?": a texted code, then a new password.
router.post("/recover/start", startRecovery);
router.post("/recover/text", textRecoveryCode);
// A code to the account's personal Gmail.
router.post("/recover/gmail", emailRecoveryCode);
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
router.post("/authenticator/backup-codes", authenticateToken, renewBackupCodes);
router.post("/authenticator/skip", authenticateToken, skipAuthenticatorSetup);
router.get("/login-method", authenticateToken, getLoginMethod);
router.post("/login-method", authenticateToken, setLoginMethod);
router.post("/authenticator/alt/send", authenticateToken, sendLinkAlternativeCode);
router.post("/authenticator/alt/verify", authenticateToken, verifyLinkAlternativeCode);
// Which login step is open (a pending token only): lets a refreshed page
// come back to its step instead of trusting what the browser saved.
router.get("/pending", authenticateToken, getPendingLogin);
router.post("/logout", authenticateToken, logout);
router.get("/me", authenticateToken, getMe);
router.put("/me", authenticateToken, updateMe);

export default router;
