import "dotenv/config";
import pool from "../config/database.js";
import { normalizePhone, sendSms, smsDemoMode } from "./sms.js";
import { emailEnabled, emailProviderNames, sendEmail } from "./email.js";
import { mailDriver, mailProvider } from "./schoolMail.js";
import { codeEmail } from "./emailTemplates.js";

// The ways a person can get a login code ("Use another method"):
//   authenticator  the app (and its backup codes)
//   sms            a text to the saved mobile number
//   email          an email to the school email
//   gmail          an email to the personal Gmail kept on the account
//                  (users.recovery_email, migration 057)
// OTP_METHODS in .env lists the ones allowed (default all four). A method is
// offered only when it can really deliver a code:
//   sms    an SMS service set up (keys in .env) and OTP_CHANNEL not off, or
//          OTP_CHANNEL=demo (the code is shown on screen, nothing is texted)
//   email  MAIL_DRIVER is a real mail service (gmail, brevo or smtp), not
//          internal: a locked-out person cannot open School Mail
//   gmail  a mail service is set up at all (GMAIL_USER, Brevo or SMTP). This
//          one does not care about MAIL_DRIVER: the mail goes to the person's
//          own Gmail, never to the school domain, which receives no mail.
const allMethods = ["authenticator", "sms", "email", "gmail"];
const listed = String(process.env.OTP_METHODS ?? allMethods.join(","))
    .split(",")
    .map((method) => method.trim().toLowerCase())
    .filter((method) => allMethods.includes(method));
export const enabledOtpMethods = new Set(listed.length ? listed : allMethods);

export const smsAvailable = (channel) =>
    enabledOtpMethods.has("sms") && (channel === "demo" || (channel !== "off" && !smsDemoMode));
export const gmailAvailable = () => enabledOtpMethods.has("gmail") && emailEnabled;
export const emailAvailable = () =>
    enabledOtpMethods.has("email") && mailDriver !== "internal" && emailProviderNames.includes(mailProvider(mailDriver));

// "+63 ••• ••• 0372"
export const maskPhone = (phone) => `+63 ••• ••• ${phone.slice(-4)}`;
// "juan.delacruz@srtvhs.edu.ph" -> "j•••••z@srtvhs.edu.ph"
export function maskEmail(email) {
    const [name, domain] = String(email).split("@");
    return `${name[0]}•••••${name.length > 1 ? name.at(-1) : ""}@${domain}`;
}

// What this account can use now: { app, sms, email, gmail, backup } with hints for
// the page (null when not available), the real addresses for sending, and the
// method picked in My Profile (preferred_otp_method; null = the default).
export async function otpMethodsFor(userId, channel) {
    const [[row]] = await pool.query(
        `SELECT u.email, u.recovery_email, p.contact_number, p.totp_secret, p.preferred_otp_method,
                (SELECT COUNT(*) FROM authenticator_backup_codes b WHERE b.user_id = u.user_id AND b.used_at IS NULL) AS backup_left
         FROM users u LEFT JOIN user_profiles p ON p.user_id = u.user_id WHERE u.user_id = ?`,
        [userId]
    );
    const phone = smsAvailable(channel) ? normalizePhone(row?.contact_number) : null;
    const email = emailAvailable() && row?.email ? row.email : null;
    const gmail = gmailAvailable() && row?.recovery_email ? String(row.recovery_email) : null;
    const app = enabledOtpMethods.has("authenticator") && Boolean(row?.totp_secret);
    // No SMS service yet (no Semaphore / PhilSMS key): "Text code (demo)" is
    // listed under "Use another method" to show the option, but it sends
    // nothing and signs no one in (it is not one of the methods a code can
    // be requested by). "" when the account has no mobile number.
    const savedPhone = normalizePhone(row?.contact_number);
    const smsDemo = !phone && smsDemoMode && enabledOtpMethods.has("sms") && channel !== "off"
        ? (savedPhone ? maskPhone(savedPhone) : "")
        : null;
    return {
        // Only masked addresses ever leave the server.
        hints: { app, sms: phone ? maskPhone(phone) : null, sms_demo: smsDemo, email: email ? maskEmail(email) : null, gmail: gmail ? maskEmail(gmail) : null, backup: app ? Number(row.backup_left) : 0 },
        phone,
        email,
        gmail,
        preferred: row?.preferred_otp_method ?? null,
    };
}

export const smsCodeText = (code, minutes) => `TraiSki code: ${code}. Valid for ${minutes} minutes. Do not share this code.`;

// Sends a code by email through the real mail service (never School Mail).
export async function sendCodeByEmail(to, code, minutes) {
    const message = codeEmail({
        heading: "Your login code",
        intro: "Use this code to finish logging in to TraiSki.",
        code,
        minutes,
        warning: "If you did not try to log in, change your password or tell your school's TraiSki administrator.",
    });
    await sendEmail(to, "Your TraiSki login code", message.text, { html: message.html, only: mailProvider(mailDriver) });
}

// The same code to the personal Gmail. Any mail service set up may carry it:
// unlike the school email above, this address is a real mailbox, so it does
// not go through MAIL_DRIVER.
export async function sendCodeToGmail(to, code, minutes) {
    const message = codeEmail({
        heading: "Your login code",
        intro: "Use this code to finish logging in to TraiSki.",
        code,
        minutes,
        warning: "If you did not try to log in, change your password or tell your school's TraiSki administrator.",
    });
    await sendEmail(to, "Your TraiSki login code", message.text, { html: message.html });
}

// "Add your Gmail" at login: the code that proves the address is theirs.
export async function sendGmailConfirmCode(to, code, minutes) {
    const message = codeEmail({
        heading: "Confirm your Gmail",
        intro: "Enter this code in TraiSki to add this Gmail to your account. Login codes can then be sent here.",
        code,
        minutes,
        warning: "If you did not try to add this Gmail to a TraiSki account, you can ignore this email.",
    });
    await sendEmail(to, "Confirm your Gmail for TraiSki", message.text, { html: message.html });
}

export { sendSms };
