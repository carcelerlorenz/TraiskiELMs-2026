// Browser test: archives (accounts and subjects are archived, never deleted), Audit Logs page, moved report. Run from tests/e2e (see README).
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { agreeToPrivacy, giveRestorePins, restoreWithPin, testRestorePin } from "./helpers.mjs";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const bcrypt = require("bcrypt");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };
const startedAt = new Date(Date.now() - 2000);
const pw = "Archives!Check2026";
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null), cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop() }));
const make = async (username, first, last, role, owner = false) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, ?, 'active')", [first, last, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, ?, 0)", [r.insertId, owner ? 1 : 0]);
  return r.insertId;
};
await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.arch%'");
const admin = await make("zz.audit.archadmin", "Audit", "Archivist", "admin");
const owner = await make("zz.audit.archowner", "Audit", "Archowner", "admin", true);
const otherAdmin = await make("zz.audit.archadmintwo", "Audit", "Secondadmin", "admin");
const student = await make("zz.audit.archstudent", "Audit", "Archstudent", "student");
const student2 = await make("zz.audit.archstudenttwo", "Audit", "Archstudenttwo", "student");
const ids = [admin, owner, otherAdmin, student, student2];
const [subj] = await db.query("INSERT INTO subjects (subject_code, subject_name, grade_level, status) VALUES ('ZZARCH', 'Audit Archive Subject', 'Grade 11', 'active')");
const subjectId = subj.insertId;
await agreeToPrivacy(db);
await giveRestorePins(db, bcrypt);
const b = await chromium.launch(); const errors = [];
const studentBody = (status) => ({ first_name: "Audit", last_name: "Archstudent", email: "zz.audit.archstudent@srtvhs.edu.ph", username: "zz.audit.archstudent", role: "student", status, profile: false });
try {
  const a = await call("POST", "/auth/login", { username: "zz.audit.archadmin", password: pw });
  const o = await call("POST", "/auth/owner-login", { username: "zz.audit.archowner", password: pw });
  // archive (status inactive); who and when
  await call("PUT", `/users/${student}`, studentBody("inactive"), a.cookie);
  let list = await call("GET", "/admin/archives/accounts", null, a.cookie);
  const row = list.json.data.find((x) => x.user_id === student);
  check("archived account listed with date and who", Boolean(row?.archived_at) && row.archived_by === "Audit Archivist", JSON.stringify(row));
  // delete = archive, never removed
  const del = await call("DELETE", `/users/${student2}`, null, a.cookie);
  const [[still]] = await db.query("SELECT status FROM users WHERE user_id = ?", [student2]);
  check("DELETE archives instead: 'Account archived.' and the row stays", del.json.message === "Account archived." && still?.status === "inactive", del.json.message);
  // the Super Admin archives: the Admin sees "System"
  await db.query("UPDATE user_profiles SET archived_by = ? WHERE user_id = ?", [owner, student2]);
  list = await call("GET", "/admin/archives/accounts", null, a.cookie);
  check("archived by the Super Admin: the Admin sees 'System'", list.json.data.find((x) => x.user_id === student2)?.archived_by === "System");
  // an Admin can't restore an administrator account
  await db.query("UPDATE users SET status = 'inactive' WHERE user_id = ?", [otherAdmin]);
  const adminRestore = await call("POST", `/admin/archives/accounts/${otherAdmin}/restore`, { restore_pin: testRestorePin }, a.cookie);
  check("Admin can't restore an admin account", adminRestore.status === 403, adminRestore.json?.message);
  const ownerRestore = await call("POST", `/admin/archives/accounts/${otherAdmin}/restore`, { restore_pin: testRestorePin }, o.cookie);
  check("the Super Admin can", ownerRestore.status === 200 && ownerRestore.json.message === "Account restored.");
  // subjects
  await call("PUT", `/subjects/${subjectId}`, { subject_code: "ZZARCH", subject_name: "Audit Archive Subject", grade_level: "Grade 11", status: "inactive" }, a.cookie);
  const subs = await call("GET", "/admin/archives/subjects", null, a.cookie);
  check("inactive subject listed with who archived it", subs.json.data.find((x) => x.subject_id === subjectId)?.archived_by === "Audit Archivist");
  await call("POST", `/admin/archives/subjects/${subjectId}/restore`, { restore_pin: testRestorePin }, a.cookie);
  const delSub = await call("DELETE", `/subjects/${subjectId}`, null, a.cookie);
  const [[subStill]] = await db.query("SELECT status FROM subjects WHERE subject_id = ?", [subjectId]);
  check("DELETE subject archives it: 'Subject archived.' and the row stays", delSub.json.message === "Subject archived." && subStill?.status === "inactive", delSub.json?.message);

  // the pages
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.arch%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.archadmin"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  const aside = await p.locator("aside").innerText();
  check("sidebar: Records with Audit Logs, Archived Classes & Subjects, Archived Accounts", /Records/i.test(aside) && /Audit Logs/.test(aside) && /Archived Classes & Subjects/.test(aside) && /Archived Accounts/.test(aside) && !/Reports & Logs/.test(aside));
  check("Dashboard: Submissions by subject", /Submissions by subject/.test(await p.locator("main").innerText()));
  await p.locator("aside").getByRole("button", { name: "Reports", exact: true }).click(); await p.waitForTimeout(1500);
  const reports = await p.locator("main").innerText();
  check("Reports: no activity logs or submissions any more", !/Activity logs/.test(reports) && !/Submissions by subject/.test(reports) && /Total enrollment/.test(reports));
  await p.locator("aside").getByRole("button", { name: "Audit Logs", exact: true }).click(); await p.waitForTimeout(1500);
  check("Audit Logs: 'Account archived' with search and categories", /Account archived/.test(await p.locator("main").innerText()) && await p.getByLabel("Category").isVisible());
  await p.locator("aside").getByRole("button", { name: "User Management", exact: true }).click(); await p.waitForTimeout(1500);
  await p.getByLabel(/Search name/).fill("archstudent"); await p.waitForTimeout(600);
  check("User Management: archived accounts not listed", !/Archstudent/.test(await p.locator("main").innerText()));
  await p.locator("aside").getByRole("button", { name: "Archived Accounts", exact: true }).click(); await p.waitForTimeout(1500);
  await p.getByLabel(/Search name or username/).fill("archstudent"); await p.waitForTimeout(400);
  const arch = await p.locator("main").innerText();
  check("Archived Accounts: listed with date and who", /Audit Archstudent/.test(arch) && /by Audit Archivist/.test(arch) && /by System/.test(arch));
  await p.locator("div", { hasText: "zz.audit.archstudent" }).getByRole("button", { name: "Restore" }).first().click(); await p.waitForTimeout(400);
  check("restore asks for the PIN first", /Restore Audit Archstudent's account\?/.test(await p.getByRole("dialog").innerText()));
  await restoreWithPin(p); await p.waitForTimeout(1500);
  check("restored: 'Audit Archstudent's account was restored.'", /Audit Archstudent's account was restored\./.test(await p.locator("main").innerText()));
  await p.screenshot({ path: "archived-accounts.png" });
  await p.locator("aside").getByRole("button", { name: "Archived Classes & Subjects", exact: true }).click(); await p.waitForTimeout(1500);
  check("Archived Classes & Subjects: the subject with its date", /Audit Archive Subject/.test(await p.locator("main").innerText()));
  await p.getByRole("button", { name: "Restore" }).first().click(); await p.waitForTimeout(300);
  await restoreWithPin(p); await p.waitForTimeout(1500);
  check("subject restored", /Subject restored\./.test(await p.locator("main").innerText()));
  const [[back]] = await db.query("SELECT u.status, p.archived_at FROM users u JOIN user_profiles p ON p.user_id = u.user_id WHERE u.user_id = ?", [student]);
  check("restored account: active, archive date cleared", back.status === "active" && back.archived_at === null);
  await ctx.close();
} finally {
  await db.query("DELETE FROM subjects WHERE subject_id = ?", [subjectId]);
  for (const t of ["school_mail", "sign_in_challenges", "user_sessions", "login_events", "notifications", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.arch%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%zz.audit.arch%' OR target LIKE '%Archstudent%' OR target LIKE '%Audit Archive Subject%' OR target LIKE '%Secondadmin%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; removed the test accounts and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
