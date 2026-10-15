import jwt from "jsonwebtoken";
import pool from "../config/database.js";
import { appRequestHeader, appRequestValue, requestToken } from "../utils/session.js";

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
      message: "Access token is required.",
    });
  }

  // With the cookie, a change must come from the TraiSki app itself (see
  // utils/session.js): this blocks forged requests from other websites.
  if (fromCookie && !["GET", "HEAD", "OPTIONS"].includes(req.method) && req.headers[appRequestHeader] !== appRequestValue) {
    return res.status(403).json({
      success: false,
      message: "This request did not come from the TraiSki app.",
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(403).json({
      success: false,
      code: "SESSION_ENDED",
      message: "Invalid or expired token.",
    });
  }

  try {
    // A token stays valid for a day; a deactivated account or a changed
    // role must stop working right away.
    // ...and a signed-out token, or one from before a password change, too.
    const [[account]] = await pool.query(
      `SELECT u.status, u.role, p.tokens_valid_after, p.current_session_jti,
              EXISTS (SELECT 1 FROM revoked_tokens r WHERE r.jti = ?) AS revoked
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.user_id
       WHERE u.user_id = ?`,
      [decoded.jti ?? "", decoded.user_id]
    );
    const issuedBeforeCutoff = account?.tokens_valid_after
      && decoded.iat < Math.floor(new Date(account.tokens_valid_after).getTime() / 1000);
    if (!account || account.status !== "active" || account.role !== decoded.role || account.revoked || issuedBeforeCutoff) {
      return res.status(403).json({
        success: false,
        code: "SESSION_ENDED",
        message: "Your sign-in has ended. Please sign in again.",
      });
    }
    // A student signed in on another device since: this older sign-in ends.
    if (account.role === "student" && account.current_session_jti && account.current_session_jti !== decoded.jti) {
      return res.status(403).json({
        success: false,
        code: "SESSION_ENDED",
        reason: "OTHER_DEVICE",
        message: "You were signed out because your account was signed in on another device.",
      });
    }
  } catch (error) {
    console.error("Account check error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not verify your account. Please try again.",
    });
  }

  req.user = decoded;
  touchLastSeen(decoded.user_id);
  next();
}