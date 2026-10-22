// Text messages (sign-in codes). With SEMAPHORE_API_KEY set in .env they go
// through Semaphore, a Philippine SMS gateway; without it TraiSki runs in demo
// mode: nothing is sent, the text is written to the server console, and the
// sign-in page shows the code so the feature can be shown without SMS credits.
export const smsDemoMode = !process.env.SEMAPHORE_API_KEY;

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

export async function sendSms(phone, message) {
    if (smsDemoMode) {
        console.log(`[SMS demo] to ${phone}: ${message}`);
        return;
    }
    const body = new URLSearchParams({ apikey: process.env.SEMAPHORE_API_KEY, number: phone, message });
    if (process.env.SEMAPHORE_SENDER_NAME) body.set("sendername", process.env.SEMAPHORE_SENDER_NAME);
    const response = await fetch("https://api.semaphore.co/api/v4/messages", {
        method: "POST",
        body,
        signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`The SMS service answered ${response.status}.`);
}
