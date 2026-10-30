import "dotenv/config";
import nodemailer from "nodemailer";

// Real email through Gmail, Brevo or any SMTP server (SMTP_HOST, SMTP_PORT,
// SMTP_USER, SMTP_PASS), whichever is set in .env. Not used by default: it is
// the MAIL_DRIVER=gmail / brevo / smtp option of
// sendSchoolMail() (utils/schoolMail.js), for when school emails can receive
// mail. EMAIL_PRIMARY=brevo puts Brevo first when both are set.
// BREVO_API_KEY sends through Brevo's HTTPS API instead, and goes first: hosts
// that block SMTP ports (Render's free plan) still allow HTTPS.

// An unreachable SMTP server gives up in seconds, not nodemailer's two
// minutes, so the next provider is tried before the browser stops waiting.
const smtpTimeouts = { connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000 };
const smtp = (name, options) => {
    const transport = nodemailer.createTransport({ ...options, ...smtpTimeouts });
    return { name, send: (message) => transport.sendMail(message) };
};

// "TraiSki <a@b.com>" -> { name: "TraiSki", email: "a@b.com" }
function parseAddress(address) {
    const match = String(address ?? "").match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
    return match ? { name: match[1] || undefined, email: match[2].trim() } : { email: String(address ?? "").trim() };
}

async function sendThroughBrevoApi({ from, to, subject, text, html, attachments }) {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": process.env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
            sender: parseAddress(from),
            to: [parseAddress(to)],
            subject,
            textContent: text,
            ...(html ? { htmlContent: html } : {}),
            ...(attachments?.length ? {
                attachment: attachments.map((file) => ({ name: file.filename, content: Buffer.from(file.content).toString("base64") })),
            } : {}),
        }),
        signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`Brevo API ${response.status}: ${(await response.text()).slice(0, 200)}`);
}

const smtpProviders = [
    process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD && smtp("Gmail", {
        service: "gmail",
        auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, "") },
    }),
    process.env.BREVO_SMTP_LOGIN && process.env.BREVO_SMTP_KEY && smtp("Brevo", {
        host: "smtp-relay.brevo.com",
        port: 587,
        auth: { user: process.env.BREVO_SMTP_LOGIN, pass: process.env.BREVO_SMTP_KEY },
    }),
    process.env.SMTP_HOST && smtp("SMTP", {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        ...(process.env.SMTP_USER ? { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" } } : {}),
    }),
].filter(Boolean);
if ((process.env.EMAIL_PRIMARY ?? "").toLowerCase() === "brevo") smtpProviders.reverse();
const emailProviders = [
    process.env.BREVO_API_KEY && { name: "Brevo", send: sendThroughBrevoApi },
    ...smtpProviders,
].filter(Boolean);
export const emailProviderNames = emailProviders.map((provider) => provider.name);
export const emailEnabled = emailProviders.length > 0;
const from = process.env.EMAIL_FROM || process.env.GMAIL_USER || process.env.SMTP_USER;

export class EmailError extends Error {}

// Sends one email: plain text, plus `html` and any `attachments`
// when given. `only` limits it to one provider (for tests).
export async function sendEmail(to, subject, text, { html, attachments, only } = {}) {
    const providers = only ? emailProviders.filter((provider) => provider.name === only) : emailProviders;
    if (!providers.length) throw new EmailError("Email not configured.");
    const failures = [];
    for (const provider of providers) {
        try {
            await provider.send({ from, to, subject, text, html, attachments });
            if (failures.length) console.warn(`Email sent through ${provider.name} after: ${failures.join(" | ")}`);
            return provider.name;
        } catch (error) {
            failures.push(`${provider.name}: ${error.message}`);
        }
    }
    throw new EmailError(failures.join(" | "));
}
