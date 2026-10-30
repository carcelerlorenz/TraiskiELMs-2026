import "dotenv/config";
import crypto from "crypto";
import jwt from "jsonwebtoken";

// A right password does not finish a login. A temporary password may have to
// be changed, the Privacy Notice and Terms of Use agreed to, and an
// authenticator app linked, then the person's own Gmail added, before the
// portal opens. Until every required step is done the account holds a
// *pending* token, never a session:
//
//   - it lives for pendingLifetimeMinutes, not a day;
//   - it travels in its own cookie (utils/session.js), so the session cookie
//     never holds a half-finished login;
//   - the server accepts it on the step routes below and refuses it with 401
//     everywhere else (middleware/auth.middleware.js).
//
// The full session is issued only once the last step is done, so a refresh on
// a step screen returns to that step, and an expired pending token returns to
// the login page. Before this, the password alone got a full day-long session
// that the pages were merely asked not to use: a refresh on the "Link an
// authenticator app" screen opened the portal (the adviser's finding).
export const pendingLifetimeMinutes = 10;
export const pendingLifetimeMs = pendingLifetimeMinutes * 60 * 1000;

// The steps in the order they are asked. The names are what /auth/pending
// reports and what the pages show.
export const stepOrder = ["password", "privacy", "authenticator", "gmail"];

// The step a login with these requirements is waiting on, or null when none
// is left and the full session may be issued.
export function pendingStep({
    mustChangePassword = false,
    mustAcceptPrivacy = false,
    mustLinkAuthenticator = false,
    mustAddGmail = false,
} = {}) {
    if (mustChangePassword) return "password";
    if (mustAcceptPrivacy) return "privacy";
    if (mustLinkAuthenticator) return "authenticator";
    if (mustAddGmail) return "gmail";
    return null;
}

// What a pending token may be used for: the remaining login steps, reading
// which step is open, and logging out. Everything else is refused, reading
// included.
//
// "GET /api/auth/me" is deliberately not here. It used to be allowed during
// the authenticator setup, and because it answered like any signed-in
// request the pages treated the account as logged in. A pending login reads
// its step from /auth/pending, which tells it nothing else.
export const pendingStepRoutes = new Set([
    "GET /api/auth/pending",
    "POST /api/auth/logout",
    // First password change (a temporary password, or one below the rules).
    "POST /api/auth/change-password",
    // Privacy Notice and Terms of Use.
    "POST /api/auth/privacy/accept",
    // Link an authenticator app (the QR screen).
    "POST /api/auth/authenticator/setup",
    "POST /api/auth/authenticator/confirm",
    // "Add your Gmail" after the app is linked: a code to the Gmail typed,
    // then the code back.
    "POST /api/auth/gmail/send",
    "POST /api/auth/gmail/verify",
    // "Set up later" instead: added in My Profile afterwards.
    "POST /api/auth/gmail/later",
]);

// The route as the set above spells it: the method and the path without its
// query or a trailing slash, so "/api/auth/me/" cannot slip past as something
// else. Anything that does not match exactly is refused, which is the safe
// way round: an unknown spelling is blocked, never allowed.
export function routeKey(method, url) {
    const path = String(url ?? "").split("?")[0].replace(/\/+$/, "");
    return `${String(method ?? "").toUpperCase()} ${path || "/"}`;
}

export const pendingAllows = (method, url) => pendingStepRoutes.has(routeKey(method, url));

// The gate itself: null when this request may go on, or the answer to send.
// A session token (no `pending`) passes everywhere — a finished login is not
// touched by any of this. A pending token passes only on its step routes and
// is refused with 401 anywhere else, so nothing a page does with it can open
// the portal.
export function pendingRefusal(decoded, method, url) {
    if (!decoded?.pending) return null;
    if (pendingAllows(method, url)) return null;
    return {
        status: 401,
        body: {
            success: false,
            code: "PENDING_LOGIN",
            step: decoded.step ?? null,
            message: "Finish logging in first.",
        },
    };
}

// The short-lived token for a login waiting on `step`. rm: "Remember me",
// kept for the full session that follows. It carries no session id of its
// own doing: nothing about it opens the portal.
export function issuePendingToken(user, { step, remember = false }) {
    return jwt.sign(
        {
            user_id: user.user_id,
            username: user.username,
            email: user.email,
            role: user.role,
            pending: true,
            step,
            rm: Boolean(remember),
        },
        process.env.JWT_SECRET,
        { expiresIn: `${pendingLifetimeMinutes}m`, jwtid: crypto.randomUUID() }
    );
}
