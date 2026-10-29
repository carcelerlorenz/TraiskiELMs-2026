// Browser test: owner login only. Run from tests/e2e (see README).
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
const pw = "Owner!Only2026xy";
const post = (path, body) => fetch("http://localhost:4000/api" + path, { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki" }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, json: await r.json() }));
const make = async (username, role, owner) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Owner', ?, ?, ?, ?, 'active')", [`${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, contact_number, must_change_password) VALUES (?, ?, '09170000372', 0)", [r.insertId, owner ? 1 : 0]);
  return r.insertId;
};
await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.own%'");
const owner = await make("zz.audit.owner", "admin", true);
const student = await make("zz.audit.ownstudent", "student", false);
const ids = [owner, student];
const generic = "Incorrect username or password.";
const b = await chromium.launch(); const errors = [];
await agreeToPrivacy(db);
try {
  let x = await post("/auth/login", { username: "zz.audit.owner", password: pw });
  check("Super Admin on the normal login, right password: refused, no message (adviser's choice)", x.status === 401 && x.json.code === "NO_MESSAGE" && !x.json.data, JSON.stringify(x.json));
  x = await post("/auth/login", { username: "zz.audit.owner", password: pw, owner_only: true });
  check("old owner_only flag on the normal route does nothing (same answer as without it)", x.status === 401 && x.json.code === "NO_MESSAGE");
  const unknown = await post("/auth/login", { username: "zz.audit.nobody", password: pw });
  check("same status and text as an unknown account", unknown.status === 401 && unknown.json.message === generic);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.own%' OR bucket = ?", [`login-user:${owner}`]);
  x = await post("/auth/owner-login", { username: "zz.audit.owner", password: pw });
  check("Super Admin through the pop-up route: logged in", x.status === 200 && x.json.data?.user?.isOwner === true);
  x = await post("/auth/owner-login", { username: "zz.audit.ownstudent", password: pw });
  check("student on the pop-up route: generic answer", x.status === 401 && x.json.message === generic);
  x = await post("/auth/login", { username: "zz.audit.ownstudent", password: pw });
  check("student on the normal login: works (link step)", x.status === 200);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.own%' OR bucket = ?", [`login-user:${owner}`]);
  let normal; for (let i = 0; i < 5; i++) normal = await post("/auth/login", { username: "zz.audit.owner", password: pw });
  check("5 tries on the normal form: the same 5-minute lock as any account", normal.json.message === "Too many attempts. Try again in 5 minutes.", normal.json.message);
  // shared lock: 2 tries on the normal form + 3 on the pop-up
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.own%' OR bucket = ?", [`login-user:${owner}`]);
  for (let i = 0; i < 2; i++) await post("/auth/login", { username: "zz.audit.owner", password: pw });
  let last; for (let i = 0; i < 3; i++) last = await post("/auth/owner-login", { username: "zz.audit.owner", password: "Wrong!Pass2026xy" });
  check("5 tries across both forms lock the account (5 minutes)", /Too many attempts\. Try again in 5 minutes\./.test(last.json.message), last.json.message);
  x = await post("/auth/owner-login", { username: "zz.audit.owner", password: pw });
  check("locked: the right password through the pop-up is refused", x.status === 429, String(x.status));
  const [logs] = await db.query("SELECT action FROM activity_logs WHERE created_at >= ? AND target LIKE '%zz.audit.owner%'", [startedAt]);
  check("every Super Admin failure is in the log", logs.filter((l) => l.action === "Super Admin login failed").length >= 7, String(logs.filter((l) => l.action === "Super Admin login failed").length));
  // recovery: the owner gets the unknown-account answer
  await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'demo') ON DUPLICATE KEY UPDATE setting_value = 'demo'");
  const ro = await post("/auth/recover/start", { identifier: "zz.audit.owner" });
  const ru = await post("/auth/recover/start", { identifier: "zz.audit.nobody" });
  const rs = await post("/auth/recover/start", { identifier: "zz.audit.ownstudent" });
  check("recovery: Super Admin answered like an unknown account", ro.json.data?.challenge === null && JSON.stringify(ro.json) === JSON.stringify(ru.json), JSON.stringify(ro.json));
  check("recovery: a student with a phone still gets a challenge", Boolean(rs.json.data?.challenge));
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");

  // the pages
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.own%' OR bucket = ?", [`login-user:${owner}`]);
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.owner"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(2000);
  check("page: normal form shows no message and stays on the login page", !(await p.locator("body").innerText()).includes(generic) && await p.getByRole("button", { name: "Log in", exact: true }).isVisible());
  // Six taps in the bottom-right corner open the pop-up (see
  // owner-shortcut.e2e.mjs).
  const spot = p.locator("span[aria-hidden=true].fixed.bottom-0.right-0").filter({ visible: true }).first();
  for (let i = 0; i < 6; i += 1) { await spot.click(); await p.waitForTimeout(130); }
  await p.waitForTimeout(500);
  const dialog = p.getByRole("dialog", { name: "System owner login" });
  await dialog.locator("input").first().fill("zz.audit.owner"); await dialog.locator("input[type=password]").fill(pw);
  await dialog.getByRole("button", { name: /Log in/ }).click(); await p.waitForTimeout(3500);
  check("page: the pop-up logs the Super Admin in", await p.locator("aside").first().isVisible());
  await ctx.close();
} finally {
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const t of ["school_mail", "sign_in_challenges", "password_reset_challenges", "trusted_devices", "notifications", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%zz.audit.own%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; removed the test accounts and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
