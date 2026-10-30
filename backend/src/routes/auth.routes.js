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
    sendGmailStepCode,
    setUpGmailLater,
    getGmailStatus,
    verifyGmailStepCode,
} from "../controllers/auth.controller.js";
import { emailRecoveryCode, resendRecoveryCode, setRecoveredPassword, startRecovery, textRecoveryCode, verifyRecoveryCode } from "../controllers/recovery.controller.js";
import { confirmAuthenticator, getAuthenticator, getLoginMethod, removeAuthenticator, renewBackupCodes, setLoginMethod, startAuthenticatorSetup } from "../controllers/authenticator.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { getCaptchaConfig, requireCaptcha } from "../utils/captcha.js";

const router = express.Router();

// "Verify you are human" before a password is checked or a recovery starts
// (utils/captcha.js; off until its keys are set).
router.get("/captcha", getCaptchaConfig);
router.post("/login", requireCaptcha, login);
router.post("/owner-login", requireCaptcha, ownerLogin);
router.get("/privacy", getPrivacyInfo);
router.post("/privacy/accept", authenticateToken, acceptPrivacy);
// "Can't access your account?": a texted code, then a new password.
router.post("/recover/start", requireCaptcha, startRecovery);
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
router.get("/login-method", authenticateToken, getLoginMethod);
router.post("/login-method", authenticateToken, setLoginMethod);
// "Add your Gmail" after the app is linked (a pending login), or in My
// Profile for an account with no Gmail yet; "Set up later" skips the step.
router.get("/gmail", authenticateToken, getGmailStatus);
router.post("/gmail/send", authenticateToken, sendGmailStepCode);
router.post("/gmail/verify", authenticateToken, verifyGmailStepCode);
router.post("/gmail/later", authenticateToken, setUpGmailLater);
// Which login step is open (a pending token only): lets a refreshed page
// come back to its step instead of trusting what the browser saved.
router.get("/pending", authenticateToken, getPendingLogin);
router.post("/logout", authenticateToken, logout);
router.get("/me", authenticateToken, getMe);
router.put("/me", authenticateToken, updateMe);

export default router;
