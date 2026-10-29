// Browser test: User Management "Archive" (not Deactivate): confirmation,
// messages, the Status filter, Archived badge, login message and Audit Logs.
// Run from tests/e2e (see README).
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
const pw = "Archive!Accounts2026";
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
const make = async (username, first, last, role) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, ?, 'active')", [first, last, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, 0, 0)", [r.insertId]);
  return r.insertId;
};
const admin = await make("zz.audit.uaadmin", "Audit", "Accountadmin", "admin");
const student = await make("zz.audit.uastudent", "Haze", "Michael", "student");
const ids = [admin, student];
await agreeToPrivacy(db);
await giveRestorePins(db, bcrypt);
await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'off') ON DUPLICATE KEY UPDATE setting_value = 'off'");
const b = await chromium.launch(); const errors = [];
try {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.uaadmin"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  await p.locator("aside").getByRole("button", { name: "User Management", exact: true }).click(); await p.waitForTimeout(1500);
  const main = p.locator("main").first();
  check("description", (await main.innerText()).includes("Search, review, create, and archive student and teacher accounts. Archived accounts can be restored."));
  check("Status filter: All accounts / Active / Archived", JSON.stringify(await p.getByLabel("Status", { exact: true }).locator("option").allInnerTexts()) === JSON.stringify(["All accounts", "Active", "Archived"]));
  await p.getByPlaceholder("Search name, ID, email, or class").fill("zz.audit.uastudent"); await p.waitForTimeout(300);
  const row = main.locator("article", { hasText: "zz.audit.uastudent" });
  check("'Archive' button, no 'Deactivate'", await row.getByRole("button", { name: "Archive", exact: true }).count() === 1 && !/Deactivate/.test(await main.innerText()));
  await row.getByRole("button", { name: "Archive", exact: true }).click(); await p.waitForTimeout(300);
  const dialog = p.getByRole("alertdialog");
  const text = await dialog.innerText();
  check("confirmation: 'Archive Haze Michael's account?' + body + Archive/Cancel", text.includes("Archive Haze Michael's account?") && text.includes("This user can't log in until the account is restored. Records are kept.") && await dialog.getByRole("button", { name: "Archive", exact: true }).count() === 1 && await dialog.getByRole("button", { name: "Cancel" }).count() === 1);
  await dialog.getByRole("button", { name: "Archive", exact: true }).click(); await p.waitForTimeout(1500);
  check("'Haze Michael's account was archived.' with View archived", (await main.innerText()).includes("Haze Michael's account was archived.") && await main.getByRole("button", { name: "View archived" }).count() === 1);
  check("archived account leaves the Active list", await main.locator("article", { hasText: "zz.audit.uastudent" }).count() === 0);
  await p.getByLabel("Status", { exact: true }).selectOption("Archived"); await p.waitForTimeout(300);
  const archivedRow = main.locator("article", { hasText: "zz.audit.uastudent" });
  check("Archived filter: badge 'Archived' and a Restore button", /Archived/.test(await archivedRow.innerText()) && !/Inactive/.test(await archivedRow.innerText()) && await archivedRow.getByRole("button", { name: "Restore", exact: true }).count() === 1);
  const login = await call("POST", "/auth/login", { username: "zz.audit.uastudent", password: pw });
  check("login: 'Account archived. Contact your school administrator.'", login.status === 403 && login.json?.message === "Account archived. Contact your school administrator.", login.json?.message);
  await main.getByRole("button", { name: "View archived" }).click(); await p.waitForTimeout(1500);
  check("View archived opens Archived Accounts", /Archived Accounts/.test(await main.innerText()) && /Haze Michael/.test(await main.innerText()));
  await main.locator("div.flex", { hasText: "zz.audit.uastudent" }).getByRole("button", { name: "Restore" }).first().click(); await p.waitForTimeout(300);
  check("restore asks for the PIN: 'Restore Haze Michael's account?'", (await p.getByRole("dialog").innerText()).includes("Restore Haze Michael's account?") && (await p.locator("#restore-pin").count()) === 1);
  await restoreWithPin(p); await p.waitForTimeout(1500);
  check("'Haze Michael's account was restored.'", (await main.innerText()).includes("Haze Michael's account was restored."));
  const [logs] = await db.query("SELECT action FROM activity_logs WHERE created_at >= ? AND actor_id = ?", [startedAt, admin]);
  const actions = logs.map((l) => l.action);
  check("Audit Logs: 'Account archived' and 'Account restored', no 'deactivated'", actions.includes("Account archived") && actions.includes("Account restored") && !actions.some((a) => /deactivat/i.test(a)), actions.join(", "));
  await ctx.close();
} finally {
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const table of ["school_mail", "sign_in_challenges", "user_sessions", "login_events", "notifications", "user_profiles"]) await db.query(`DELETE FROM ${table} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.ua%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%Haze Michael%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
