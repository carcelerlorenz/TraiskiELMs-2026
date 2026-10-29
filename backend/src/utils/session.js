// The sign-in token travels in an httpOnly cookie, which page scripts cannot
// read: even a script that somehow got into the page could not steal it. API
// clients (and tests) may still send it as "Authorization: Bearer <token>".
//
// Cookies are sent by the browser automatically, so a change made with the
// cookie must also carry the X-Requested-With header the TraiSki app sends.
// Another website cannot add that header to a request, so it cannot make a
// signed-in user's browser change anything (cross-site request forgery).

export const sessionCookieName = "traiski_token";
// SINGLE_SESSION in .env (default true): one active login per account; a new
// login ends the older one ("Session ended. Logged in on another device.").
// false: only students are limited to one.
export const singleSession = String(process.env.SINGLE_SESSION ?? "true").trim().toLowerCase() !== "false";
export const oneSessionOnly = (role) => singleSession || role === "student";
export const appRequestHeader = "x-requested-with";
export const appRequestValue = "TraiSki";

const dayMs = 24 * 60 * 60 * 1000;

function cookieOptions() {
    // COOKIE_SAMESITE=none only when the frontend and API are on different
    // sites (it then needs HTTPS); the default suits one site.
    const sameSite = (process.env.COOKIE_SAMESITE || "lax").toLowerCase();
    return {
        httpOnly: true,
        sameSite,
        secure: sameSite === "none" || process.env.NODE_ENV === "production" || process.env.COOKIE_SECURE === "true",
        path: "/"
    };
}

export function readCookie(req, name) {
    const header = req.headers.cookie;
    if (!header) return null;
    for (const part of header.split(";")) {
        const at = part.indexOf("=");
        if (at === -1) continue;
        if (part.slice(0, at).trim() === name) {
            try {
                return decodeURIComponent(part.slice(at + 1).trim());
            } catch {
                return null;
            }
        }
    }
    return null;
}

// The token on this request and where it came from. A login still on its
// steps has no session cookie, only the pending one (utils/pendingLogin.js),
// so that is read when there is no session.
export function requestToken(req) {
    const bearer = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7).trim() : null;
    if (bearer) return { token: bearer, fromCookie: false };
    const cookie = readCookie(req, sessionCookieName) || readCookie(req, pendingCookieName);
    return { token: cookie || null, fromCookie: Boolean(cookie) };
}

// "Remember me" keeps the sign-in for the token's day; otherwise it ends when
// the browser closes.
export function setSessionCookie(res, token, remember) {
    res.cookie(sessionCookieName, token, { ...cookieOptions(), ...(remember ? { maxAge: dayMs } : {}) });
    // The login is finished: the pending token has nothing left to allow.
    clearPendingCookie(res);
}

export function clearSessionCookie(res) {
    res.clearCookie(sessionCookieName, cookieOptions());
    // Logging out, or closing a step, drops a half-finished login too.
    clearPendingCookie(res);
    // Logging out locks System Settings again too.
    clearSettingsCookie(res);
}

// A login waiting on its remaining steps (utils/pendingLogin.js): a separate,
// short-lived cookie, so the session cookie never holds a token that has not
// finished logging in. It always expires with the token, remembered or not.
export const pendingCookieName = "traiski_pending";

export function setPendingCookie(res, token, maxAgeMs) {
    res.cookie(pendingCookieName, token, { ...cookieOptions(), maxAge: maxAgeMs });
}

export function clearPendingCookie(res) {
    res.clearCookie(pendingCookieName, cookieOptions());
}

// System Settings unlock (utils/settingsLock.js): a short-lived cookie.
export const settingsCookieName = "traiski_settings";
export function setSettingsCookie(res, token, maxAgeMs) {
    res.cookie(settingsCookieName, token, { ...cookieOptions(), maxAge: maxAgeMs });
}
export function clearSettingsCookie(res) {
    res.clearCookie(settingsCookieName, cookieOptions());
}

// "Trust this device" (see SIGN_IN_TRUST_DAYS): a separate cookie that only
// skips the sign-in code; it never signs anyone in without the password.
export const deviceCookieName = "traiski_device";

export function setDeviceCookie(res, secret, days) {
    res.cookie(deviceCookieName, secret, { ...cookieOptions(), maxAge: days * dayMs });
}
