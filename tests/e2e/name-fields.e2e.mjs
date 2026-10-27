// Browser test: name fields. Run from tests/e2e (see README).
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
const pw = "Names!Check2026xy";
const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Names', 'zz.audit.names@srtvhs.edu.ph', 'zz.audit.names', ?, 'admin', 'active')", [await bcrypt.hash(pw, 10)]);
const uid = r.insertId;
await db.query("INSERT INTO user_profiles (user_id, must_change_password) VALUES (?, 0)", [uid]);
const b = await chromium.launch(); const errors = [];
await agreeToPrivacy(db);
try {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.names"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  await p.locator("aside").getByRole("button", { name: "User Management", exact: true }).click(); await p.waitForTimeout(1500);
  await p.getByRole("button", { name: /Add account/ }).click(); await p.waitForTimeout(800);
  const guardian = p.locator("#account-guardianName");
  await guardian.pressSequentially("13221332");
  check("typing only numbers: nothing appears", await guardian.inputValue() === "", await guardian.inputValue());
  await guardian.pressSequentially("Maria2 Dela Cruz!");
  check("numbers and symbols are skipped: 'Maria Dela Cruz'", await guardian.inputValue() === "Maria Dela Cruz", await guardian.inputValue());
  await guardian.fill(""); await guardian.fill("Ma. Niña O'Neil-Sto. Tomas 123");
  check("pasting: letters and ñ stay; periods, apostrophes, hyphens and numbers go", await guardian.inputValue() === "Ma Niña ONeilSto Tomas ", await guardian.inputValue());
  const first = p.locator("#account-firstName"), last = p.locator("#account-lastName");
  await first.pressSequentially("Jake7"); await last.pressSequentially("Dela Cruz9#");
  check("first and last name skip numbers too", await first.inputValue() === "Jake" && await last.inputValue() === "Dela Cruz", `${await first.inputValue()} | ${await last.inputValue()}`);
  await guardian.blur(); await p.waitForTimeout(200);
  check("no 'Invalid name.' for the guardian", !(await p.locator("#account-guardianName-error").isVisible().catch(() => false)));
  await p.screenshot({ path: "names.png" });
  await ctx.close();
} finally {
  for (const t of ["school_mail", "user_sessions", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id = ?`, [uid]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id = ?", [uid]);
  await db.query("DELETE FROM login_events WHERE user_id IS NULL AND created_at >= ? AND typed_username LIKE 'zz.audit.names%'", [startedAt]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id = ? OR target LIKE '%zz.audit.names%')", [startedAt, uid]);
  console.log(`${pass}/${total} passed; removed the test account and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
