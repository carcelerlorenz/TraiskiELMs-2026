// Browser test: preferred method. Run from tests/e2e (see README).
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
const pw = "Pref!Pass2026xy";
const post = (path, body, cookie) => fetch("http://localhost:4000/api" + path, { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body ?? {}) }).then(async (r) => ({ status: r.status, cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop(), json: await r.json() }));
const get = (path, cookie) => fetch("http://localhost:4000/api" + path, { headers: { Cookie: cookie } }).then(async (r) => ({ status: r.status, json: await r.json() }));
const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Pref', 'zz.audit.pref@srtvhs.edu.ph', 'zz.audit.pref', ?, 'student', 'active')", [await bcrypt.hash(pw, 10)]);
const uid = r.insertId;
await db.query("INSERT INTO user_profiles (user_id, contact_number, must_change_password, totp_secret, totp_enabled_at) VALUES (?, '09170000372', 0, 'JBSWY3DPEHPK3PXP', NOW())", [uid]);
await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'demo') ON DUPLICATE KEY UPDATE setting_value = 'demo'");
const subjects = async () => (await db.query("SELECT subject FROM school_mail WHERE user_id = ?", [uid]))[0].map((m) => m.subject);
const b = await chromium.launch(); const errors = [];
await agreeToPrivacy(db);
try {
  // log in by text code (demo channel starts with text)
  let l = await post("/auth/login", { identifier: "zz.audit.pref", password: pw });
  check("no preference yet: the login starts with a text", l.json.data?.method === "sms");
  const ok = await post("/auth/login/verify", { challenge: l.json.data.challenge, code: l.json.data.demo_code });
  const cookie = ok.cookie;
  const m = await get("/auth/login-method", cookie);
  check("choices: app and text; current = text; no saved preference", JSON.stringify(m.json.data.choices.map((c) => c.method)) === '["app","sms"]' && m.json.data.current === "sms" && m.json.data.preferred === null, JSON.stringify(m.json.data));
  const email = await post("/auth/login-method", { method: "email" }, cookie);
  check("email (not deliverable here) refused: 'Not available.'", email.status === 400 && email.json.message === "Not available.");
  const set = await post("/auth/login-method", { method: "app" }, cookie);
  check("pick the app: 'Verification method saved.'", set.status === 200 && set.json.data.preferred === "app");
  check("School Mail 'Verification method changed.'", (await subjects()).filter((s) => s === "Verification method changed.").length === 1);
  await post("/auth/login-method", { method: "app" }, cookie);
  check("same choice again: no second notice", (await subjects()).filter((s) => s === "Verification method changed.").length === 1);
  const [[logRow]] = await db.query("SELECT COUNT(*) n FROM activity_logs WHERE created_at >= ? AND action = 'Verification method changed' AND target LIKE 'zz.audit.pref%'", [startedAt]);
  check("in Reports & Logs", Number(logRow.n) === 1);
  l = await post("/auth/login", { identifier: "zz.audit.pref", password: pw });
  check("next login starts with the app; text still in 'Use another method'", l.json.data?.method === "app" && l.json.data.methods.sms === "+63 ••• ••• 0372");

  // My Profile in the browser: the picker, light and dark
  await db.query("UPDATE user_profiles SET preferred_otp_method = NULL WHERE user_id = ?", [uid]);
  await db.query("DELETE FROM sign_in_challenges WHERE user_id = ?", [uid]);
  for (const [w, h, scheme] of [[1366, 900, "light"], [390, 844, "dark"]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
    const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
    await ctx.addInitScript((theme) => localStorage.setItem("traiski-theme", theme), scheme);
    await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
    await p.getByLabel(/Email or username/i).fill("zz.audit.pref"); await p.locator("input[type=password]").fill(pw);
    await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(2500);
    const demo = await p.locator("b.font-mono").innerText();
    await p.locator("#sign-in-code").fill(demo); await p.getByRole("button", { name: /Verify and log in/ }).click(); await p.waitForTimeout(3500);
    if (scheme === "dark") { await p.locator("header button[aria-expanded]").last().click(); } else { await p.locator("header button[aria-expanded]").last().click(); }
    await p.waitForTimeout(400);
    await p.getByRole("button", { name: "My profile" }).click(); await p.waitForTimeout(2500);
    const picker = p.locator("fieldset", { hasText: "Preferred login code" });
    await picker.scrollIntoViewIfNeeded();
    check(`${w} ${scheme}: picker shows, text checked`, await picker.isVisible() && await picker.locator("input[value=sms]").isChecked());
    await picker.locator("input[value=app]").click(); await p.waitForTimeout(1200);
    check(`${w} ${scheme}: choosing the app saves it`, /Verification method saved\./.test(await p.locator("body").innerText()) && await picker.locator("input[value=app]").isChecked());
    const scroll = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    check(`${w} ${scheme}: no sideways scroll`, scroll);
    await picker.screenshot({ path: `pref-${w}-${scheme}.png` });
    await db.query("UPDATE user_profiles SET preferred_otp_method = NULL WHERE user_id = ?", [uid]);
    await db.query("DELETE FROM sign_in_challenges WHERE user_id = ?", [uid]);
    await ctx.close();
  }
} finally {
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const t of ["school_mail", "sign_in_challenges", "trusted_devices", "notifications", "authenticator_backup_codes", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id = ?`, [uid]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id = ?", [uid]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE ? OR bucket = ?", ["%zz.audit.pref%", `login-user:${uid}`]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id = ? OR target LIKE '%zz.audit.pref%')", [startedAt, uid]);
  console.log(`${pass}/${total} passed; removed the test account and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
