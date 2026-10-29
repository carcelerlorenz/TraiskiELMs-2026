// Browser test: setup later. Run from tests/e2e (see README).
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
const pw = "Grace!Pass2026x";
const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Grace', 'zz.audit.grace@srtvhs.edu.ph', 'zz.audit.grace', ?, 'student', 'active')", [await bcrypt.hash(pw, 10)]);
const uid = r.insertId;
await db.query("INSERT INTO user_profiles (user_id, contact_number, must_change_password) VALUES (?, '09170000016', 0)", [uid]);
const login = () => fetch("http://localhost:4000/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki" }, body: JSON.stringify({ identifier: "zz.audit.grace", password: pw }) }).then(async (res) => ({ cookie: res.headers.get("set-cookie")?.split(";")[0], json: await res.json() }));
const skip = (cookie) => fetch("http://localhost:4000/api/auth/authenticator/skip", { method: "POST", headers: { Cookie: cookie, "X-Requested-With": "TraiSki" } }).then(async (res) => ({ status: res.status, cookie: res.headers.get("set-cookie")?.split(";")[0], json: await res.json() }));
const b = await chromium.launch(); const errors = [];
await agreeToPrivacy(db);
try {
  // the page: first login, Use another method > Set up later
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.grace"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(2500);
  check("no separate Set up later button; 'Use another method' under the code", !(await p.getByRole("button", { name: /^Set up later/ }).isVisible().catch(() => false)) && await p.getByRole("button", { name: "Use another method" }).isVisible());
  await p.getByRole("button", { name: "Use another method" }).click();
  const list = await p.locator("body").innerText();
  check("'Set up later' with 'Setup required in 7 days or 5 logins.'", /Set up later/.test(list) && /Setup required in 7 days or 5 logins\./.test(list));
  await p.screenshot({ path: "grace-list.png" });
  await p.getByRole("button", { name: /Set up later/ }).click(); await p.waitForTimeout(3500);
  check("Set up later: the portal opens with the password only", await p.locator("aside").first().isVisible());
  const [mail] = await db.query("SELECT subject FROM school_mail WHERE user_id = ?", [uid]);
  check("School Mail: 'Authenticator setup pending.'", mail.some((m) => m.subject === "Authenticator setup pending."));
  await ctx.close();
  // logins 2-5 may still skip; the 6th must link
  for (let i = 2; i <= 5; i++) {
    const l = await login();
    const s = await skip(l.cookie);
    if (i === 5) check("5th login: still allowed, 0 left after it", s.status === 200 && s.json.data.logins_left === 0, JSON.stringify(s.json.data));
  }
  const sixth = await login();
  check("6th login: setup required (no grace offered)", sixth.json.data?.user?.mustLinkAuthenticator === true && sixth.json.data.user.authenticatorGrace?.available === false, JSON.stringify(sixth.json.data?.user?.authenticatorGrace));
  const refused = await skip(sixth.cookie);
  check("the server refuses another skip: 'Authenticator setup required.'", refused.status === 403 && refused.json.message === "Authenticator setup required.");
  const portal = await fetch("http://localhost:4000/api/student/overview", { headers: { Cookie: sixth.cookie } }).then((x) => x.status);
  // A pending login is refused with 401 PENDING_LOGIN (utils/pendingLogin.js).
  check("and the portal stays closed until linked", portal === 401, String(portal));
  // 7 days: the time limit alone also ends it
  await db.query("UPDATE user_profiles SET authenticator_skips = 1, authenticator_skip_started_at = NOW() - INTERVAL 8 DAY WHERE user_id = ?", [uid]);
  const late = await login();
  check("after 7 days: setup required even with logins left", late.json.data?.user?.authenticatorGrace?.available === false && late.json.data.user.authenticatorGrace.days_left === 0);
  // the page then shows no 'Use another method'
  const c2 = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p2 = await c2.newPage();
  await p2.goto("http://localhost:5173/"); await p2.waitForTimeout(1200);
  await p2.getByLabel(/Email or username/i).fill("zz.audit.grace"); await p2.locator("input[type=password]").fill(pw);
  await p2.getByRole("button", { name: "Log in", exact: true }).click(); await p2.waitForTimeout(2500);
  check("page: only the setup, no 'Use another method'", /Link an authenticator app/.test(await p2.locator("body").innerText()) && await p2.getByRole("button", { name: "Use another method" }).count() === 0);
  await c2.close();
} finally {
  for (const t of ["school_mail", "sign_in_challenges", "trusted_devices", "notifications", "authenticator_backup_codes", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id = ?`, [uid]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id = ?", [uid]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id = ? OR target LIKE '%zz.audit.grace%')", [startedAt, uid]);
  console.log(`${pass}/${total} passed; removed the test account and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
