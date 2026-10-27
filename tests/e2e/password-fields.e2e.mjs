// Browser test: password fields (one eye that stays put) and the Super Admin on the normal login. Run from tests/e2e (see README).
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
const pw = "Fields!Check2026xy";
const call = (method, path, body) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki" }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Fieldowner', 'zz.audit.fieldowner@srtvhs.edu.ph', 'zz.audit.fieldowner', ?, 'admin', 'active')", [await bcrypt.hash(pw, 10)]);
const owner = r.insertId;
await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, 1, 0)", [owner]);
await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.field%'");
await agreeToPrivacy(db);
const b = await chromium.launch(); const errors = [];
// The eye button next to a password input: same place before and after a click,
// centered on the input, and only one per field.
const eyeCheck = async (p, label, input, button) => {
  const before = await button.boundingBox();
  await button.click(); await p.waitForTimeout(200);
  const after = await button.boundingBox();
  const field = await input.boundingBox();
  const centered = Math.abs((after.y + after.height / 2) - (field.y + field.height / 2)) < 2;
  check(`${label}: the eye stays put when clicked and is centered on the field`, Math.abs(before.x - after.x) < 1 && Math.abs(before.y - after.y) < 1 && centered, JSON.stringify({ before: [before.x, before.y], after: [after.x, after.y], field: [field.y, field.height] }));
  check(`${label}: the field shows the password after the click`, await input.getAttribute("type") === "text");
};
try {
  // D2: the server
  const right = await call("POST", "/auth/login", { username: "zz.audit.fieldowner", password: pw });
  check("Super Admin's right password on the normal login: no message", right.status === 401 && right.json.code === "NO_MESSAGE" && !right.json.message, JSON.stringify(right.json));
  const wrong = await call("POST", "/auth/login", { username: "zz.audit.fieldowner", password: "Wrong!Pass2026xy" });
  check("wrong password still: 'Incorrect username or password.'", wrong.status === 401 && wrong.json.message === "Incorrect username or password.");
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.field%' OR bucket = ?", [`login-user:${owner}`]);

  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  // D2: the page
  await p.getByLabel(/Email or username/i).fill("zz.audit.fieldowner"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(1500);
  const body = await p.locator("body").innerText();
  check("page: no red message, password cleared, still on the login page", !/Incorrect username or password/.test(body) && await p.locator("#login-password, input[type=password]").first().inputValue() === "" && await p.getByRole("button", { name: "Log in", exact: true }).isVisible());
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.field%' OR bucket = ?", [`login-user:${owner}`]);
  // D1: login page
  await p.locator("input[type=password]").fill("Something1!");
  const loginInput = p.locator("input[autocomplete=current-password]").first();
  await eyeCheck(p, "login page", loginInput, p.locator("button[aria-label$=' password']").first());
  check("login page: one eye button", await p.locator("button[aria-label='Hide password']").count() === 1);
  // D1: owner pop-up
  await p.reload(); await p.waitForTimeout(1200);
  const spots = p.locator("section span[aria-hidden=true].z-10");
  for (const i of [0, 1, 2, 0, 1, 2]) { await spots.nth(i).click(); await p.waitForTimeout(120); }
  const dialog = p.getByRole("dialog", { name: "System owner login" });
  await dialog.locator("#owner-password").fill("Something1!");
  await eyeCheck(p, "owner pop-up", dialog.locator("#owner-password"), dialog.locator("button[aria-label$=' password']"));
  await p.screenshot({ path: "owner-eye.png" });
  await ctx.close();
} finally {
  for (const t of ["school_mail", "user_sessions", "login_events", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id = ?`, [owner]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id = ?", [owner]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.field%' OR bucket = ?", [`login-user:${owner}`]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id = ? OR target LIKE '%zz.audit.field%' OR target LIKE '%Fieldowner%')", [startedAt, owner]);
  console.log(`${pass}/${total} passed; removed the test account and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
