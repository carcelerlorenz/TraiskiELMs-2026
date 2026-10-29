// The 2FA bypass the adviser found: a refresh on the "Link an authenticator
// app" screen opened the dashboard, because a correct password already handed
// out a full day-long session that only the pages were asked not to use.
//
// A login that is not finished now holds a pending token instead
// (utils/pendingLogin.js): short-lived, in its own cookie, and accepted on
// the remaining step routes and nowhere else. These checks cover the gate
// that enforces it. Run with: npm test (no database needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import {
    issuePendingToken,
    pendingAllows,
    pendingLifetimeMinutes,
    pendingRefusal,
    pendingStep,
    pendingStepRoutes,
    routeKey,
} from "../src/utils/pendingLogin.js";
import { pendingCookieName, requestToken, sessionCookieName } from "../src/utils/session.js";

// A login waiting on `step`, as the token carries it.
const pendingToken = (step) => ({ user_id: 7, username: "zz.audit.student", role: "student", pending: true, step });
// A finished login: a session token has no `pending` claim at all.
const sessionToken = () => ({ user_id: 7, username: "zz.audit.student", role: "student" });

// Pages a half-finished login must not reach. The first is the one the
// portal asks for on every start: answering it was what made the dashboard
// open on a refresh.
const protectedRequests = [
    ["GET", "/api/auth/me"],
    ["PUT", "/api/auth/me"],
    ["GET", "/api/student/dashboard"],
    ["GET", "/api/student/subjects"],
    ["GET", "/api/teacher/classes"],
    ["GET", "/api/admin/users"],
    ["GET", "/api/notifications"],
    ["GET", "/api/messages"],
    ["GET", "/api/announcements"],
    ["GET", "/api/schedule/me"],
    ["POST", "/api/auth/authenticator/remove"],
    ["POST", "/api/auth/authenticator/backup-codes"],
    ["GET", "/api/auth/login-method"],
    ["POST", "/api/auth/login-method"],
];

const steps = ["password", "privacy", "authenticator"];

// --- the steps are asked in order, and only while something is left ---

test("the open step follows the order password, privacy, authenticator", () => {
    assert.equal(pendingStep({ mustChangePassword: true, mustAcceptPrivacy: true, mustLinkAuthenticator: true }), "password");
    assert.equal(pendingStep({ mustAcceptPrivacy: true, mustLinkAuthenticator: true }), "privacy");
    assert.equal(pendingStep({ mustLinkAuthenticator: true }), "authenticator");
});

test("nothing left to do means no pending step, so the session may be issued", () => {
    assert.equal(pendingStep({}), null);
    assert.equal(pendingStep(), null);
});

// --- a refresh on a step screen must not log the user in ---

test("refreshing on any step screen does not open the portal", () => {
    // A refresh asks for the signed-in account first. With a pending token
    // that is refused, so there is no account to show a dashboard for.
    for (const step of steps) {
        const refused = pendingRefusal(pendingToken(step), "GET", "/api/auth/me");
        assert.ok(refused, `${step}: GET /api/auth/me was allowed`);
        assert.equal(refused.status, 401);
        assert.equal(refused.body.code, "PENDING_LOGIN");
        // The answer names the step, so the page returns to it.
        assert.equal(refused.body.step, step);
    }
});

test("a pending token is refused on every protected API, whatever the step", () => {
    for (const step of steps) {
        for (const [method, url] of protectedRequests) {
            const refused = pendingRefusal(pendingToken(step), method, url);
            assert.ok(refused, `${step}: ${method} ${url} was allowed`);
            assert.equal(refused.status, 401, `${step}: ${method} ${url}`);
            assert.equal(refused.body.code, "PENDING_LOGIN");
        }
    }
});

test("a pending token may read which step is open, and log out", () => {
    for (const step of steps) {
        assert.equal(pendingRefusal(pendingToken(step), "GET", "/api/auth/pending"), null);
        assert.equal(pendingRefusal(pendingToken(step), "POST", "/api/auth/logout"), null);
    }
});

// --- each step's own screen keeps working ---

test("the first password change works on a pending token", () => {
    assert.equal(pendingRefusal(pendingToken("password"), "POST", "/api/auth/change-password"), null);
});

test("agreeing to the Privacy Notice works on a pending token", () => {
    assert.equal(pendingRefusal(pendingToken("privacy"), "POST", "/api/auth/privacy/accept"), null);
});

test("the QR setup and its code work on a pending token", () => {
    for (const url of ["/api/auth/authenticator/setup", "/api/auth/authenticator/confirm"]) {
        assert.equal(pendingRefusal(pendingToken("authenticator"), "POST", url), null, url);
    }
});

