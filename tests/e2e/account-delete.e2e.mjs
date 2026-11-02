// Browser test: permanent delete in Archived Accounts (Super Admin only):
// accounts without school records are removed, accounts with records are
// anonymized as "Deleted user" with grades kept; username retyped to confirm;
// Audit Log without personal data. Run from tests/e2e (see README).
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
const pw = "Delete!Accounts2026";
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null), cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop() }));
const make = async (username, first, last, role, { owner = false, status = "active", lrn = null } = {}) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, ?, ?)", [first, last, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role, status]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password, lrn, contact_number, guardian_name, archived_at) VALUES (?, ?, 0, ?, ?, ?, ?)", [r.insertId, owner ? 1 : 0, lrn, lrn ? `0917${String(r.insertId).padStart(7, "0")}` : null, lrn ? "Guardian Name" : null, status === "inactive" ? new Date() : null]);
  return r.insertId;
};
const owner = await make("zz.audit.udowner", "Audit", "Deleteowner", "admin", { owner: true });
const admin = await make("zz.audit.udadmin", "Audit", "Deleteadmin", "admin");
const plain = await make("zz.audit.udplain", "Plain", "Student", "student", { status: "inactive", lrn: "990000000001" });
const graded = await make("zz.audit.udgraded", "Haze", "Michael", "student", { status: "inactive", lrn: "990000000002" });
const active = await make("zz.audit.udactive", "Active", "Student", "student");
const ids = [owner, admin, plain, graded, active];
const [[assignment]] = await db.query("SELECT assignment_id, class_id FROM assignments WHERE status = 'visible' AND assigned_at IS NOT NULL ORDER BY assignment_id LIMIT 1");
const [sub] = await db.query("INSERT INTO submissions (assignment_id, student_id, status, score, submitted_at) VALUES (?, ?, 'checked', 9, NOW())", [assignment.assignment_id, graded]);
await db.query("INSERT INTO class_enrollments (class_id, student_id) VALUES (?, ?)", [assignment.class_id, graded]);
await db.query("INSERT INTO activity_logs (actor_id, action, target, category) VALUES (?, 'Account archived', 'Haze Michael (zz.audit.udgraded)', 'User')", [admin]);
await agreeToPrivacy(db);
await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'off') ON DUPLICATE KEY UPDATE setting_value = 'off'");
const b = await chromium.launch(); const errors = [];
try {
  // Admins can't delete (server).
  const a = await call("POST", "/auth/login", { username: "zz.audit.udadmin", password: pw });
  check("Admin: delete check refused", (await call("GET", `/admin/archives/accounts/${plain}/delete`, null, a.cookie)).status === 403);
  check("Admin: delete refused", (await call("DELETE", `/admin/archives/accounts/${plain}`, { username: "zz.audit.udplain" }, a.cookie)).status === 403);
  const o = await call("POST", "/auth/owner-login", { username: "zz.audit.udowner", password: pw });
  check("active account: 'Archive the account first.'", (await call("GET", `/admin/archives/accounts/${active}/delete`, null, o.cookie)).json?.message === "Archive the account first.");
  const plainCheck = (await call("GET", `/admin/archives/accounts/${plain}/delete`, null, o.cookie)).json?.data;
  check("no records: mode 'delete'", plainCheck?.mode === "delete" && plainCheck.records.length === 0, JSON.stringify(plainCheck));
  const gradedCheck = (await call("GET", `/admin/archives/accounts/${graded}/delete`, null, o.cookie)).json?.data;
  check("with grades: mode 'anonymize' naming the records", gradedCheck?.mode === "anonymize" && gradedCheck.records.includes("grades and submissions"), JSON.stringify(gradedCheck));
  const wrong = await call("DELETE", `/admin/archives/accounts/${plain}`, { username: "zz.audit.udplai" }, o.cookie);
  check("wrong username typed: refused", wrong.status === 400 && wrong.json?.message === "Type the username to confirm.");
  const del = await call("DELETE", `/admin/archives/accounts/${plain}`, { username: "zz.audit.udplain" }, o.cookie);
  const [gone] = await db.query("SELECT 1 FROM users WHERE user_id = ?", [plain]);
  const [goneProfile] = await db.query("SELECT 1 FROM user_profiles WHERE user_id = ?", [plain]);
  check("no records: 'Account deleted.' and the account is gone", del.json?.message === "Account deleted." && !gone.length && !goneProfile.length);
  const reuse = await make("zz.audit.udplain", "Plain", "Again", "student", { lrn: "990000000001" });
  ids.push(reuse);
  check("username, school email and LRN can be used again", Boolean(reuse));


  // The browser: Super Admin deletes the account with records.
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.ud%'");
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  const spot = p.locator("span[aria-hidden=true].fixed.bottom-0.right-0");
  for (let i = 0; i < 6; i += 1) { await spot.click(); await p.waitForTimeout(120); }
  const login = p.getByRole("dialog", { name: "System owner login" });
  await login.locator("input").first().fill("zz.audit.udowner"); await login.locator("#owner-password").fill(pw);
  await login.getByRole("button", { name: /Log in/ }).click(); await p.waitForTimeout(3500);
  await p.locator("aside").getByRole("button", { name: "User Management", exact: true }).click(); await p.waitForTimeout(1200);
  check("User Management has no 'Delete permanently'", !/Delete permanently/.test(await p.locator("main").first().innerText()));
  await p.locator("aside").getByRole("button", { name: "Archived Accounts", exact: true }).click(); await p.waitForTimeout(1500);
  await p.getByPlaceholder("Search name or username").fill("zz.audit.udgraded"); await p.waitForTimeout(300);
  const row = p.locator("main").first().locator("div.flex", { hasText: "zz.audit.udgraded" }).last();
  await row.getByRole("button", { name: "Delete permanently" }).click(); await p.waitForTimeout(1000);
  const dialog = p.getByRole("dialog", { name: "Permanently delete Haze Michael's account?" });
  const text = await dialog.innerText();
  check("pop-up: title, 'This can't be undone.' and what will happen", text.includes("This can't be undone.") && /school records \(grades and submissions/.test(text) && /Deleted user/.test(text));
  const button = dialog.getByRole("button", { name: "Delete permanently" });
  check("button disabled until the username is typed", await button.isDisabled());
  await dialog.getByLabel("Username to confirm").fill("zz.audit.udgraded");
  check("typed: button enabled", await button.isEnabled());
  await p.screenshot({ path: "screenshots/account-delete-dialog.png" });
  await button.click(); await p.waitForTimeout(1500);
  check("'Account deleted.' and gone from Archived Accounts", /Account deleted\./.test(await p.locator("main").first().innerText()) && !/zz\.audit\.udgraded/.test(await p.locator("main").first().innerText()));
  await ctx.close();

  const [[u]] = await db.query("SELECT u.first_name, u.last_name, u.username, u.email, u.status, p.lrn, p.contact_number, p.guardian_name, p.totp_secret, p.deleted_at FROM users u JOIN user_profiles p ON p.user_id = u.user_id WHERE u.user_id = ?", [graded]);
  check("anonymized: 'Deleted user', deleted-<id>, personal data cleared", `${u.first_name} ${u.last_name}` === "Deleted user" && u.username === `deleted-${graded}` && u.email === `deleted-${graded}@deleted.invalid` && !u.lrn && !u.contact_number && !u.guardian_name && !u.totp_secret && Boolean(u.deleted_at), JSON.stringify(u));
  const [[kept]] = await db.query("SELECT student_id, score FROM submissions WHERE submission_id = ?", [sub.insertId]);
  check("grade kept and still linked", kept?.student_id === graded && Number(kept.score) === 9);
  const oldLogin = await call("POST", "/auth/login", { username: "zz.audit.udgraded", password: pw });
  check("old username can't log in", oldLogin.status === 401);
  const [[oldLog]] = await db.query("SELECT target FROM activity_logs WHERE actor_id = ? AND action = 'Account archived' AND created_at >= ?", [admin, startedAt]);
  check("older Audit Log entry shows 'Deleted user'", oldLog?.target === `Deleted user (deleted-${graded})`, oldLog?.target);
  const [logs] = await db.query("SELECT action, target, actor_id FROM activity_logs WHERE created_at >= ? AND action LIKE 'Account deleted%'", [startedAt]);
  check("Audit Log: who, which username, no name", logs.length === 2 && logs.every((l) => l.actor_id === owner && /^zz\.audit\.ud(plain|graded)$/.test(l.target)) && logs.some((l) => l.action === "Account deleted (records kept, anonymized)"), JSON.stringify(logs));
  const a2 = await call("POST", "/auth/login", { username: "zz.audit.udadmin", password: pw });
  const users = await call("GET", "/users", null, a2.cookie);
  check("deleted user not in User Management's list", !users.json.data.some((x) => x.user_id === graded));
} finally {
  await db.query("DELETE FROM submissions WHERE submission_id = ?", [sub.insertId]);
  await db.query("DELETE FROM class_enrollments WHERE student_id = ?", [graded]);
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const table of ["school_mail", "sign_in_challenges", "user_sessions", "login_events", "notifications", "user_profiles"]) await db.query(`DELETE FROM ${table} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.ud%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%zz.audit.ud%' OR target LIKE '%deleted-%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
