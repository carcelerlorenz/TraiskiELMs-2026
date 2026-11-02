// Browser test: owner invisible. Run from tests/e2e (see README).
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
const pw = "Hidden!Owner2026x";
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop(), json: await r.json().catch(() => null) }));
const make = async (first, last, username, role, owner = false) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, ?, 'active')", [first, last, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, ?, 0)", [r.insertId, owner ? 1 : 0]);
  return r.insertId;
};
await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.oh%'");
// a name that appears nowhere else
const owner = await make("Zephyrine", "Quillfeather", "zz.audit.ohowner", "admin", true);
const admin = await make("Audit", "Ohadmin", "zz.audit.ohadmin", "admin");
const ids = [owner, admin];
const secret = /Zephyrine|Quillfeather|zz\.audit\.ohowner/;
const made = [];
const b = await chromium.launch(); const errors = [];
await agreeToPrivacy(db);
try {
  const o = await call("POST", "/auth/owner-login", { username: "zz.audit.ohowner", password: pw });
  // the Super Admin acts: an account, an announcement, a blocked word, a support concern
  const created = await call("POST", "/users", { first_name: "Audit", last_name: "Ohstudent", email: "zz.audit.ohstudent@srtvhs.edu.ph", username: "zz.audit.ohstudent", password: "Temp!Pass2026xy", role: "student", status: "active", birthdate: "2009-08-12", sex: "male", recovery_email: "zz.audit.ohstudent@gmail.com", lrn: "999900001234", contact_number: "09170000999", guardian_name: "Audit Guardian", guardian_contact: "09170000998", address: "San Rafael, Bulacan" }, o.cookie);
  if (created.json?.data?.user_id) { made.push(created.json.data.user_id); ids.push(created.json.data.user_id); }
  check("Super Admin created an account", created.status === 201, created.json?.message);
  const ann = await call("POST", "/announcements", { title: "Zz audit owner notice", content: "Testing who posted this.", audience: "All users" }, o.cookie);
  check("Super Admin posted an announcement", ann.status === 201, ann.json?.message);
  const bw = await call("POST", "/admin/blocked-words", { word: "zzauditword", language: "English" }, o.cookie);
  const sc = await call("POST", "/support-concerns", { category: "Account", subject: "Zz audit owner concern", details: "Testing the requester name here.", priority: "normal" }, o.cookie);
  check("Super Admin added a blocked word and a concern", bw.status < 300 && sc.status < 300, `${bw.status} ${bw.json?.message} / ${sc.status} ${sc.json?.message}`);

  const a = await call("POST", "/auth/login", { username: "zz.audit.ohadmin", password: pw });
  // every GET the Admin can reach
  const paths = ["/users", "/admin/logs", "/admin/content", "/admin/discussions", "/admin/blocked-words", "/admin/teaching-activity", "/admin/usage",
    "/announcements", "/notifications", "/support-concerns", "/slides", "/slides/manage", "/classes", "/subjects", "/discussions", "/school-mail", "/calendar-notes", "/auth/me"];
  for (const path of paths) {
    const x = await call("GET", path, null, a.cookie);
    const text = JSON.stringify(x.json ?? "");
    check(`Admin GET ${path}: no trace of the Super Admin`, !secret.test(text), x.status === 200 ? "" : `status ${x.status}`);
  }
  const byId = await call("GET", `/users/${owner}`, null, a.cookie);
  check("Admin GET /users/:ownerId: not found", byId.status === 404);
  const logs = (await call("GET", "/admin/logs", null, a.cookie)).json.data;
  const createdLog = logs.find((l) => l.action === "Account created" && /Ohstudent/.test(l.target));
  check("the Super Admin's 'Account created' shows as done by System", createdLog?.actor_name === "System", JSON.stringify(createdLog));
  check("no 'Super Admin logged in' for the Admin", !logs.some((l) => /Super Admin/.test(l.action)));
  const anns = (await call("GET", "/announcements", null, a.cookie)).json.data;
  check("announcement author: System", anns.find((x) => x.title === "Zz audit owner notice")?.author_name === "System");
  const words = (await call("GET", "/admin/blocked-words", null, a.cookie)).json.data;
  check("blocked word added by: System", words.find((w) => w.word === "zzauditword")?.added_by === "System");
  const concerns = (await call("GET", "/support-concerns", null, a.cookie)).json.data;
  check("support concern requester: System", concerns.find((c) => c.subject === "Zz audit owner concern")?.requester_name === "System");
  const edit = await call("PUT", `/users/${owner}`, { first_name: "X" }, a.cookie);
  check("changing an admin account: no mention of a System Owner", !/System Owner|Super Admin/.test(JSON.stringify(edit.json)), edit.json?.message);
  // the Super Admin still sees its own name
  const oAnns = (await call("GET", "/announcements", null, o.cookie)).json.data;
  check("Super Admin sees its own name", oAnns.find((x) => x.title === "Zz audit owner notice")?.author_name === "Zephyrine Quillfeather");

  // the Admin's pages
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.ohadmin"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  const seen = [];
  for (const page of ["Dashboard", "User Management", "Announcements", "Reports", "Audit Logs", "Archived Accounts", "Archived Classes & Subjects", "Help & Support", "Peer Moderation", "Content Monitoring"]) {
    await p.locator("aside").getByRole("button", { name: page, exact: true }).click().catch(() => {}); await p.waitForTimeout(1500);
    const text = await p.locator("main").innerText();
    // The role may be named ("needs the Super Admin's approval"); who it is may not.
    if (secret.test(text) || /System Owner/.test(text)) seen.push(page);
  }
  check("Admin pages: no Super Admin name, username or mention", seen.length === 0, seen.join(", "));
  await ctx.close();
} finally {
  await db.query("DELETE FROM announcements WHERE title = 'Zz audit owner notice'");
  await db.query("DELETE FROM blocked_words WHERE word = 'zzauditword'");
  await db.query("DELETE FROM support_concerns WHERE subject = 'Zz audit owner concern'");
  for (const t of ["school_mail", "sign_in_challenges", "notifications", "user_sessions", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM notifications WHERE created_at >= ? AND (title LIKE '%Zz audit%' OR message LIKE '%Zz audit%')", [startedAt]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.oh%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%zz.audit.oh%' OR target LIKE '%Ohstudent%' OR target LIKE '%zzauditword%' OR target LIKE '%Zz audit%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; removed the test accounts and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
