// Text messages (sign-in codes). With SEMAPHORE_API_KEY set in .env they go
// through Semaphore, a Philippine SMS gateway; without it TraiSki runs in demo
// mode: nothing is sent, the text is written to the server console, and the
// sign-in page shows the code so the feature can be shown without SMS credits.
export const smsDemoMode = !process.env.SEMAPHORE_API_KEY;

// In demo mode the code is shown on the page, but only to a browser on this
// same computer (localhost) and never when NODE_ENV=production; anyone else
// gets no code, so a server put online without SMS cannot be used to reset
// someone's password. SMS_DEMO_CODES=always shows it to every browser (e.g. a
// class demo over the school network); SMS_DEMO_CODES=off never shows it.
const demoCodeSetting = (process.env.SMS_DEMO_CODES ?? "local").toLowerCase();
const loopback = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
export function demoCodeAllowed(req) {
    if (!smsDemoMode || process.env.NODE_ENV === "production" || demoCodeSetting === "off") return false;
    return demoCodeSetting === "always" || loopback.has(req?.ip ?? req?.socket?.remoteAddress);
}

// Philippine mobile number in any common form (0917 123 4567, +639171234567,
// 639171234567) as 09171234567, or null if it is not one.
export function normalizePhone(value) {
    const digits = String(value ?? "").replace(/[\s()-]/g, "");
    const local = digits.replace(/^\+?63/, "0");
    return /^09\d{9}$/.test(local) ? local : null;
}

// "09•• ••• ••52": only the last two digits, enough for the person to know
// which of their numbers it is without showing it to someone looking on.
export const phoneHint = (phone) => `${phone.slice(0, 2)}•• ••• ••${phone.slice(-2)}`;

// Thrown when the SMS service did not take the text (no credits, a bad
// number, the service down); callers show a plain message instead of failing.
export class SmsError extends Error {}

// Sends one text through Semaphore's normal route: 1 credit per 160
// characters (about P0.56). `message` may hold {otp} where `code` goes; keep
// it under 160 characters or the text is billed as two. (The OTP route costs
// 2 credits and needs an approved sender name.)
export async function sendSms(phone, message, code) {
    const text = code ? message.replace("{otp}", code) : message;
    if (smsDemoMode) {
        console.log(`[SMS demo] to ${phone}: ${text}`);
        return;
    }
    const body = new URLSearchParams({ apikey: process.env.SEMAPHORE_API_KEY, number: phone, message: text });
    if (process.env.SEMAPHORE_SENDER_NAME) body.set("sendername", process.env.SEMAPHORE_SENDER_NAME);
    let response;
    try {
        response = await fetch("https://api.semaphore.co/api/v4/messages", { method: "POST", body, signal: AbortSignal.timeout(15_000) });
    } catch (error) {
        throw new SmsError(`Could not reach the SMS service (${error.message}).`);
    }
    // Semaphore answers a sent text with a list; anything else is a refusal,
    // sometimes with status 200 (e.g. {"number": ["The number format is invalid."]}).
    const answer = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(answer)) {
        throw new SmsError(`The SMS service did not send the text (${response.status}: ${JSON.stringify(answer).slice(0, 200)}).`);
    }
}
