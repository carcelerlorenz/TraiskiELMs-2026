// Browser + API test: resetting a password gives the person their own name.
// Run from tests/e2e (see README).
//
// "Maria" + "Santos" becomes "Maria.Santos", easy to read out over a counter.
// The server works it out from the account itself, so a weak password cannot
// simply be posted, and changing it at the next login is not optional.
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const bcrypt = require("bcrypt"); const jwt = require("jsonwebtoken"); const crypto = require("crypto");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };

const api = "http://localhost:4000/api";
const adminName = "zz.audit.reseter";
const target = "zz.audit.maria";
let adminId = null; let targetId = null; let browser = null;
try {
  const info = await fetch(`${api}/auth/privacy`).then((r) => r.json());
  const make = async (username, first, last, role, password) => {
    await db.query("DELETE FROM users WHERE username = ?", [username]);
    const [row] = await db.query(
      "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, ?, 'active')",
      [first, last, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(password, 10), role]
    );
    await db.query(
      "INSERT INTO user_profiles (user_id, must_change_password, privacy_version, privacy_accepted_at, lrn) VALUES (?, 0, ?, NOW(), ?)",
      [row.insertId, info.data.version, role === "student" ? "136512090555" : null]
    );
    return row.insertId;
  };
  adminId = await make(adminName, "Audit", "Reseter", "admin", "Audit!Reset2026xy");
  targetId = await make(target, "Maria", "Santos", "student", "Audit!Before2026x");

  const jti = crypto.randomUUID();
  await db.query("UPDATE user_profiles SET current_session_jti = ? WHERE user_id = ?", [jti, adminId]);
  const token = jwt.sign({ user_id: adminId, username: adminName, email: `${adminName}@srtvhs.edu.ph`, role: "admin" }, process.env.JWT_SECRET, { expiresIn: "1d", jwtid: jti });
  const call = (path, body) =>
    fetch(api + path, { method: "POST", headers: { Cookie: `traiski_token=${token}`, "X-Requested-With": "TraiSki", "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));

  // ------------------------------------------------- the server builds it
  const reset = await call(`/users/${targetId}/reset-password`, { from_name: true });
  check("the reset is accepted", reset.status === 200, JSON.stringify(reset.json?.message));

  const login = (password) =>
    fetch(`${api}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki" }, body: JSON.stringify({ username: target, password }) })
      .then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));

  const asName = await login("Maria.Santos");
  check('the new password is "Maria.Santos"', asName.status === 200, `${asName.status} ${JSON.stringify(asName.json?.message)}`);
  check("the old password no longer works", (await login("Audit!Before2026x")).status === 401);

  // It must be changed at the next login, whatever the page asked for.
  const [[profile]] = await db.query("SELECT must_change_password FROM user_profiles WHERE user_id = ?", [targetId]);
  check("they must choose a new password at the next login", profile.must_change_password === 1);
  check("the login says so", asName.json?.data?.user?.mustChangePassword === true || asName.json?.data?.step === "password", JSON.stringify(asName.json?.data?.step));

  // Asking for it without the flag cannot post a weak password.
  const weak = await call(`/users/${targetId}/reset-password`, { new_password: "maria", must_change_password: true });
  check("a weak password typed by hand is still refused", weak.status === 400 && /Password requires/.test(weak.json.message), JSON.stringify(weak.json?.message));

  // A name too short is padded from the account's own LRN.
  await db.query("UPDATE users SET first_name = 'Jo', last_name = 'Yu' WHERE user_id = ?", [targetId]);
  await call(`/users/${targetId}/reset-password`, { from_name: true });
  const short = await login("Jo.Yu136512090555");
  check("a short name is filled out with their LRN", short.status === 200, `${short.status} ${JSON.stringify(short.json?.message)}`);
  await db.query("UPDATE users SET first_name = 'Maria', last_name = 'Santos' WHERE user_id = ?", [targetId]);

  // ------------------------------------------------- what the admin sees
  browser = await chromium.launch();
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
  await context.addCookies([
    { name: "traiski_token", value: token, domain: "localhost", path: "/" },
    { name: "traiski_session", value: "1", domain: "localhost", path: "/" },
  ]);
  await context.addInitScript(([n, id]) => {
    localStorage.setItem("user", JSON.stringify({ user_id: id, username: n, email: `${n}@srtvhs.edu.ph`, role: "admin", pendingStep: null }));
    localStorage.setItem("traiski-remember", "1");
  }, [adminName, adminId]);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://localhost:5173/user-management", { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  await page.locator('input[type="search"], input[placeholder*="Search" i]').first().fill("Maria Santos");
  await page.waitForTimeout(1500);
  await page.locator('button[aria-label^="Reset password"]').first().click();
  await page.waitForTimeout(1500);

  const body = await page.locator("body").innerText();
  check("the dialog shows their name as the password", body.includes("Maria.Santos"), (body.match(/Maria\.\S*/) ?? ["(not shown)"])[0]);
  const box = await page.locator('input[type="checkbox"]').first();
  check("changing it at the next login is ticked", await box.isChecked());
  check("and cannot be unticked for a name password", await box.isDisabled());
  check('a random one can still be chosen', (await page.locator('button:has-text("Use a random one")').count()) === 1);

  await page.locator('button:has-text("Use a random one")').click();
  await page.waitForTimeout(600);
  const after = await page.locator("body").innerText();
  check("choosing a random one replaces the name", !after.includes("Maria.Santos"), (after.match(/Temporary password\s*\n?\s*(\S+)/) ?? ["?"])[0]);
  check("and the tick can be changed again", !(await page.locator('input[type="checkbox"]').first().isDisabled()));

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  if (browser) await browser.close();
  for (const id of [adminId, targetId]) {
    if (!id) continue;
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [id]);
    await db.query("DELETE FROM users WHERE user_id = ?", [id]);
  }
  console.log(`${pass}/${total} passed; removed the test accounts`);
  await db.end();
}
