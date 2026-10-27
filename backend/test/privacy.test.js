// Checks the retention rules in the Privacy Notice (utils/privacy.js).
// Run with: npm test (no database needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { messagesKeptSince, retention, schoolYearStart } from "../src/utils/privacy.js";

test("a school year starts in June", () => {
    assert.equal(retention.schoolYearStartMonth, Number(process.env.SCHOOL_YEAR_START_MONTH ?? 6));
    assert.deepEqual(schoolYearStart(new Date(2026, 9, 27)), new Date(2026, 5, 1));
    assert.deepEqual(schoolYearStart(new Date(2027, 2, 10)), new Date(2026, 5, 1));
    assert.deepEqual(schoolYearStart(new Date(2026, 5, 1)), new Date(2026, 5, 1));
});

test("messages are kept for their school year plus one more", () => {
    // In SY 2026–2027, messages from SY 2025–2026 stay; older ones go.
    assert.deepEqual(messagesKeptSince(new Date(2026, 9, 27)), new Date(2026 - retention.messageExtraSchoolYears, 5, 1));
});

test("Login Activity is kept at least 90 days", () => {
    assert.ok(retention.loginActivityDays >= 90);
});
