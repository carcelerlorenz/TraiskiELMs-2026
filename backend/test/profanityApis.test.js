// Checks the outside profanity services: what blocks text, what makes the
// check unavailable, and that an answer is not asked for twice.
// Run with: npm test (nothing leaves this computer; fetch is replaced).
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.PROFANITY_APIS = "on";
process.env.SIGHTENGINE_API_USER = "test-user";
process.env.SIGHTENGINE_API_SECRET = "test-secret";
process.env.PROFANITY_API_TIMEOUT_MS = "500";
const { checkWithApis, chunkForProfanityDev, clearModerationCache, moderationProviderNames } =
    await import("../src/utils/profanityApis.js");

// Answers per host: { status, body }, an Error to throw, or a function.
function fakeFetch(answers) {
    const calls = [];
    globalThis.fetch = async (url, options) => {
        const host = new URL(url).host;
        calls.push({ host, options });
        const answer = typeof answers[host] === "function" ? answers[host]() : answers[host];
        if (answer instanceof Error) throw answer;
        return new Response(typeof answer.body === "string" ? answer.body : JSON.stringify(answer.body), {
            status: answer.status,
            headers: { "Content-Type": "application/json" },
        });
    };
    return calls;
}

const devClean = { status: 200, body: { isProfanity: false, score: 0.1 } };
const devProfane = { status: 200, body: { isProfanity: true, score: 0.97, flaggedFor: "shit" } };
const sightClean = { status: 200, body: { status: "success", profanity: { matches: [] } } };
const sightMatch = (intensity) => ({
    status: 200,
    body: { status: "success", profanity: { matches: [{ type: "insult", intensity, match: "x", start: 0, end: 1 }] } },
});
const sightBadKey = {
    status: 401,
    body: { status: "failure", error: { type: "argument_error", code: 1, message: "Incorrect API user or API secret" } },
};

const check = (texts) => {
    clearModerationCache();
    return checkWithApis(texts);
};

test("both services are in use when the key is set", () => {
    assert.deepEqual(moderationProviderNames, ["profanity.dev", "Sightengine"]);
});

test("clean text passes both services", async () => {
    const calls = fakeFetch({ "vector.profanity.dev": devClean, "api.sightengine.com": sightClean });
    assert.deepEqual(await check(["Good morning po, tanong lang about sa module."]), {
        blocked: false,
        unavailable: false,
        reason: "",
    });
    assert.deepEqual(calls.map((call) => call.host).sort(), ["api.sightengine.com", "vector.profanity.dev"]);
});

test("profanity.dev alone blocks the text", async () => {
    fakeFetch({ "vector.profanity.dev": devProfane, "api.sightengine.com": sightClean });
    const verdict = await check(["this is rude"]);
    assert.equal(verdict.blocked, true);
    assert.match(verdict.reason, /^profanity\.dev:/);
});

test("Sightengine alone blocks the text", async () => {
    fakeFetch({ "vector.profanity.dev": devClean, "api.sightengine.com": sightMatch("high") });
    const verdict = await check(["tagalog profanity here"]);
    assert.equal(verdict.blocked, true);
    assert.match(verdict.reason, /^Sightengine: insult \(high\)/);
});

test("a mild (low) match does not block while the default is medium", async () => {
    fakeFetch({ "vector.profanity.dev": devClean, "api.sightengine.com": sightMatch("low") });
    assert.equal((await check(["mildly rude"])).blocked, false);
});

test("a medium match blocks", async () => {
    fakeFetch({ "vector.profanity.dev": devClean, "api.sightengine.com": sightMatch("medium") });
    assert.equal((await check(["rude"])).blocked, true);
});

test("a service that cannot be reached makes the check unavailable, not clean", async () => {
    fakeFetch({ "vector.profanity.dev": new Error("getaddrinfo ENOTFOUND"), "api.sightengine.com": sightClean });
    const verdict = await check(["clean text"]);
    assert.equal(verdict.blocked, false);
    assert.equal(verdict.unavailable, true);
});

