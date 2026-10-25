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

// The login code email: subject, plain text (for apps that do not show HTML),
// the designed version and its logo.
export function loginCodeEmail(code, minutes) {
    const text = `${code} is your TraiSki login code. It expires in ${minutes} minutes. Do not share it with anyone.\n\nIf you did not try to log in, change your password.`;
    const html = layout({
        heading: "Your login code",
        body: `<p style="margin:10px 0 18px;font-size:14px;line-height:21px;color:#57534e;">Use this code to finish logging in to TraiSki.</p>
<div style="text-align:center;margin:0 0 18px;">
<span style="display:inline-block;padding:14px 22px;border:2px solid ${gold};border-radius:12px;background:#fffbeb;font-size:32px;font-weight:bold;letter-spacing:8px;color:${red};font-family:'Courier New',monospace;">${code}</span>
</div>
<p style="margin:0 0 10px;font-size:14px;line-height:21px;color:#57534e;">It expires in <b>${minutes} minutes</b>. Do not share it with anyone, not even someone from the school.</p>
<p style="margin:0 0 18px;font-size:13px;line-height:20px;color:#78716c;">If you did not try to log in, change your password or tell your school's TraiSki administrator.</p>`,
    });
    return {
        subject: "Your TraiSki login code",
        text,
        html,
        attachments: logo ? [{ filename: "srtvhs-logo.png", content: logo, cid: "srtvhs-logo" }] : [],
    };
}
