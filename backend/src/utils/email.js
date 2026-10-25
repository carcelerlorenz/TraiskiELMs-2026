import "dotenv/config";
import nodemailer from "nodemailer";

// Email goes through Gmail and/or Brevo, whichever is set in .env. With both,
// Brevo is a backup used only when Gmail fails (EMAIL_PRIMARY=brevo swaps
// them). With neither, email is off and nothing is sent.
const allProviders = [
    process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD && {
        name: "Gmail",
        transport: nodemailer.createTransport({
            service: "gmail",
            auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, "") },
        }),
    },
    process.env.BREVO_SMTP_LOGIN && process.env.BREVO_SMTP_KEY && {
        name: "Brevo",
        transport: nodemailer.createTransport({
            host: "smtp-relay.brevo.com",
            port: 587,
            auth: { user: process.env.BREVO_SMTP_LOGIN, pass: process.env.BREVO_SMTP_KEY },
        }),
    },
].filter(Boolean);
const emailProviders = (process.env.EMAIL_PRIMARY ?? "").toLowerCase() === "brevo" ? allProviders.reverse() : allProviders;
export const emailProviderNames = emailProviders.map((provider) => provider.name);
export const emailEnabled = emailProviders.length > 0;
const from = process.env.EMAIL_FROM || process.env.GMAIL_USER;

export class EmailError extends Error {}

// Sends one email: plain text, plus `html` and inline `attachments` (the logo)
// when given. `only` limits it to one provider (for tests).
export async function sendEmail(to, subject, text, { html, attachments, only } = {}) {
    const providers = only ? emailProviders.filter((provider) => provider.name === only) : emailProviders;
    if (!providers.length) throw new EmailError("Email is not set up (see GMAIL_* and BREVO_* in .env).");
    const failures = [];
    for (const provider of providers) {
        try {
            await provider.transport.sendMail({ from, to, subject, text, html, attachments });
            if (failures.length) console.warn(`Email sent through ${provider.name} after: ${failures.join(" | ")}`);
            return provider.name;
        } catch (error) {
            failures.push(`${provider.name}: ${error.message}`);
        }
    }
    throw new EmailError(failures.join(" | "));
}
