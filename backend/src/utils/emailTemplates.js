import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// The school logo, sent inside the email (shown without "Display images").
const logoPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../assets/email-logo.png");
const logo = fs.existsSync(logoPath) ? fs.readFileSync(logoPath) : null;

const red = "#861f2d";
const gold = "#d9aa36";

// Email apps ignore page styles, so every style is inline and the layout is a table.
function layout({ heading, body }) {
    const logoCell = logo
        ? `<td width="56" style="padding-right:14px;"><img src="cid:srtvhs-logo" width="56" height="56" alt="SRTVHS" style="display:block;border:0;"></td>`
        : "";
    return `<!doctype html>
<html><body style="margin:0;padding:0;background:#f5f0e9;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f0e9;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e7e5e4;">
<tr><td style="background:${red};padding:18px 22px;border-bottom:4px solid ${gold};">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>${logoCell}
<td><div style="color:#ffffff;font-size:20px;font-weight:bold;">TraiSki</div>
<div style="color:#fde68a;font-size:12px;">San Rafael Technological and Vocational High School</div></td>
</tr></table>
</td></tr>
<tr><td style="padding:26px 22px 8px;color:#292524;">
<div style="font-size:20px;font-weight:bold;color:${red};">${heading}</div>
${body}
</td></tr>
<tr><td style="padding:16px 22px 22px;color:#a8a29e;font-size:11px;line-height:16px;border-top:1px solid #f5f5f4;">
This is an automatic message from TraiSki, the learning management system of SRTVHS. Please do not reply to this email.
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

const attachments = () => (logo ? [{ filename: "srtvhs-logo.png", content: logo, cid: "srtvhs-logo" }] : []);
const paragraph = (text, color = "#57534e") => `<p style="margin:0 0 12px;font-size:14px;line-height:21px;color:${color};">${text}</p>`;

// An email with a 6-digit code: subject, plain text (for apps that do not
// show HTML), the designed version and its logo. No links that log anyone in.
function codeEmail({ subject, heading, intro, code, minutes, notMe }) {
    const text = `${intro}

${code}

The code expires in ${minutes} minutes. Do not share it with anyone.
${notMe}

San Rafael Technological and Vocational High School`;
    const html = layout({
        heading,
        body: `<p style="margin:10px 0 18px;font-size:14px;line-height:21px;color:#57534e;">${intro}</p>
<div style="text-align:center;margin:0 0 18px;">
<span style="display:inline-block;padding:14px 22px;border:2px solid ${gold};border-radius:12px;background:#fffbeb;font-size:32px;font-weight:bold;letter-spacing:8px;color:${red};font-family:'Courier New',monospace;">${code}</span>
</div>
${paragraph(`The code expires in <b>${minutes} minutes</b>. Do not share it with anyone.`)}
${paragraph(notMe, "#78716c")}`,
    });
    return { subject, text, html, attachments: attachments() };
}

export const loginCodeEmail = (code, minutes) => codeEmail({
    subject: "Your TraiSki login code",
    heading: "Login code",
    intro: "Use this code to finish logging in to TraiSki.",
    code,
    minutes,
    notMe: "If you did not try to log in, change your password.",
});

export const recoveryCodeEmail = (code, minutes) => codeEmail({
    subject: "Your TraiSki password reset code",
    heading: "Password reset code",
    intro: "Use this code to reset your TraiSki password.",
    code,
    minutes,
    notMe: "If you did not request this, ignore this email.",
});

export const personalEmailCodeEmail = (code, minutes) => codeEmail({
    subject: "Verify your email for TraiSki",
    heading: "Verification code",
    intro: "Use this code to add this email to your TraiSki account.",
    code,
    minutes,
    notMe: "If you did not request this, ignore this email.",
});

// Sent after a password reset through "Can't access your account?".
export function passwordChangedEmail() {
    const text = `Your password was changed.

Other devices were logged out. If you did not do this, contact your school administrator.

San Rafael Technological and Vocational High School`;
    const html = layout({
        heading: "Your password was changed.",
        body: `<p style="margin:10px 0 12px;font-size:14px;line-height:21px;color:#57534e;">Other devices were logged out.</p>
${paragraph("If you did not do this, contact your school administrator.", "#78716c")}`,
    });
    return { subject: "Your TraiSki password was changed", text, html, attachments: attachments() };
}