// Linking the app and adding a Gmail are required: "Set up later", a text
// or email code instead of the app, and "Skip for now" are closed.
test("no way around the authenticator or Gmail step on a pending token", () => {
    for (const url of ["/api/auth/authenticator/skip", "/api/auth/authenticator/alt/send", "/api/auth/authenticator/alt/verify", "/api/auth/gmail/skip"]) {
        assert.equal(pendingRefusal(pendingToken("authenticator"), "POST", url)?.status, 401, url);
    }
});

test("the Gmail step's send and verify work on a pending token", () => {
    for (const url of ["/api/auth/gmail/send", "/api/auth/gmail/verify"]) {
        assert.equal(pendingRefusal(pendingToken("gmail"), "POST", url), null, url);
    }
});

// --- a finished login is untouched ---

test("a completed login reaches every page", () => {
    for (const [method, url] of protectedRequests) {
        assert.equal(pendingRefusal(sessionToken(), method, url), null, `${method} ${url}`);
    }
});

test("a completed login is not sent back to any step", () => {
    assert.equal(pendingRefusal(sessionToken(), "GET", "/api/auth/me"), null);
    assert.equal(pendingRefusal(undefined, "GET", "/api/auth/me"), null);
    assert.equal(pendingRefusal(null, "GET", "/api/student/dashboard"), null);
});

// --- the allowlist is matched exactly, so no spelling slips past ---

test("the route is matched without its query or a trailing slash", () => {
    assert.equal(routeKey("get", "/api/auth/pending?x=1"), "GET /api/auth/pending");
    assert.equal(routeKey("GET", "/api/auth/me/"), "GET /api/auth/me");
    assert.equal(routeKey("POST", "/api/auth/logout//"), "POST /api/auth/logout");
});

test("a protected page cannot be reached by respelling its address", () => {
    for (const url of [
        "/api/auth/me/",
        "/api/auth/me?x=1",
        "/API/AUTH/ME",
        "/api/auth/pending/../me",
        "/api/student/dashboard/",
    ]) {
        assert.ok(pendingRefusal(pendingToken("authenticator"), "GET", url), url);
    }
});

test("the step routes are reached by their own method only", () => {
    // The QR setup is a POST; asking for it as a GET is not on the list.
    assert.ok(pendingRefusal(pendingToken("authenticator"), "GET", "/api/auth/authenticator/setup"));
    assert.ok(pendingRefusal(pendingToken("password"), "GET", "/api/auth/change-password"));
});

test("every allowed route is a login step, reading the step, or logging out", () => {
    // Keeps the list from quietly growing: a new entry has to be a step.
    const allowed = [...pendingStepRoutes];
    assert.ok(allowed.length > 0);
    for (const route of allowed) {
        assert.match(route, /^(GET|POST) \/api\/auth\//, route);
        assert.ok(pendingAllows(...route.split(" ")), route);
    }
    // Nothing that reads or changes an account is on it.
    assert.ok(!pendingStepRoutes.has("GET /api/auth/me"));
    assert.ok(!pendingStepRoutes.has("PUT /api/auth/me"));
});

// --- the token itself: short-lived, and never mistaken for a session ---

test("a pending token says so, carries its step, and expires in minutes", () => {
    process.env.JWT_SECRET ??= "test-secret";
    const token = issuePendingToken(
        { user_id: 7, username: "zz.audit.student", email: "s@example.com", role: "student" },
        { step: "authenticator", remember: true }
    );
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    assert.equal(decoded.pending, true);
    assert.equal(decoded.step, "authenticator");
    assert.equal(decoded.user_id, 7);
    // "Remember me" is kept for the session that follows, not applied now.
    assert.equal(decoded.rm, true);
    // Minutes, not the session's day.
    const minutes = (decoded.exp - decoded.iat) / 60;
    assert.equal(minutes, pendingLifetimeMinutes);
    assert.ok(minutes <= 10, "a pending login must not last longer than 10 minutes");
    // It has an id, so logging out can cancel it.
    assert.ok(decoded.jti);
    // And it is refused on the portal, as every check above expects.
    assert.ok(pendingRefusal(decoded, "GET", "/api/auth/me"));
});

test("the pending token is read from its own cookie, never the session one", () => {
    // A login on its steps has only the pending cookie.
    assert.deepEqual(
        requestToken({ headers: { cookie: `${pendingCookieName}=abc` } }),
        { token: "abc", fromCookie: true }
    );
    // Once the session is issued, that is what is used.
    assert.deepEqual(
        requestToken({ headers: { cookie: `${pendingCookieName}=abc; ${sessionCookieName}=xyz` } }),
        { token: "xyz", fromCookie: true }
    );
    assert.notEqual(pendingCookieName, sessionCookieName);
});
