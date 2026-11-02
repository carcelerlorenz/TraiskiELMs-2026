// Browser test: admin no login data. Run from tests/e2e (see README).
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
const pw = "Hide!Secure2026xy";
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop(), json: await r.json().catch(() => null) }));
const make = async (username, role, owner = false) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Hide', ?, ?, ?, ?, ?, 'active')", [username.split(".").pop(), `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, ?, 0)", [r.insertId, owner ? 1 : 0]);
  return r.insertId;
};
await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.hide%'");
const owner = await make("zz.audit.hideowner", "admin", true);
const admin = await make("zz.audit.hideadmin", "admin");
const student = await make("zz.audit.hidestudent", "student");
const ids = [owner, admin, student];
const b = await chromium.launch(); const errors = [];
await agreeToPrivacy(db);
try {
  // some log entries of every kind
  await call("POST", "/auth/login", { username: "zz.audit.hideadmin", password: "Wrong!Pass2026xy" }); // Admin login failed
  await call("POST", "/auth/login", { username: "zz.audit.hidestudent", password: pw }); // student login (link step)
  const o = await call("POST", "/auth/owner-login", { username: "zz.audit.hideowner", password: pw }); // Super Admin logged in
  const a = await call("POST", "/auth/login", { username: "zz.audit.hideadmin", password: pw }); // Admin logged in
  await db.query("INSERT INTO activity_logs (actor_id, action, target, category, ip_address, device) VALUES (?, 'Account created', 'Hide hidestudent (zz.audit.hidestudent)', 'User', '10.9.8.7', 'Desktop · Test on Windows')", [admin]);
  await db.query("INSERT INTO activity_logs (actor_id, action, target, category, ip_address, device) VALUES (?, 'Login code setting changed', 'zz.audit.hidetest', 'Security', '10.9.8.6', 'Desktop · Test on Windows')", [owner]);
  await db.query("INSERT INTO activity_logs (actor_id, action, target, category) VALUES (NULL, 'Account unlocked', 'Hide hideowner (zz.audit.hideowner)', 'Security')");

  // as the Admin, straight to the API
  const logs = await call("GET", "/admin/logs", null, a.cookie);
  const rows = logs.json.data;
  check("Admin /admin/logs: no ip_address or device in any entry", rows.length > 0 && rows.every((r) => !("ip_address" in r) && !("device" in r)), `${rows.length} entries`);
  const loginish = rows.filter((r) => /logged in|login failed|Account locked|Session ended|Backup code used|setup skipped|Login activity/i.test(r.action));
  check("Admin /admin/logs: no login or session entries", loginish.length === 0, JSON.stringify(loginish.slice(0, 3)));
  check("Admin /admin/logs: nothing naming the Super Admin; its actions read 'System'", !rows.some((r) => /hideowner/.test(r.target)) && rows.find((r) => r.action === "Login code setting changed" && r.target === "zz.audit.hidetest")?.actor_name === "System");
  check("Admin /admin/logs: keeps other entries (Account created), without IP", rows.some((r) => r.action === "Account created" && r.target.includes("zz.audit.hidestudent")));
  check("Admin: no IP anywhere in the logs response", !JSON.stringify(logs.json).includes("10.9.8.7") && !JSON.stringify(logs.json).includes("127.0.0.1"));
  const users = await call("GET", "/users", null, a.cookie);
  check("Admin /users: no last login time, IP or device", users.json.data.every((u) => !("last_login_ip" in u) && !("last_login_device" in u) && !("last_login_at" in u)));
  check("Admin /users: the Super Admin is not listed", !users.json.data.some((u) => u.is_owner || u.username === "zz.audit.hideowner"));
  const one = await call("GET", `/users/${student}`, null, a.cookie);
  check("Admin /users/:id: no login data", one.status === 200 && !("last_login_ip" in one.json.data) && !("last_login_at" in one.json.data));
  const ownerById = await call("GET", `/users/${owner}`, null, a.cookie);
  check("Admin /users/:ownerId: not found", ownerById.status === 404);
  for (const path of ["/admin/login-activity", "/admin/login-activity/sessions", "/admin/login-activity/export"]) {
    const x = await call("GET", path, null, a.cookie);
    check(`Admin ${path}: 403`, x.status === 403);
  }

  // the Super Admin still sees everything
  const ologs = await call("GET", "/admin/logs", null, o.cookie);
  check("Super Admin /admin/logs: login entries with IP and device", ologs.json.data.some((r) => r.action === "Admin logged in" && r.ip_address && r.device) && ologs.json.data.some((r) => r.action === "Admin login failed"));
  check("Super Admin /admin/logs: own actions and entries naming the owner", ologs.json.data.some((r) => r.action === "Login code setting changed") && ologs.json.data.some((r) => /hideowner/.test(r.target)));
  const ousers = await call("GET", "/users", null, o.cookie);
  check("Super Admin /users: last login with IP and device", ousers.json.data.some((u) => u.username === "zz.audit.hideadmin" && u.last_login_ip && u.last_login_device));
  const act = await call("GET", "/admin/login-activity?q=zz.audit.hide", null, o.cookie);
  const ses = await call("GET", "/admin/login-activity/sessions", null, o.cookie);
  check("Super Admin: Login Activity (name, username, role, device, IP, time, result)", act.status === 200 && act.json.data.rows.some((r) => r.name && r.username === "zz.audit.hideadmin" && r.role === "admin" && r.device && r.ip && r.at && r.result === "failed"));
  check("Super Admin: Active sessions lists who is logged in", ses.status === 200 && ses.json.data.some((s) => s.username === "zz.audit.hideadmin" && s.device && s.ip && s.since));

  // the Admin's pages
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.hide%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.hideadmin"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  await p.screenshot({ path: "adminhide-dash.png" }); const dash = await p.locator("main").innerText();
  check("Admin dashboard: no login entries or IPs", !/Logged in|login failed|127\.0\.0\.1/.test(dash));
  await p.locator("aside").getByRole("button", { name: "Audit Logs", exact: true }).click(); await p.waitForTimeout(1500);
  const rep = await p.locator("main").innerText();
  check("Admin Audit Logs page: no login entries, IPs or devices", !/Logged in|login failed|127\.0\.0\.1|Chrome on Windows|10\.9\.8\.7/.test(rep) && /Account created/.test(rep));
  await p.getByRole("button", { name: /User Management/ }).first().click(); await p.waitForTimeout(1500);
  await p.getByLabel(/Search name/).fill("hidestudent"); await p.waitForTimeout(800);
  await p.getByRole("button", { name: "View Hide hidestudent" }).click();
  await p.waitForTimeout(1000);
  const view = await p.locator("body").innerText();
  check("Admin User Management details: no 'Last login'", !/Last login/i.test(view) && /Password last reset/i.test(view));
  await ctx.close();
} finally {
  for (const t of ["school_mail", "sign_in_challenges", "trusted_devices", "notifications", "user_sessions", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_events WHERE created_at >= ? AND user_id IS NULL AND (typed_username LIKE 'zz.audit.hide%' OR role IS NOT NULL)", [startedAt]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.hide%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%zz.audit.hide%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; removed the test accounts and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
