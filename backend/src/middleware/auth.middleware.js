import jwt from "jsonwebtoken";
import pool from "../config/database.js";
import { appRequestHeader, appRequestValue, oneSessionOnly, requestToken } from "../utils/session.js";
import { messages } from "../utils/messages.js";
import { passwordOnly } from "../utils/adminLogin.js";
import { privacyVersion } from "../utils/privacy.js";

// Records activity for the online/away status in Messages, at most once a minute
// per user. Never delays or fails the request.
function touchLastSeen(userId) {
  pool.query(
    `INSERT INTO user_profiles (user_id, last_seen_at) VALUES (?, NOW())
     ON DUPLICATE KEY UPDATE last_seen_at = IF(last_seen_at IS NULL OR last_seen_at < NOW() - INTERVAL 1 MINUTE, NOW(), last_seen_at)`,
    [userId]
  ).catch(() => {});
}

export async function authenticateToken(req, res, next) {
  const { token, fromCookie } = requestToken(req);

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Login required.",
    });
  }

  // With the cookie, a change must come from the TraiSki app itself (see
  // utils/session.js): this blocks forged requests from other websites.
  if (fromCookie && !["GET", "HEAD", "OPTIONS"].includes(req.method) && req.headers[appRequestHeader] !== appRequestValue) {
    return res.status(403).json({
      success: false,
      message: "Request not allowed.",
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(403).json({
      success: false,
      code: "SESSION_ENDED",
      message: messages.sessionExpired,
    });
  }

  try {
    // A token stays valid for a day; a deactivated account or a changed
    // role must stop working right away.
    // ...and a signed-out token, or one from before a password change, too.
    const [[account]] = await pool.query(
      `SELECT u.status, u.role, p.is_owner, p.tokens_valid_after, p.current_session_jti, p.privacy_version,
              EXISTS (SELECT 1 FROM revoked_tokens r WHERE r.jti = ?) AS revoked,
              (SELECT s.ended_reason FROM user_sessions s WHERE s.jti = ?) AS ended_reason
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.user_id
       WHERE u.user_id = ?`,
      [decoded.jti ?? "", decoded.jti ?? "", decoded.user_id]
    );
    // Logged out from Login Activity (Super Admin).
    if (account?.ended_reason === "administrator") {
      return res.status(403).json({
        success: false,
        code: "SESSION_ENDED",
        reason: "ADMINISTRATOR",
        message: "Session ended by administrator.",
      });
    }
    const issuedBeforeCutoff = account?.tokens_valid_after
      && decoded.iat < Math.floor(new Date(account.tokens_valid_after).getTime() / 1000);
    // A setup-only login (link an authenticator app) from before admins and
    // the Super Admin were exempted: ended, so they log in with the password.
    const staleSetup = decoded.link && account && passwordOnly(account.role, account.is_owner);
    if (!account || account.status !== "active" || account.role !== decoded.role || account.revoked || issuedBeforeCutoff || staleSetup) {
      return res.status(403).json({
        success: false,
        code: "SESSION_ENDED",
        message: messages.sessionExpired,
      });
    }
    // Logged in on another device since (SINGLE_SESSION): this older login ends.
    if (oneSessionOnly(account.role) && account.current_session_jti && account.current_session_jti !== decoded.jti) {
      return res.status(403).json({
        success: false,
        code: "SESSION_ENDED",
        reason: "OTHER_DEVICE",
        message: "Session ended. Logged in on another device.",
      });
    }
    // Not yet agreed to this Privacy Notice and Terms of Use version: only
    // agreeing, the first password change, the profile and logging out work.
    if (account.privacy_version !== privacyVersion && !privacyRoutes.has(`${req.method} ${req.originalUrl.split("?")[0]}`)) {
      return res.status(403).json({
        success: false,
        code: "PRIVACY_REQUIRED",
        message: "Privacy Notice agreement required.",
      });
    }
  } catch (error) {
    console.error("Account check error:", error);
    return res.status(500).json({
      success: false,
      message: "Verification failed.",
    });
  }

  // A setup-only session (OTP_CHANNEL=authenticator, no app linked yet): only
  // linking the app, the first password change, reading the profile and
  // logging out work until the app is linked.
  if (decoded.link && !linkSetupRoutes.has(`${req.method} ${req.originalUrl.split("?")[0]}`)) {
    return res.status(403).json({
      success: false,
      code: "LINK_AUTHENTICATOR",
      message: "Authenticator app setup required.",
    });
  }

  req.user = decoded;
  touchLastSeen(decoded.user_id);
  next();
}

const privacyRoutes = new Set([
  "GET /api/auth/me",
  "POST /api/auth/privacy/accept",
  "POST /api/auth/change-password",
  "POST /api/auth/logout",
]);

const linkSetupRoutes = new Set([
  "POST /api/auth/privacy/accept",
  "GET /api/auth/me",
  "GET /api/auth/authenticator",
  "POST /api/auth/authenticator/setup",
  "POST /api/auth/authenticator/confirm",
  "POST /api/auth/authenticator/skip",
  "POST /api/auth/authenticator/alt/send",
  "POST /api/auth/authenticator/alt/verify",
  "POST /api/auth/change-password",
  "POST /api/auth/logout",
]);