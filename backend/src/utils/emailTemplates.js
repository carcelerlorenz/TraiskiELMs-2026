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

// A School Mail message as a real email (MAIL_DRIVER=gmail or brevo, see
// utils/schoolMail.js): subject, plain text, the designed version and its logo.
const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export function schoolMailEmail(subject, body) {
    const html = layout({
        heading: escapeHtml(subject),
        body: `<div style="margin-top:10px;">${String(body).split(/\n{2,}/).map((part) => paragraph(escapeHtml(part).replace(/\n/g, "<br>"))).join("")}</div>`,
    });
    return { text: `${body}\n\nSan Rafael Technological and Vocational High School`, html, attachments: attachments() };
}