test("a timeout makes the check unavailable", async () => {
    globalThis.fetch = async (url, options) =>
        new Promise((resolve, reject) => {
            options.signal.addEventListener("abort", () => reject(new Error("The operation was aborted")));
        });
    const verdict = await check(["clean text"]);
    assert.equal(verdict.unavailable, true);
});

test("a bad key makes the check unavailable", async () => {
    fakeFetch({ "vector.profanity.dev": devClean, "api.sightengine.com": sightBadKey });
    const verdict = await check(["clean text"]);
    assert.equal(verdict.blocked, false);
    assert.equal(verdict.unavailable, true);
    assert.match(verdict.reason, /Incorrect API user/);
});

test("an answer that is not JSON makes the check unavailable", async () => {
    fakeFetch({ "vector.profanity.dev": { status: 200, body: "<html>down</html>" }, "api.sightengine.com": sightClean });
    assert.equal((await check(["clean text"])).unavailable, true);
});

test("an answer missing the documented fields makes the check unavailable", async () => {
    fakeFetch({ "vector.profanity.dev": devClean, "api.sightengine.com": { status: 200, body: { status: "success" } } });
    assert.equal((await check(["clean text"])).unavailable, true);
});

test("one service saying profanity still blocks while the other is down", async () => {
    fakeFetch({ "vector.profanity.dev": new Error("down"), "api.sightengine.com": sightMatch("high") });
    const verdict = await check(["rude"]);
    assert.equal(verdict.blocked, true);
    assert.equal(verdict.unavailable, false);
});

test("the same text is not sent twice", async () => {
    const calls = fakeFetch({ "vector.profanity.dev": devClean, "api.sightengine.com": sightClean });
    clearModerationCache();
    await checkWithApis(["Same question twice"]);
    await checkWithApis(["Same question twice"]);
    assert.equal(calls.length, 2, "two services, one request each");
});

test("a failed check is not remembered, so the next try asks again", async () => {
    const calls = fakeFetch({ "vector.profanity.dev": new Error("down"), "api.sightengine.com": sightClean });
    clearModerationCache();
    await checkWithApis(["Try again please"]);
    await checkWithApis(["Try again please"]);
    assert.equal(calls.length, 4);
});

test("the pieces of one post go as a single request each", async () => {
    const calls = fakeFetch({ "vector.profanity.dev": devClean, "api.sightengine.com": sightClean });
    clearModerationCache();
    await checkWithApis(["A title", "The details", "tags"]);
    assert.equal(calls.length, 2);
    // Sightengine sees the pieces as written; profanity.dev sees them after
    // the chunker has run them together.
    assert.equal(calls.find((call) => call.host === "api.sightengine.com").options.body.get("text"),
        "A title\nThe details\ntags");
    assert.equal(JSON.parse(calls.find((call) => call.host === "vector.profanity.dev").options.body).message,
        "A title The details tags");
});

test("empty text asks nothing", async () => {
    const calls = fakeFetch({ "vector.profanity.dev": devClean, "api.sightengine.com": sightClean });
    clearModerationCache();
    assert.equal((await checkWithApis(["", "   ", null])).blocked, false);
    assert.equal(calls.length, 0);
});

test("long text is cut into pieces profanity.dev accepts", () => {
    const chunks = chunkForProfanityDev(Array.from({ length: 200 }, (_, i) => `word${i}`).join(" "));
    assert.ok(chunks.length > 1 && chunks.length <= 4);
    for (const chunk of chunks) {
        assert.ok(chunk.split(/\s/).length <= 35, "35 words is its limit");
        assert.ok(chunk.length <= 1000, "1000 characters is its limit");
    }
});

test("a single very long run of characters is cut too", () => {
    const [chunk] = chunkForProfanityDev("a".repeat(5000));
    assert.ok(chunk.length <= 1000);
});
