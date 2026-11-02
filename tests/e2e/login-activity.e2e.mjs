// Browser test: login activity. Run from tests/e2e (see README).
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { agreeToPrivacy } from "./helpers.mjs";
import crypto from "crypto";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const bcrypt = require("bcrypt");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };
const startedAt = new Date(Date.now() - 2000);
const pw = "Activity!Pass2026x";
const secret = "JBSWY3DPEHPK3PXP";
// the authenticator app's current code (same as utils/totp.js)
const totp = () => {
  const bits = [...secret].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const hash = crypto.createHmac("sha1", key).update(counter).digest(); const o = hash[hash.length - 1] & 0xf;
  return String((hash.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, "0");
};
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", "User-Agent": UA, ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop(), json: await r.json().catch(() => null), r }));
const make = async (username, role, { owner = false, app = false } = {}) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, 'Activity', ?, ?, ?, ?, 'active')", [username.split(".").pop(), `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password, totp_secret, totp_enabled_at) VALUES (?, ?, 0, ?, ?)", [r.insertId, owner ? 1 : 0, app ? secret : null, app ? new Date() : null]);
  return r.insertId;
};
await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.la%'");
await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
const owner = await make("zz.audit.laowner", "admin", { owner: true });
const admin = await make("zz.audit.laadmin", "admin");
const student = await make("zz.audit.lastudent", "student", { app: true });
const ids = [owner, admin, student];
const events = async () => (await db.query("SELECT user_id, typed_username, role, result, reason, method FROM login_events WHERE created_at >= ? ORDER BY event_id", [startedAt]))[0];
const b = await chromium.launch(); const errors = [];
await agreeToPrivacy(db);
try {
  // 1. failed student login
  await call("POST", "/auth/login", { username: "zz.audit.lastudent", password: "Wrong!Pass2026x" });
  // 2. wrong authenticator code, then the right one
  const step = await call("POST", "/auth/login", { username: "zz.audit.lastudent", password: pw });
  const right = totp(); const wrong = right === "000000" ? "111111" : "000000";
  const bad = await call("POST", "/auth/login/verify", { challenge: step.json.data.challenge, code: wrong, method: "app" });
  check("wrong authenticator code refused", bad.status === 401);
  const good = await call("POST", "/auth/login/verify", { challenge: step.json.data.challenge, code: right, method: "app" });
  check("right authenticator code logs in", good.status === 200, JSON.stringify(good.json).slice(0, 100));
  // 3. unknown username
  await call("POST", "/auth/login", { username: "zz.audit.la.nosuchuser", password: pw });
  const ev = await events();
  const mine = ev.filter((e) => ids.includes(e.user_id) || e.typed_username === "zz.audit.la.nosuchuser");
  check("recorded: student failed, wrong password, password", mine.some((e) => e.user_id === student && e.result === "failed" && e.reason === "wrong_password" && e.method === "password" && e.role === "student"));
  check("recorded: student failed, wrong code, authenticator", mine.some((e) => e.user_id === student && e.reason === "wrong_code" && e.method === "authenticator"));
  check("recorded: student success, authenticator", mine.some((e) => e.user_id === student && e.result === "success" && e.method === "authenticator"));
  check("recorded: unknown account with the typed name", mine.some((e) => e.user_id === null && e.typed_username === "zz.audit.la.nosuchuser" && e.reason === "wrong_password"));
  const [leak] = await db.query("SELECT COUNT(*) n FROM activity_logs WHERE created_at >= ? AND (target LIKE '%nosuchuser%' OR action LIKE '%nosuchuser%')", [startedAt]);
  check("the typed unknown name is not in Reports & Logs (activity_logs)", Number(leak[0].n) === 0);

  // 4. only the Super Admin
  const a = await call("POST", "/auth/login", { username: "zz.audit.laadmin", password: pw });
  for (const path of ["/admin/login-activity", "/admin/login-activity/sessions", "/admin/login-activity/export"]) {
    const x = await call("GET", path, null, a.cookie);
    check(`Admin refused: GET ${path}`, x.status === 403, String(x.status));
  }
  const xa = await call("POST", "/admin/login-activity/sessions/whatever/end", null, a.cookie);
  check("Admin refused: Log out a session", xa.status === 403);
  const o = await call("POST", "/auth/owner-login", { username: "zz.audit.laowner", password: pw });
  const list = await call("GET", "/admin/login-activity?q=zz.audit.la", null, o.cookie);
  check("Super Admin: list with names, roles, methods", list.status === 200 && list.json.data.rows.some((r) => r.name === "Unknown account" && r.username === "zz.audit.la.nosuchuser") && list.json.data.rows.some((r) => r.role === "superadmin" && r.result === "success"), `${list.json.data?.total} rows`);
  const failedOnly = await call("GET", "/admin/login-activity?q=lastudent&result=failed", null, o.cookie);
  check("filter: result failed + search", failedOnly.json.data.rows.length === 2 && failedOnly.json.data.rows.every((r) => r.result === "failed"));
  const roleOnly = await call("GET", "/admin/login-activity?q=zz.audit.la&role=admin", null, o.cookie);
  check("filter: role Admin", roleOnly.json.data.rows.length >= 1 && roleOnly.json.data.rows.every((r) => r.role === "admin"));
  const today = new Date().toISOString().slice(0, 10);
  const future = await call("GET", `/admin/login-activity?from=2099-01-01`, null, o.cookie);
  check("filter: date range", future.json.data.total === 0);
  // repeated failures: 3 for the student within 15 minutes
  for (let i = 0; i < 2; i++) await call("POST", "/auth/login", { username: "zz.audit.lastudent", password: "Wrong!Pass2026x" });
  const rep = await call("GET", "/admin/login-activity?q=lastudent&result=failed", null, o.cookie);
  check("3+ failures in 15 minutes are highlighted", rep.json.data.rows.filter((r) => r.repeated).length >= 3);
  const csv = await call("GET", "/admin/login-activity/export?q=zz.audit.la", null, o.cookie).catch(() => null);
  const csvRes = await fetch("http://localhost:4000/api/admin/login-activity/export?q=zz.audit.la", { headers: { Cookie: o.cookie } });
  const bytes = Buffer.from(await csvRes.arrayBuffer());
  const text = bytes.toString("utf8");
  check("export: CSV for the filter", csvRes.headers.get("content-type").startsWith("text/csv") && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf && text.slice(1).startsWith("Date and time,Name,Username") && text.includes("Unknown account") && !text.includes("zz.audit.laowner,Admin"), text.split("\r\n").length + " lines");
  void csv; void today;

  // 5. Log out from Active sessions, in the browser: the student sees the message
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.la%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  // the API part used this 30-second code already (a code works once)
  await db.query("UPDATE user_profiles SET totp_last_step = NULL WHERE user_id = ?", [student]);
  const sctx = await b.newContext({ viewport: { width: 1366, height: 800 } }); const sp = await sctx.newPage(); sp.on("pageerror", (e) => errors.push(e.message));
  await sp.goto("http://localhost:5173/"); await sp.waitForTimeout(1200);
  await sp.getByLabel(/Email or username/i).fill("zz.audit.lastudent"); await sp.locator("input[type=password]").fill(pw);
  await sp.getByRole("button", { name: "Log in", exact: true }).click(); await sp.waitForTimeout(2000);
  await sp.locator("#sign-in-code").fill(totp()); await sp.getByRole("button", { name: /Verify and log in/ }).click(); await sp.waitForTimeout(3500);
  check("student logged in (browser)", await sp.locator("aside").first().isVisible());

  const octx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const op = await octx.newPage(); op.on("pageerror", (e) => errors.push(e.message));
  await op.goto("http://localhost:5173/"); await op.waitForTimeout(1200);
  const spot = op.locator("span[aria-hidden=true].fixed.bottom-0.right-0");
  for (let i = 0; i < 6; i += 1) { await spot.click(); await op.waitForTimeout(150); }
  const dialog = op.getByRole("dialog", { name: "System owner login" });
  await dialog.locator("input").first().fill("zz.audit.laowner"); await dialog.locator("input[type=password]").fill(pw);
  await dialog.getByRole("button", { name: /Log in/ }).click(); await op.waitForTimeout(3500);
  await op.getByRole("button", { name: /Reports/ }).first().click(); await op.waitForTimeout(1500);
  await op.getByRole("tab", { name: "Login Activity" }).click(); await op.waitForTimeout(2000);
  const row = op.locator("div", { hasText: "zz.audit.lastudent" }).filter({ has: op.getByRole("button", { name: "Log out" }) }).last();
  check("Active sessions lists the student", await row.isVisible());
  await op.screenshot({ path: "loginact-owner.png", fullPage: true });
  await row.getByRole("button", { name: "Log out" }).click(); await op.waitForTimeout(500);
  check("asks for confirmation", await op.getByText("Log out this session?").isVisible());
  await op.getByRole("button", { name: "Log out", exact: true }).last().click(); await op.waitForTimeout(1500);
  const afterText = await op.locator("article").first().innerText(); 
  check("'Session ended.' and the session is gone", /Session ended\./.test(afterText) && !afterText.includes("zz.audit.lastudent"));
  // the student's next request
  await sp.reload(); await sp.waitForTimeout(3000);
  const sText = await sp.locator("body").innerText();
  check("student sees 'Session ended by administrator.' on the login page", sText.includes("Session ended by administrator.") && /Log in/.test(sText));
  await sp.screenshot({ path: "loginact-student.png" });
  // dark mode and phone width
  await op.evaluate(() => localStorage.setItem("traiski-theme", "dark")); await op.setViewportSize({ width: 390, height: 844 }); await op.reload(); await op.waitForTimeout(2500);
  await op.getByRole("tab", { name: "Login Activity" }).click().catch(async () => { await op.getByRole("button", { name: /Reports/ }).first().click(); await op.waitForTimeout(800); await op.getByRole("tab", { name: "Login Activity" }).click(); });
  await op.waitForTimeout(1500);
  check("phone: no sideways page scroll", await op.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await op.screenshot({ path: "loginact-dark-phone.png", fullPage: true });
  await octx.close(); await sctx.close();

  // Admin's page has no Login Activity tab
  const actx = await b.newContext({ viewport: { width: 1366, height: 800 } }); const ap = await actx.newPage();
  await ap.goto("http://localhost:5173/"); await ap.waitForTimeout(1200);
  await ap.getByLabel(/Email or username/i).fill("zz.audit.laadmin"); await ap.locator("input[type=password]").fill(pw);
  await ap.getByRole("button", { name: "Log in", exact: true }).click(); await ap.waitForTimeout(3500);
  await ap.getByRole("button", { name: /Reports/ }).first().click(); await ap.waitForTimeout(1500);
  check("Admin: Reports has no Login Activity tab", await ap.getByRole("tab", { name: "Login Activity" }).count() === 0 && /Teaching activity|Total enrollment/i.test(await ap.locator("main").innerText()));
  await actx.close();
} finally {
  for (const t of ["school_mail", "sign_in_challenges", "trusted_devices", "notifications", "authenticator_backup_codes", "user_sessions", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_events WHERE created_at >= ? AND (user_id IS NULL AND typed_username LIKE 'zz.audit.la%')", [startedAt]);
  await db.query("DELETE FROM login_events WHERE user_id IS NULL AND role IS NOT NULL AND created_at >= ?", [startedAt]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.la%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%zz.audit.la%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; removed the test accounts and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
