// Checks that a failed SMS provider falls back to the other one.
// Run with: npm test (nothing is really sent; fetch is replaced).
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.SEMAPHORE_API_KEY = "test-semaphore-key";
process.env.PHILSMS_API_TOKEN = "test-philsms-token";
process.env.PHILSMS_SENDER_ID = "TraiSki";
delete process.env.SMS_PRIMARY;
const { sendSms, SmsError, smsProviderNames } = await import("../src/utils/sms.js");

function fakeFetch(answers) {
    const calls = [];
    globalThis.fetch = async (url, options) => {
        const host = new URL(url).host;
        calls.push({ host, options });
        const answer = answers[host];
        if (answer instanceof Error) throw answer;
        return new Response(JSON.stringify(answer.body), { status: answer.status });
    };
    return calls;
}

const semaphoreOk = { status: 200, body: [{ message_id: 1 }] };
const semaphoreDown = { status: 500, body: { error: "down" } };
const philOk = { status: 200, body: { status: "success", data: {} } };
const philError = { status: 200, body: { status: "error", message: "Insufficient balance" } };

test("Semaphore goes first, PhilSMS is the backup", () => {
    assert.deepEqual(smsProviderNames, ["Semaphore", "PhilSMS"]);
});

test("when Semaphore works, PhilSMS is not used", async () => {
    const calls = fakeFetch({ "api.semaphore.co": semaphoreOk, "dashboard.philsms.com": philOk });
    await sendSms("09171234567", "{otp} is your code", "123456");
    assert.deepEqual(calls.map((call) => call.host), ["api.semaphore.co"]);
});

test("when Semaphore fails, the same text goes through PhilSMS", async () => {
    const calls = fakeFetch({ "api.semaphore.co": semaphoreDown, "dashboard.philsms.com": philOk });
    await sendSms("09171234567", "{otp} is your code", "123456");
    assert.deepEqual(calls.map((call) => call.host), ["api.semaphore.co", "dashboard.philsms.com"]);
    const body = JSON.parse(calls[1].options.body);
    assert.equal(body.recipient, "639171234567");
    assert.equal(body.sender_id, "TraiSki");
    assert.equal(body.message, "123456 is your code");
    assert.equal(calls[1].options.headers.Authorization, "Bearer test-philsms-token");
});

test("Semaphore unreachable also falls back", async () => {
    const calls = fakeFetch({ "api.semaphore.co": new Error("timeout"), "dashboard.philsms.com": philOk });
    await sendSms("09171234567", "hello");
    assert.equal(calls.length, 2);
});

test("when both fail, the error names both", async () => {
    fakeFetch({ "api.semaphore.co": semaphoreDown, "dashboard.philsms.com": philError });
    await assert.rejects(sendSms("09171234567", "hello"), (error) =>
        error instanceof SmsError && /Semaphore/.test(error.message) && /Insufficient balance/.test(error.message));
});
