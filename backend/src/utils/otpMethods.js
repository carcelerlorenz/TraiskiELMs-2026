import "dotenv/config";
import pool from "../config/database.js";
import { normalizePhone, sendSms, smsDemoMode } from "./sms.js";
import { emailProviderNames, sendEmail } from "./email.js";
import { mailDriver, mailProvider } from "./schoolMail.js";
import { schoolMailEmail } from "./emailTemplates.js";

// The ways a person can get a login code ("Use another method"):
//   authenticator  the app (and its backup codes)
//   sms            a text to the saved mobile number
//   email          an email to the school email
// OTP_METHODS in .env lists the ones allowed (default all three). A method is
// offered only when it can really deliver a code:
//   sms    an SMS service set up (keys in .env) and OTP_CHANNEL not off, or
//          OTP_CHANNEL=demo (the code is shown on screen, nothing is texted)
//   email  MAIL_DRIVER is a real mail service (gmail, brevo or smtp), not
//          internal: a locked-out person cannot open School Mail
const allMethods = ["authenticator", "sms", "email"];
const listed = String(process.env.OTP_METHODS ?? allMethods.join(","))
    .split(",")
    .map((method) => method.trim().toLowerCase())
    .filter((method) => allMethods.includes(method));
export const enabledOtpMethods = new Set(listed.length ? listed : allMethods);

export const smsAvailable = (channel) =>
    enabledOtpMethods.has("sms") && (channel === "demo" || (channel !== "off" && !smsDemoMode));
export const emailAvailable = () =>
    enabledOtpMethods.has("email") && mailDriver !== "internal" && emailProviderNames.includes(mailProvider(mailDriver));

// "+63 ••• ••• 0372"
export const maskPhone = (phone) => `+63 ••• ••• ${phone.slice(-4)}`;
// "juan.delacruz@srtvhs.edu.ph" -> "j•••••z@srtvhs.edu.ph"
export function maskEmail(email) {
    const [name, domain] = String(email).split("@");
    return `${name[0]}•••••${name.length > 1 ? name.at(-1) : ""}@${domain}`;
}

// What this account can use now: { app, sms, email, backup } with hints for
// the page (null when not available), the real addresses for sending, and the
// method picked in My Profile (preferred_otp_method; null = the default).
export async function otpMethodsFor(userId, channel) {
    const [[row]] = await pool.query(
        `SELECT u.email, p.contact_number, p.totp_secret, p.preferred_otp_method,
                (SELECT COUNT(*) FROM authenticator_backup_codes b WHERE b.user_id = u.user_id AND b.used_at IS NULL) AS backup_left
         FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id WHERE u.user_id = ?`,
        [userId]
    );
    const phone = smsAvailable(channel) ? normalizePhone(row?.contact_number) : null;
    const email = emailAvailable() && row?.email ? row.email : null;
    const app = enabledOtpMethods.has("authenticator") && Boolean(row?.totp_secret);
    return {
        hints: { app, sms: phone ? maskPhone(phone) : null, email: email ? maskEmail(email) : null, backup: app ? Number(row.backup_left) : 0 },
        phone,
        email,
        preferred: row?.preferred_otp_method ?? null,
    };
}

export const smsCodeText = (code, minutes) => `TraiSki code: ${code}. Valid for ${minutes} minutes. Do not share this code.`;

// Sends a code by email through the real mail service (never School Mail).
export async function sendCodeByEmail(to, code, minutes) {
    const message = schoolMailEmail("TraiSki verification code", `Your code: ${code}\n\nValid for ${minutes} minutes. Do not share this code.\n\nIf you did not request this, ignore this email.`);
    await sendEmail(to, "TraiSki verification code", message.text, { html: message.html, attachments: message.attachments, only: mailProvider(mailDriver) });
}

export { sendSms };
