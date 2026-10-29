// Browser test: admin optional authenticator. Run from tests/e2e (see README).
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
const pw = "Exempt!UiPass2026";
const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'ExUi', 'zz.audit.exui@srtvhs.edu.ph', 'zz.audit.exui', ?, 'admin', 'active')", [await bcrypt.hash(pw, 10)]);
const uid = r.insertId;
await db.query("INSERT INTO user_profiles (user_id, must_change_password) VALUES (?, 0)", [uid]);
const b = await chromium.launch(); const errors = [];
await agreeToPrivacy(db);
try {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.exui"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  const body = await p.locator("body").innerText();
  check("admin: portal opens with the password only", await p.locator("aside").first().isVisible() && !/Link an authenticator app|Enter your login code/.test(body));
  // User Management: the filter leaves admins out
  await p.getByRole("button", { name: /User Management/ }).first().click(); await p.waitForTimeout(1500);
  await p.locator("select[aria-label=Authenticator]").selectOption("Authenticator not set up"); await p.waitForTimeout(600);
  await p.locator("select").filter({ hasText: "All roles" }).selectOption("Admin"); await p.waitForTimeout(600);
  const admins = await p.locator("tbody tr, [data-row], main li").filter({ hasText: "@srtvhs" }).count();
  const shown = await p.locator("main").innerText();
  check("role Admin + 'Authenticator not set up': no accounts", admins === 0 && !/zz\.audit\.exui/.test(shown), String(admins));
  await p.screenshot({ path: "exempt-filter.png" });
  // header menu: optional authenticator
  await p.locator("header button[aria-expanded]").last().click(); await p.waitForTimeout(400);
  await p.getByRole("button", { name: "Authenticator app" }).click(); await p.waitForTimeout(800);
  const dialog = await p.locator("body").innerText();
  check("menu 'Authenticator app': card with 'Optional. Not required at login.'", /Optional\. Not required at login\./.test(dialog) && /Not linked\./.test(dialog));
  await p.getByRole("button", { name: "Set up" }).click(); await p.waitForTimeout(1200);
  check("'Set up' opens the linking steps above it", await p.getByRole("button", { name: /Can't scan/ }).isVisible().catch(() => false));
  await p.emulateMedia({ colorScheme: "dark" }); await p.waitForTimeout(300);
  await p.screenshot({ path: "exempt-authenticator-dark.png" });
  await ctx.close();
} finally {
  for (const t of ["school_mail", "sign_in_challenges", "notifications", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id = ?`, [uid]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id = ?", [uid]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id = ? OR target LIKE '%zz.audit.exui%')", [startedAt, uid]);
  console.log(`${pass}/${total} passed; removed the test account and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
