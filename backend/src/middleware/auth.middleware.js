import jwt from "jsonwebtoken";
import pool from "../config/database.js";
import { appRequestHeader, appRequestValue, oneSessionOnly, requestToken } from "../utils/session.js";
import { messages } from "../utils/messages.js";
import { privacyVersion } from "../utils/privacy.js";
import { pendingRefusal, routeKey } from "../utils/pendingLogin.js";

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
    // A token stays valid for a day; an archived account or a changed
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
    // A setup-only login from the older scheme, which put the authenticator
    // setup in the session cookie itself: no longer honoured, so those log in
    // again and get a pending token (utils/pendingLogin.js).
    const staleSetup = Boolean(decoded.link);
    if (!account || account.status !== "active" || account.role !== decoded.role || account.revoked || issuedBeforeCutoff || staleSetup) {
      return res.status(403).json({
        success: false,
        code: "SESSION_ENDED",
        message: messages.sessionExpired,
      });
    }

    // A pending login (utils/pendingLogin.js): the password was right but a
    // step is still open. It is not a session, so only the step routes work
    // and every other request is refused, reading included.
    if (decoded.pending) {
      const refused = pendingRefusal(decoded, req.method, req.originalUrl);
      if (refused) return res.status(refused.status).json(refused.body);
    } else {
      // The rest is for sessions. A pending login skips it: agreeing to the
      // Privacy Notice is one of its own steps, and it holds no session to
      // be replaced by another device.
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
      if (account.privacy_version !== privacyVersion && !privacyRoutes.has(routeKey(req.method, req.originalUrl))) {
        return res.status(403).json({
          success: false,
          code: "PRIVACY_REQUIRED",
          message: "Privacy Notice agreement required.",
        });
      }
    }
  } catch (error) {
    console.error("Account check error:", error);
    return res.status(500).json({
      success: false,
      message: "Verification failed.",
    });
  }

  req.user = decoded;
  // Nobody is online until the portal opens, so a pending login does not
  // count as activity in Messages.
  if (!decoded.pending) touchLastSeen(decoded.user_id);
  next();
}

const privacyRoutes = new Set([
  "GET /api/auth/me",
  "POST /api/auth/privacy/accept",
  "POST /api/auth/change-password",
  "POST /api/auth/logout",
]);
