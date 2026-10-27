// Browser test: gradebook mastery labels. Run from tests/e2e (see README).
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };
const startedAt = new Date(Date.now() - 2000);
const [[t]] = await db.query("SELECT user_id FROM users WHERE username = 'teacher456'");
const [[before]] = await db.query("SELECT current_session_jti j, privacy_version v, privacy_accepted_at a FROM user_profiles WHERE user_id = ?", [t.user_id]);
// The demo teacher has agreed for this run; its own agreement is put back after.
const privacy = await fetch("http://localhost:4000/api/auth/privacy").then((response) => response.json());
await db.query("UPDATE user_profiles SET privacy_version = ?, privacy_accepted_at = NOW() WHERE user_id = ?", [privacy.data.version, t.user_id]);
await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'off') ON DUPLICATE KEY UPDATE setting_value = 'off'");
const b = await chromium.launch(); const errors = [];
try {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("teacher456"); await p.locator("input[type=password]").fill("Srtvhs@2026");
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(4000);
  await p.locator("aside").getByRole("button", { name: "Gradebook", exact: true }).click(); await p.waitForTimeout(2000);
  const g = await p.locator("main").innerText();
  check("Gradebook: 'Class average (all graded activities)'", g.includes("Class average (all graded activities)"));
  check("Gradebook: 'Based on 14 of 28 students with graded work'", /Based on \d+ of \d+ students with graded work/.test(g), (g.match(/Based on[^\n]*/) ?? [""])[0]);
  await p.getByRole("button", { name: /What class average/ }).hover(); await p.waitForTimeout(300);
  check("Gradebook: tooltip explains what's included", /missing work counts as 0/.test(await p.getByRole("tooltip").innerText()));
  await p.screenshot({ path: "label-gradebook.png" });
  await p.mouse.move(10, 10);
  await p.locator("aside").getByRole("button", { name: "Mastery", exact: true }).click(); await p.waitForTimeout(2000);
  const m = await p.locator("main").innerText();
  check("Mastery: 'Class mastery (competency-tagged activities only)'", m.includes("Class mastery (competency-tagged activities only)"));
  check("Mastery: coverage line", /Based on \d+ of \d+ students with graded work/.test(m), (m.match(/Based on[^\n·]*/) ?? [""])[0]);
  await p.getByRole("button", { name: "What class mastery includes" }).focus(); await p.waitForTimeout(300);
  check("Mastery: tooltip opens on keyboard focus", /averages the competencies/.test(await p.getByRole("tooltip").innerText()));
  await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  check("Escape closes the tooltip", await p.getByRole("tooltip").count() === 0);
  await p.screenshot({ path: "label-mastery.png" });
  await ctx.close();
} finally {
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  await db.query("DELETE FROM school_mail WHERE user_id = ? AND created_at >= ?", [t.user_id, startedAt]);
  await db.query("DELETE FROM login_events WHERE created_at >= ? AND user_id = ?", [startedAt, t.user_id]);
  await db.query("DELETE FROM user_sessions WHERE created_at >= ? AND user_id = ?", [startedAt, t.user_id]);
  await db.query("UPDATE user_profiles SET current_session_jti = ?, privacy_version = ?, privacy_accepted_at = ? WHERE user_id = ?", [before.j, before.v, before.a, t.user_id]);
  await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND actor_id = ?", [startedAt, t.user_id]);
  console.log(`${pass}/${total} passed; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
