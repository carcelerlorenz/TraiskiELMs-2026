// Checks the access and input protections every request goes through.
// Run with: npm test (no database needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "path";
import { requireRole } from "../src/middleware/role.middleware.js";
import { limitTextFields, maxTextLength } from "../src/middleware/limitTextFields.js";
import { readCookie, requestToken, sessionCookieName } from "../src/utils/session.js";
import { contentTypeFor, resolveUpload, uploadsRoot } from "../src/utils/files.js";

// A stand-in for Express's response that records the status and body.
function fakeResponse() {
    return {
        statusCode: 200,
        body: null,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
    };
}

function runMiddleware(middleware, req) {
    const res = fakeResponse();
    let nextCalled = false;
    middleware(req, res, () => { nextCalled = true; });
    return { res, nextCalled };
}

test("requireRole refuses a request that is not signed in", () => {
    const { res, nextCalled } = runMiddleware(requireRole("admin"), {});
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
});

test("requireRole refuses a student on an admin page", () => {
    const { res, nextCalled } = runMiddleware(requireRole("admin"), { user: { role: "student" } });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
});

test("requireRole lets an allowed role through", () => {
    const { nextCalled } = runMiddleware(requireRole("admin", "teacher"), { user: { role: "teacher" } });
    assert.equal(nextCalled, true);
});

test("limitTextFields refuses text over the limit, even nested", () => {
    const long = "a".repeat(maxTextLength + 1);
    const { res, nextCalled } = runMiddleware(limitTextFields, { body: { post: { content: long } } });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 413);
});

test("limitTextFields accepts normal text and skips uploaded files", () => {
    const file = "a".repeat(maxTextLength + 1);
    const { nextCalled } = runMiddleware(limitTextFields, { body: { title: "Quiz 1", file } });
    assert.equal(nextCalled, true);
});

test("the sign-in token is read from the Bearer header first", () => {
    const req = { headers: { authorization: "Bearer abc", cookie: `${sessionCookieName}=xyz` } };
    assert.deepEqual(requestToken(req), { token: "abc", fromCookie: false });
});

test("the sign-in token is read from the cookie and marked as such", () => {
    const req = { headers: { cookie: `theme=dark; ${sessionCookieName}=xyz` } };
    assert.deepEqual(requestToken(req), { token: "xyz", fromCookie: true });
});

test("no token at all gives null", () => {
    assert.deepEqual(requestToken({ headers: {} }), { token: null, fromCookie: false });
});

test("a malformed cookie value is ignored instead of crashing", () => {
    assert.equal(readCookie({ headers: { cookie: `${sessionCookieName}=%E0%A4%A` } }, sessionCookieName), null);
});

test("uploads cannot be read from outside the uploads folder", () => {
    assert.equal(resolveUpload("../.env"), null);
    assert.equal(resolveUpload("../../backend/.env"), null);
    assert.equal(resolveUpload(path.resolve(uploadsRoot, "..", "secret.txt")), null);
});

test("a normal stored file resolves inside the uploads folder", () => {
    assert.equal(resolveUpload("submissions/file.pdf"), path.join(uploadsRoot, "submissions", "file.pdf"));
});

test("files are served by extension, and web pages never as HTML", () => {
    assert.equal(contentTypeFor("Report.PDF"), "application/pdf");
    assert.equal(contentTypeFor("page.html"), "application/octet-stream");
    assert.equal(contentTypeFor("script.svg"), "application/octet-stream");
});
