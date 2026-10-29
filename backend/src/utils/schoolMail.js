import "dotenv/config";
import pool from "../config/database.js";
import { sendEmail } from "./email.js";
import { schoolMailEmail } from "./emailTemplates.js";

// Every message TraiSki sends to a person goes through sendSchoolMail(), to
// their school email (users.email, username@srtvhs.edu.ph). MAIL_DRIVER in
// .env picks where it goes:
//   internal (default)  the School Mail page in TraiSki (table school_mail);
//                       the school's domain has no mail server
//   gmail | brevo | smtp  a real email through that service (utils/email.js),
//                       for when the school email can receive mail
const drivers = { internal: "internal", gmail: "Gmail", brevo: "Brevo", smtp: "SMTP" };
// The email service (utils/email.js) a real-mail driver uses.
export const mailProvider = (driver) => drivers[driver];
const requested = (process.env.MAIL_DRIVER || "internal").trim().toLowerCase();
export const mailDriver = drivers[requested] ? requested : "internal";
if (!drivers[requested]) console.warn(`MAIL_DRIVER=${requested} is not known; using internal.`);

// Sends { subject, body, category } (plain text, short paragraphs) to the
// user. category (School Mail filters): login, password, authenticator,
// account (default) or welcome.
export async function sendSchoolMail(userId, { subject, body, category = "account" }) {
    const [[user]] = await pool.query("SELECT email FROM users WHERE user_id = ?", [userId]);
    if (!user?.email) return;
    if (mailDriver === "internal") {
        await pool.query(
            "INSERT INTO school_mail (user_id, to_address, category, subject, body) VALUES (?, ?, ?, ?, ?)",
            [userId, user.email, category, subject.slice(0, 200), body]
        );
        return;
    }
    const message = schoolMailEmail(subject, body);
    await sendEmail(user.email, subject, message.text, { html: message.html, attachments: message.attachments, only: drivers[mailDriver] });
}

// For notices after an action that already happened: a mail that cannot be
// sent is logged and never undoes or fails the action.
export function notifyBySchoolMail(userId, mail) {
    return sendSchoolMail(userId, mail).catch((error) => console.error("School Mail:", error.message));
}

// The account notices, in one place so the wording stays the same.
const when = () => new Date().toLocaleString("en-US", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });
const ifNotYou = "If this was not you, contact your school administrator.";
export const schoolMailNotices = {
    welcome: ({ email, username }) => ({
        subject: "Welcome to TraiSki",
        body: `Your school account is ready.\n\nSchool email: ${email}\nUsername: ${username}\n\nMessages from TraiSki arrive in this inbox.`,
    }),
    passwordChanged: () => ({
        subject: "Your password was changed.",
        body: `Your TraiSki password was changed on ${when()}. Other devices were logged out.\n\n${ifNotYou}`,
    }),
    passwordResetByAdmin: () => ({
        subject: "Password reset by administrator.",
        body: `A school administrator reset your TraiSki password on ${when()}. Use the temporary password they gave you; it must be changed at login.`,
    }),
    accountLocked: (minutes) => ({
        subject: `Account locked for ${minutes} minutes.`,
        body: `5 wrong passwords were entered for your account on ${when()}. Logging in is blocked for ${minutes} minutes.\n\n${ifNotYou}`,
    }),
    accountUnlocked: () => ({
        subject: "Account unlocked.",
        body: `A school administrator unlocked your account on ${when()}.`,
    }),
    newLogin: (device, ip) => ({
        subject: `New login: ${device}, ${when()}.`,
        body: `Your account was used to log in on ${when()}.\n\nDevice: ${device}\nIP address: ${ip ?? "Unknown"}\n\n${ifNotYou}`,
    }),
    authenticatorLinked: () => ({
        subject: "Authenticator app linked.",
        body: `An authenticator app was linked to your account on ${when()}.\n\n${ifNotYou}`,
    }),
    authenticatorRemoved: (byAdmin = false) => ({
        subject: "Authenticator app removed.",
        body: `${byAdmin ? "A school administrator removed" : "The authenticator app was removed from"} your account on ${when()}.${byAdmin ? "" : `\n\n${ifNotYou}`}`,
    }),
    authenticatorSetupPending: ({ days_left: days, logins_left: logins }) => ({
        subject: "Authenticator setup pending.",
        body: `You logged in without an authenticator app on ${when()}. Setup is required in ${days} ${days === 1 ? "day" : "days"} or ${logins} ${logins === 1 ? "login" : "logins"}, whichever comes first.`,
    }),
    authenticatorReset: () => ({
        subject: "Authenticator reset by administrator.",
        body: `A school administrator reset the authenticator app on your account on ${when()}. Link an authenticator app at your next login.`,
    }),
    backupCodeUsed: (left) => ({
        subject: `Backup code used. ${left} remaining.`,
        body: `A backup code was used for your account on ${when()}. ${left} ${left === 1 ? "code" : "codes"} remaining.

${ifNotYou}`,
    }),
    verificationMethodChanged: (method) => ({
        subject: "Verification method changed.",
        body: `Your login code method was changed to ${method} on ${when()}.\n\n${ifNotYou}`,
    }),
    mobileChanged: (hint) => ({
        subject: "Mobile number changed.",
        body: `The mobile number on your account was changed to ${hint} on ${when()}. Login codes are texted to it.\n\n${ifNotYou}`,
    }),
    gmailChanged: (hint) => ({
        subject: "Personal Gmail changed.",
        body: `The personal Gmail on your account was changed to ${hint} on ${when()}. Login codes and account recovery codes can be sent to it.\n\n${ifNotYou}`,
    }),
};

// Each notice's category for the School Mail filters (the same grouping as
// migrations/047_school_mail_category.sql gave older messages).
const noticeCategories = {
    welcome: "welcome",
    passwordChanged: "password",
    passwordResetByAdmin: "password",
    accountLocked: "login",
    newLogin: "login",
    accountUnlocked: "account",
    mobileChanged: "account",
    gmailChanged: "account",
    authenticatorLinked: "authenticator",
    authenticatorRemoved: "authenticator",
    authenticatorSetupPending: "authenticator",
    authenticatorReset: "authenticator",
    backupCodeUsed: "authenticator",
    verificationMethodChanged: "authenticator",
};
for (const [name, category] of Object.entries(noticeCategories)) {
    const make = schoolMailNotices[name];
    schoolMailNotices[name] = (...args) => ({ ...make(...args), category });
}
