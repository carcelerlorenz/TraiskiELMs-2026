import "dotenv/config";

// A second opinion on new text, from two outside services, used by
// utils/profanity.js after its own word list has found nothing. Both are off
// until PROFANITY_APIS=on, so a server without internet (or a class demo)
// keeps working on the word list alone.
//
//   profanity.dev   https://www.profanity.dev  (POST https://vector.profanity.dev)
//                   No key. English; its list holds no Filipino words, so it
//                   adds little for Tagalog. Refuses more than 35 words or
//                   1000 characters, so long text goes in chunks.
//   Sightengine     POST https://api.sightengine.com/1.0/text/check.json
//                   Needs SIGHTENGINE_API_USER and SIGHTENGINE_API_SECRET.
//                   Rule-based mode covers Tagalog (lang code "tl").
//
// A service that answers "this is profanity" blocks the text. A service that
// is switched on but cannot be reached, times out or answers something
// unexpected makes the check unavailable: the caller refuses the text rather
// than letting it through unchecked. One service saying "profanity" is enough
// even if the other failed.

const timeoutMs = Number(process.env.PROFANITY_API_TIMEOUT_MS) || 4000;

// Sightengine rates each match low, medium or high. Mild words (low) are left
// to the word list, which the admins control; SIGHTENGINE_MIN_INTENSITY=low
// blocks those too, =high only the worst.
const intensityRank = { low: 1, medium: 2, high: 3 };
const minIntensity = intensityRank[(process.env.SIGHTENGINE_MIN_INTENSITY ?? "medium").toLowerCase()] ?? intensityRank.medium;

// Languages for Sightengine's rules mode, shortest list first as its
// documentation asks. English and Tagalog/Filipino by default.
const languages = (process.env.SIGHTENGINE_LANGS ?? "en,tl").replace(/\s+/g, "");

// profanity.dev's own limit is 35 words / 1000 characters; a chunk stays
// under it. Only the first chunks are sent, so one long message cannot turn
// into a dozen requests; Sightengine still sees the whole text.
const chunkWords = 30;
const chunkChars = 900;
const maxChunks = 4;

// Thrown when a service that is switched on could not give an answer.
export class ModerationUnavailable extends Error {}

const on = (value, fallback = false) => {
    const setting = (value ?? "").toLowerCase();
    if (!setting) return fallback;
    return setting === "on" || setting === "true" || setting === "1";
};

const providers = () => {
    if (!on(process.env.PROFANITY_APIS)) return [];
    return [
        on(process.env.PROFANITY_DEV, true) && { name: "profanity.dev", check: checkWithProfanityDev },
        process.env.SIGHTENGINE_API_USER && process.env.SIGHTENGINE_API_SECRET
            ? { name: "Sightengine", check: checkWithSightengine }
            : null,
    ].filter(Boolean);
};

// Which services are in use, as the settings leave them.
export const moderationProviderNames = providers().map((provider) => provider.name);

// The same text often arrives twice (a retry, a double tap, the same word in
// a title and in the body), so a recent answer is reused instead of paying
// for another request. Memory only: it is empty again when the server starts.
const cacheMs = 5 * 60 * 1000;
const cacheLimit = 500;
const cache = new Map();

function remember(key, verdict) {
    if (cache.size >= cacheLimit) cache.delete(cache.keys().next().value);
    cache.set(key, { verdict, at: Date.now() });
    return verdict;
}

function recall(key) {
    const hit = cache.get(key);
    if (!hit) return null;
    if (Date.now() - hit.at > cacheMs) {
        cache.delete(key);
        return null;
    }
    return hit.verdict;
}

// Only kept for the tests; the server never calls it.
export function clearModerationCache() {
    cache.clear();
}

// The pieces of text of one post or message go as one request: a title and a
// body are about the same thing, and one request is cheaper than three.
const joinTexts = (texts) =>
    texts
        .filter((text) => typeof text === "string")
        .map((text) => text.trim())
        .filter(Boolean)
        .join("\n");

