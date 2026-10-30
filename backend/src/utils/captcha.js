import "dotenv/config";
import { requestIp } from "./device.js";

// "Verify you are human" (Cloudflare Turnstile) before a password is checked
// (log in, the Super Admin's login) and before "Can't access your account?"
// starts. It stops scripts that guess passwords or flood the recovery codes;
// a person usually just sees a tick. Free, and no ad tracking (unlike
// reCAPTCHA), which suits a school with under-age users.
//
// Off until both keys are set (Cloudflare dashboard > Turnstile > Add site):
//   TURNSTILE_SITE_KEY    public, sent to the login page (GET /auth/captcha)
//   TURNSTILE_SECRET_KEY  private, used here to check each answer
// Each answer works once, so the page asks for a fresh one after every try.
export const captchaSiteKey = process.env.TURNSTILE_SITE_KEY?.trim() || null;
const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim() || null;
export const captchaEnabled = Boolean(captchaSiteKey && secretKey);

// true when the answer is good. Cloudflare saying no is a no; Cloudflare not
// answering at all lets the login through (and is logged), so an outage there
// never locks the whole school out. The password checks and their limits
// still apply either way.
export async function captchaPassed(token, ip) {
    if (!captchaEnabled) return true;
    if (!token || typeof token !== "string" || token.length > 2048) return false;
    let answer;
    try {
        const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
            method: "POST",
            body: new URLSearchParams({ secret: secretKey, response: token, ...(ip ? { remoteip: ip } : {}) }),
            signal: AbortSignal.timeout(8_000),
        });
        answer = await response.json();
    } catch (error) {
        console.error("Human check unreachable, letting the request through:", error.message);
        return true;
    }
    return answer?.success === true;
}

// Route guard: the answer comes in the body as captcha_token.
export async function requireCaptcha(req, res, next) {
    if (await captchaPassed(req.body?.captcha_token, requestIp(req))) return next();
    res.status(400).json({ success: false, code: "CAPTCHA_FAILED", field: "captcha", message: "Please confirm you are human, then try again." });
}

// GET /auth/captcha: the site key for the page, or null when the check is off.
export function getCaptchaConfig(req, res) {
    res.json({ success: true, data: { site_key: captchaEnabled ? captchaSiteKey : null } });
}
