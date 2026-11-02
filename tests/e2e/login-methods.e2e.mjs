// Browser test: login methods. Run from tests/e2e (see README).
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { agreeToPrivacy } from "./helpers.mjs";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const bcrypt = require("bcrypt");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };
const startedAt = new Date(Date.now() - 2000);
const pw = "Methods!Pass2026x";
const H = { "Content-Type": "application/json", "X-Requested-With": "TraiSki" };
const post = (path, body, cookie) => fetch("http://localhost:4000/api" + path, { method: "POST", headers: { ...H, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body ?? {}) }).then(async (r) => ({ status: r.status, cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop(), json: await r.json() }));
const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Methods', 'zz.audit.methods@srtvhs.edu.ph', 'zz.audit.methods', ?, 'student', 'active')", [await bcrypt.hash(pw, 10)]);
const uid = r.insertId;
await db.query("INSERT INTO user_profiles (user_id, contact_number, must_change_password) VALUES (?, '09170000372', 0)", [uid]);
const [[saved]] = await db.query("SELECT setting_value FROM app_settings WHERE setting_key = 'otp_channel'").catch(() => [[null]]);
const b = await chromium.launch(); const errors = [];
await agreeToPrivacy(db);
try {
  // 1. default channel (authenticator), no app, MAIL_DRIVER=internal: link page, only Set up later
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  let l = await post("/auth/login", { identifier: "zz.audit.methods", password: pw });
  const alts = l.json.data?.user?.authenticatorAlternatives;
  check("authenticator channel: link session, no text/email offered (no gateway, internal mail)", l.json.data?.user?.mustLinkAuthenticator === true && alts && !alts.sms && !alts.email, JSON.stringify(alts));
  const refused = await post("/auth/authenticator/alt/send", { method: "sms" }, l.cookie);
  check("server refuses a text code there: 'Not available.'", refused.status === 400 && refused.json.message === "Not available.");

  // 2. demo channel: text code first, masked number, methods
  await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'demo') ON DUPLICATE KEY UPDATE setting_value = 'demo'");
  l = await post("/auth/login", { identifier: "zz.audit.methods", password: pw });
  const d = l.json.data;
  check("demo: code step by text, 'Code sent.'", d?.method === "sms" && l.json.message === "Code sent." && /^\d{6}$/.test(d.demo_code ?? ""), JSON.stringify({ m: d?.method, msg: l.json.message }));
  check("masked number '+63 ••• ••• 0372'", d?.sent_to === "+63 ••• ••• 0372" && d.methods.sms === "+63 ••• ••• 0372");
  check("email not offered (MAIL_DRIVER=internal), app not linked", d?.methods.email === null && d.methods.app === false);
  check("resend after 60 s, expires in 5 min", d?.resend_after === 60 && d.expires_minutes === 5);
  const early = await post("/auth/login/resend", { challenge: d.challenge, method: "sms" });
  check("resend before 60 s refused", early.status === 429 && /Try again in \d+ seconds\./.test(early.json.message), early.json.message);
  const emailTry = await post("/auth/login/send", { challenge: d.challenge, method: "email" });
  check("server refuses an email code: 'Not available.'", emailTry.status === 400);
  const [[row]] = await db.query("SELECT code_hash FROM sign_in_challenges WHERE challenge_id = ?", [d.challenge]);
  check("code stored hashed, not plain", row.code_hash.length === 64 && !row.code_hash.includes(d.demo_code));
  const wrong = d.demo_code === "000000" ? "111111" : "000000";
  const w1 = await post("/auth/login/verify", { challenge: d.challenge, code: wrong });
  check("wrong code: 'Incorrect code. 4 attempts remaining.'", w1.status === 401 && w1.json.message === "Incorrect code. 4 attempts remaining.", w1.json.message);
  await db.query("UPDATE sign_in_challenges SET code_expires_at = NOW() - INTERVAL 1 SECOND WHERE challenge_id = ?", [d.challenge]);
  const ex = await post("/auth/login/verify", { challenge: d.challenge, code: d.demo_code });
  check("expired: 'Code expired.'", ex.status === 400 && ex.json.message === "Code expired.", ex.json.message);
  await db.query("UPDATE sign_in_challenges SET code_expires_at = NOW() + INTERVAL 5 MINUTE WHERE challenge_id = ?", [d.challenge]);
  for (let i = 0; i < 4; i++) var last = await post("/auth/login/verify", { challenge: d.challenge, code: wrong });
  check("5th wrong: 'Too many attempts. Try again in 15 minutes.'", last.status === 429 && last.json.message === "Too many attempts. Try again in 15 minutes.", last.json.message);
  const after = await post("/auth/login/verify", { challenge: d.challenge, code: d.demo_code });
  check("even the right code is refused after that", after.status === 429);
  const blocked = await post("/auth/login", { identifier: "zz.audit.methods", password: pw });
  check("a new login within 15 minutes gets no new code", blocked.status === 429 && blocked.json.message === "Too many attempts. Try again in 15 minutes.", blocked.json.message);
  await db.query("UPDATE sign_in_challenges SET created_at = NOW() - INTERVAL 16 MINUTE WHERE user_id = ?", [uid]);
  l = await post("/auth/login", { identifier: "zz.audit.methods", password: pw });
  const ok = await post("/auth/login/verify", { challenge: l.json.data.challenge, code: l.json.data.demo_code });
  check("right code logs in", ok.status === 200 && ok.json.data?.user?.username === "zz.audit.methods");
  const again = await post("/auth/login/verify", { challenge: l.json.data.challenge, code: l.json.data.demo_code });
  check("single use: the same code again fails", again.status !== 200);

  // 3. page: one method only -> no "Use another method"; mobile width
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.methods"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(2500);
  const text = await p.locator("body").innerText();
  check("page: 'Code sent to +63 ••• ••• 0372'", /Code sent to \+63 ••• ••• 0372/.test(text));
  check("page: 'Resend code in Ns' countdown", /Resend code in \d+s/.test(text));
  check("page: only one method -> no 'Use another method'", await p.getByRole("button", { name: "Use another method" }).count() === 0);
  check("page: no horizontal scroll at 390 px", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.screenshot({ path: "methods-sms-mobile.png" });

  // 4. with an app linked: app, text and backup in the list
  await db.query("UPDATE user_profiles SET totp_secret = 'JBSWY3DPEHPK3PXP', totp_enabled_at = NOW() WHERE user_id = ?", [uid]);
  await db.query("INSERT INTO authenticator_backup_codes (user_id, code_hash) VALUES (?, 'x'), (?, 'y')", [uid, uid]).catch((e) => console.log("backup insert:", e.message));
  await p.getByRole("button", { name: /Back to log in/ }).click(); await p.waitForTimeout(800);
  await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(2500);
  await p.getByRole("button", { name: "Use another method" }).click();
  const list = await p.locator("body").innerText();
  check("list: Authenticator app and Backup code (text is the current one)", /Authenticator app/.test(list) && /Backup code/.test(list) && !/Email code/.test(list), "");
  await p.screenshot({ path: "methods-list-mobile.png" });
  await p.getByRole("button", { name: /Authenticator app/ }).click();
  check("switch to app: app prompt, no Resend", /Open your authenticator app/.test(await p.locator("body").innerText()) && await p.getByRole("button", { name: /Resend code/ }).count() === 0);
  await p.getByRole("button", { name: "Use another method" }).click();
  await p.getByRole("button", { name: /Text code to/ }).click(); await p.waitForTimeout(1500);
  check("switch back to text sends a new code: 'Code sent.'", /Code sent\./.test(await p.locator("body").innerText()));
  // dark mode stays readable
  await p.emulateMedia({ colorScheme: "dark" }); await p.waitForTimeout(300);
  const color = await p.locator("text=Enter your login code").evaluate((el) => getComputedStyle(el).color);
  check("dark mode: heading stays dark on white", color === "rgb(41, 37, 36)", color);
  await p.screenshot({ path: "methods-dark.png" });
  await ctx.close();
} finally {
  if (saved) await db.query("UPDATE app_settings SET setting_value = ? WHERE setting_key = 'otp_channel'", [saved.setting_value]);
  else await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const t of ["school_mail", "sign_in_challenges", "trusted_devices", "notifications", "authenticator_backup_codes", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id = ?`, [uid]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id = ?", [uid]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id = ? OR target LIKE '%zz.audit.methods%')", [startedAt, uid]);
  console.log(`${pass}/${total} passed; removed the test account and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