// Asks both services about the text.
// -> { blocked, unavailable, reason }: `blocked` means a service called it
// profanity; `unavailable` means a service that is on could not answer and
// none of the others found anything.
export async function checkWithApis(texts) {
    const clean = { blocked: false, unavailable: false, reason: "" };
    const inUse = providers();
    if (!inUse.length) return clean;

    const text = joinTexts(Array.isArray(texts) ? texts : [texts]);
    if (!text) return clean;

    const cached = recall(text);
    if (cached) return cached;

    const answers = await Promise.allSettled(inUse.map((provider) => provider.check(text)));

    const blocked = answers
        .map((answer, index) => ({ answer, provider: inUse[index] }))
        .find(({ answer }) => answer.status === "fulfilled" && answer.value.blocked);
    if (blocked) {
        return remember(text, {
            blocked: true,
            unavailable: false,
            reason: `${blocked.provider.name}: ${blocked.answer.value.reason}`,
        });
    }

    const failures = answers
        .map((answer, index) => ({ answer, provider: inUse[index] }))
        .filter(({ answer }) => answer.status === "rejected")
        .map(({ answer, provider }) => `${provider.name}: ${answer.reason?.message ?? answer.reason}`);
    if (failures.length) {
        // Not remembered: the next attempt should try the services again.
        console.error("Profanity API unavailable:", failures.join(" | "));
        return { blocked: false, unavailable: true, reason: failures.join(" | ") };
    }

    return remember(text, clean);
}

// Text in pieces small enough for profanity.dev to accept.
export function chunkForProfanityDev(text) {
    const chunks = [];
    let current = "";
    let words = 0;
    const push = () => {
        if (current.trim()) chunks.push(current.trim());
        current = "";
        words = 0;
    };
    for (const word of text.split(/\s+/).filter(Boolean)) {
        // A single very long "word" would still be over the limit on its own.
        const piece = word.length > chunkChars ? word.slice(0, chunkChars) : word;
        if (words >= chunkWords || current.length + piece.length + 1 > chunkChars) push();
        current = current ? `${current} ${piece}` : piece;
        words += 1;
        if (chunks.length >= maxChunks) break;
    }
    push();
    return chunks.slice(0, maxChunks);
}

// POST https://vector.profanity.dev with {"message": "..."}; answers
// {isProfanity, score, flaggedFor?}. The Content-Type must be exactly
// "application/json" (it compares the header as a whole).
async function checkWithProfanityDev(text) {
    for (const chunk of chunkForProfanityDev(text)) {
        let response;
        try {
            response = await fetch("https://vector.profanity.dev", {
                method: "POST",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({ message: chunk }),
                signal: AbortSignal.timeout(timeoutMs),
            });
        } catch (error) {
            throw new ModerationUnavailable(`could not be reached (${error.message})`);
        }
        const answer = await response.json().catch(() => null);
        if (!response.ok || typeof answer?.isProfanity !== "boolean") {
            throw new ModerationUnavailable(`unexpected answer (${response.status}: ${JSON.stringify(answer).slice(0, 150)})`);
        }
        if (answer.isProfanity) return { blocked: true, reason: String(answer.flaggedFor ?? "flagged") };
    }
    return { blocked: false, reason: "" };
}

// POST https://api.sightengine.com/1.0/text/check.json in rules mode, asking
// for the profanity category only; answers
// {status, profanity: {matches: [{type, intensity, match, ...}]}}.
async function checkWithSightengine(text) {
    const body = new URLSearchParams({
        text,
        mode: "rules",
        categories: "profanity",
        lang: languages,
        api_user: process.env.SIGHTENGINE_API_USER,
        api_secret: process.env.SIGHTENGINE_API_SECRET,
    });
    let response;
    try {
        response = await fetch("https://api.sightengine.com/1.0/text/check.json", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
            body,
            signal: AbortSignal.timeout(timeoutMs),
        });
    } catch (error) {
        throw new ModerationUnavailable(`could not be reached (${error.message})`);
    }
    const answer = await response.json().catch(() => null);
    if (!response.ok || answer?.status !== "success") {
        // The key, the plan or the service itself: never the text's fault.
        const detail = answer?.error?.message ?? JSON.stringify(answer).slice(0, 150);
        throw new ModerationUnavailable(`did not check the text (${response.status}: ${detail})`);
    }
    const matches = answer.profanity?.matches;
    if (!Array.isArray(matches)) throw new ModerationUnavailable("unexpected answer (no profanity.matches)");

    const hit = matches.find((match) => (intensityRank[match?.intensity] ?? intensityRank.high) >= minIntensity);
    return hit ? { blocked: true, reason: `${hit.type} (${hit.intensity})` } : { blocked: false, reason: "" };
}
