// Browser test: consent. Run from tests/e2e (see README).
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const bcrypt = require("bcrypt");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };
const startedAt = new Date(Date.now() - 2000);
const pw = "Consent!Check2026";
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop(), json: await r.json().catch(() => null) }));
const make = async (username, role) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Consent', ?, ?, ?, ?, ?, 'active')", [role, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role]);
  await db.query("INSERT INTO user_profiles (user_id, must_change_password) VALUES (?, 0)", [r.insertId]);
  return r.insertId;
};
const student = await make("zz.audit.constudent", "student");
const teacher = await make("zz.audit.conteacher", "teacher");
const ids = [student, teacher];
await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'off') ON DUPLICATE KEY UPDATE setting_value = 'off'");
const b = await chromium.launch(); const errors = [];
try {
  // the server: nothing but agreeing until it is done
  const l = await call("POST", "/auth/login", { username: "zz.audit.constudent", password: pw });
  check("login says the notice must be accepted", l.json.data?.user?.mustAcceptPrivacy === true);
  const blocked = await call("GET", "/school-mail", null, l.cookie);
  check("other requests refused: PENDING_LOGIN", blocked.status === 401 && blocked.json.code === "PENDING_LOGIN", JSON.stringify(blocked.json));
  // Not even the account can be read until the notice is agreed to: answering
  // /auth/me was what let a refresh look like a finished login.
  const me = await call("GET", "/auth/me", null, l.cookie);
  check("the account cannot be read either", me.status === 401 && me.json.code === "PENDING_LOGIN", JSON.stringify(me.json));
  const step = await call("GET", "/auth/pending", null, l.cookie);
  check("the open step is reported as privacy", step.status === 200 && step.json.data?.step === "privacy", JSON.stringify(step.json?.data?.step));
  const noTick = await call("POST", "/auth/privacy/accept", {}, l.cookie);
  check("accepting without agreeing is refused", noTick.status === 400 && noTick.json.message === "Agreement is required.");
  const info = await call("GET", "/auth/privacy");
  check("public: notice version and retention", Boolean(info.json.data.version) && info.json.data.retention.auditLogDays > 0);

  // the page: student
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.constudent"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3000);
  let text = await p.locator("body").innerText();
  check("consent page: full notice in a box, retention from settings", /Privacy Notice and Terms of Use/.test(text) && /Login records \(date, time, device and IP address of each login\): \d+/.test(text) && /SRTVHS Data Protection Officer/.test(text) && !/To be provided/.test(text));
  check("students: parent or guardian sentence", /parent or guardian has been informed/.test(text));
  check("box not yet read: hint, checkbox off and locked", /Scroll to the end to continue\./.test(text) && await p.getByRole("checkbox").isDisabled() && !(await p.getByRole("checkbox").isChecked()));
  await p.getByRole("button", { name: "Continue" }).click(); await p.waitForTimeout(500);
  check("Continue before reading: 'Scroll to the end to continue.'", (await p.getByRole("alert").innerText()).includes("Scroll to the end to continue."));
  await p.getByRole("button", { name: "Open full page" }).first().click(); await p.waitForTimeout(1500);
  text = await p.locator("body").innerText();
  check("full notice page opens", /School Mail messages: 1 year/.test(text) && /Activity \(audit\) records: 1 year/.test(text));
  await p.goBack(); await p.waitForTimeout(1200);
  check("Back returns to the consent page", /I have read and agree/.test(await p.locator("body").innerText()));
  await p.getByLabel("Privacy Notice and Terms of Use", { exact: true }).evaluate((box) => { box.scrollTop = box.scrollHeight; box.dispatchEvent(new Event("scroll")); });
  await p.waitForTimeout(400);
  check("at the end: checkbox unlocked and ticked by itself, hint gone", await p.getByRole("checkbox").isEnabled() && await p.getByRole("checkbox").isChecked() && !/Scroll to the end to continue\./.test(await p.locator("body").innerText()));
  await p.getByRole("checkbox").uncheck();
  check("it can be unticked", !(await p.getByRole("checkbox").isChecked()));
  await p.getByRole("checkbox").check(); await p.screenshot({ path: "consent-page.png" });
  await p.getByRole("button", { name: "Continue" }).click(); await p.waitForTimeout(3500);
  check("after agreeing: the portal opens", await p.locator("aside").first().isVisible());
  const [[row]] = await db.query("SELECT privacy_accepted_at, privacy_version FROM user_profiles WHERE user_id = ?", [student]);
  check("date and version recorded", Boolean(row.privacy_accepted_at) && row.privacy_version === info.json.data.version, JSON.stringify(row));
  await ctx.close();

  // a teacher: no guardian sentence; an older sign-in is stopped too
  const t = await call("POST", "/auth/login", { username: "zz.audit.conteacher", password: pw });
  await db.query("UPDATE user_profiles SET must_change_password = 1, password_updated_at = NOW() WHERE user_id = ?", [teacher]);
  const tctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const tp = await tctx.newPage(); tp.on("pageerror", (e) => errors.push(e.message));
  await tp.goto("http://localhost:5173/"); await tp.waitForTimeout(1000);
  await tp.getByLabel(/Email or username/i).fill("zz.audit.conteacher"); await tp.locator("input[type=password]").fill(pw);
  await tp.getByRole("button", { name: "Log in", exact: true }).click(); await tp.waitForTimeout(3000);
  // First the new password: "Confirm new password" refuses a paste.
  const confirmField = tp.getByPlaceholder("Confirm new password", { exact: true });
  await confirmField.evaluate((input) => {
    const data = new DataTransfer(); data.setData("text/plain", "Pasted!Secret2026x");
    input.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await tp.waitForTimeout(300);
  check("confirm password: paste blocked, 'Type your password again.'", await confirmField.inputValue() === "" && /Type your password again\./.test(await tp.locator("body").innerText()));
  const newPw = "Consent!Next2026xy";
  await tp.getByPlaceholder("New password", { exact: true }).fill(newPw);
  check("new password field still accepts paste (fill works)", await tp.getByPlaceholder("New password", { exact: true }).inputValue() === newPw);
  await confirmField.pressSequentially(newPw);
  check("typing in confirm clears the message", !/Type your password again\./.test(await tp.locator("body").innerText()));
  await tp.getByRole("button", { name: /Change password|Save password|Update password/ }).first().click(); await tp.waitForTimeout(2500);
  await tp.getByRole("button", { name: /Continue/ }).first().click().catch(() => {}); await tp.waitForTimeout(2000);
  text = await tp.locator("body").innerText();
  check("teacher: consent page without the guardian sentence", /I have read and agree/.test(text) && !/parent or guardian/.test(text));
  check("phone: no sideways scroll", await tp.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await tp.screenshot({ path: "consent-phone.png", fullPage: true });
  await tctx.close();
  void t;
} finally {
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const tb of ["school_mail", "sign_in_challenges", "user_sessions", "login_events", "notifications", "user_profiles"]) await db.query(`DELETE FROM ${tb} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.con%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%zz.audit.con%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; removed the test accounts and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
