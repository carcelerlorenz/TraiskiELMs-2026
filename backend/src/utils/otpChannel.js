import "dotenv/config";

// OTP_CHANNEL in .env: how people prove it is them with a code.
//   authenticator (default)  the authenticator app only (no SMS sender yet)
//   sms                      text messages, and the authenticator app if linked
//   demo                     like sms, with the code shown on screen (never
//                            in production)
//   off                      no code at login; recovery still needs a code
// "Can't access your account?" (recovery.controller.js) follows it.
const channels = ["authenticator", "sms", "demo", "off"];
const requested = String(process.env.OTP_CHANNEL ?? "authenticator").trim().toLowerCase();
export const otpChannel = channels.includes(requested) ? requested : "authenticator";
if (!channels.includes(requested)) console.warn(`OTP_CHANNEL=${requested} is not known; using authenticator.`);
if (otpChannel === "demo") console.warn("OTP_CHANNEL=demo: codes are shown on screen. Never use this in production.");

// Whether codes may go by text message.
export const smsCodesAllowed = otpChannel !== "authenticator";
