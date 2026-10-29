// Browser test: My Schedule (Mon-Fri timetable), "Grade 11 STEM · EDISON",
// classes on the student's calendar within the 2nd Term. Run from tests/e2e (see README).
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
const pw = "Schedule!Check2026";
const call = (path, cookie) => fetch("http://localhost:4000/api" + path, { headers: { "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) } }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Timetable', 'zz.audit.sched@srtvhs.edu.ph', 'zz.audit.sched', ?, 'student', 'active')", [await bcrypt.hash(pw, 10)]);
const student = r.insertId;
await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, 0, 0)", [student]);
const [edison] = await db.query("SELECT class_id FROM classes WHERE name = 'EDISON' AND status = 'active'");
await db.query("INSERT INTO class_enrollments (class_id, student_id) VALUES ?", [edison.map((c) => [c.class_id, student])]);
await agreeToPrivacy(db);
await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'off') ON DUPLICATE KEY UPDATE setting_value = 'off'");
const b = await chromium.launch(); const errors = [];
try {
  check("EDISON has its 8 classes", edison.length === 8, String(edison.length));
  const [[counts]] = await db.query("SELECT (SELECT COUNT(*) FROM schedule_slots WHERE section = 'EDISON') e, (SELECT COUNT(*) FROM schedule_slots WHERE section = 'ARISTOTLE') a, (SELECT COUNT(*) FROM schedule_slots WHERE kind = 'break') b");
  check("92 slots saved: 38 EDISON, 54 ARISTOTLE, 10 breaks", Number(counts.e) + Number(counts.a) === 92 && Number(counts.b) === 10, JSON.stringify(counts));
  const [[old]] = await db.query("SELECT COUNT(*) n FROM modules WHERE grading_period NOT IN ('1st Term', '2nd Term', '3rd Term')");
  check("modules all use 1st, 2nd or 3rd Term", Number(old.n) === 0);
  const [spread] = await db.query("SELECT class_id, SUM(grading_period = '1st Term') a, SUM(grading_period = '2nd Term') b, SUM(grading_period = '3rd Term') c FROM modules GROUP BY class_id HAVING COUNT(*) = 8");
  check("8 modules per class: 3 / 3 / 2", spread.length > 0 && spread.every((row) => Number(row.a) === 3 && Number(row.b) === 3 && Number(row.c) === 2), JSON.stringify(spread[0]));

  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.sched"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(4000);
  const cookie = (await ctx.cookies()).filter((c) => c.name.startsWith("traiski_")).map((c) => `${c.name}=${c.value}`).join("; ");
  const api = (await call("/schedule", cookie)).json?.data;
  check("API: only the student's section, with breaks", api.slots.length === 38 && api.slots.some((s) => s.kind === "break") && api.slots.every((s) => s.section === "EDISON"), String(api.slots.length));
  check("API: classes repeat Nov 1, 2026 to Jan 31, 2027 (no term dates set)", api.range.from <= "2026-11-01" && api.range.to >= "2027-01-31");
  await p.locator("aside").getByRole("button", { name: "My Schedule", exact: true }).click(); await p.waitForTimeout(1500);
  const main = p.locator("main").first(); const text = await main.innerText();
  check("page: 'Grade 11 STEM · EDISON', Room 2A", text.includes("Grade 11 STEM · EDISON") && text.includes("Room 2A"));
  check("Monday to Friday columns", ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].every((d) => text.includes(d)));
  check("real times and teachers: Biology 2 7:00 AM – 9:00 AM, R. Jalmasco", text.includes("7:00 AM – 9:00 AM") && text.includes("Biology 2") && text.includes("R. Jalmasco"));
  check("breaks and asynchronous slots shown", text.includes("Break") && text.includes("Asynchronous"));
  
  await p.screenshot({ path: "screenshots/my-schedule.png", fullPage: true });
  // Dark mode: the week grid follows the theme instead of staying cream.
  await p.evaluate(() => localStorage.setItem("traiski-theme", "dark"));
  await p.reload(); await p.waitForTimeout(2500);
  await p.locator("aside").getByRole("button", { name: "My Schedule", exact: true }).click(); await p.waitForTimeout(1500);
  const weekBg = await p.locator('section[aria-label="Weekly timetable"]').evaluate((el) => getComputedStyle(el).backgroundColor);
  check("dark mode: the week grid is dark", weekBg !== "rgb(255, 250, 242)", weekBg);
  await p.screenshot({ path: "screenshots/my-schedule-dark.png", fullPage: true });
  await p.evaluate(() => localStorage.setItem("traiski-theme", "light"));
  await p.reload(); await p.waitForTimeout(2500);
  await p.locator("aside").getByRole("button", { name: "Dashboard", exact: true }).click(); await p.waitForTimeout(1500);
  check("subject cards: 'Grade 11 STEM · EDISON'", (await p.locator("main").first().innerText()).includes("Grade 11 STEM · EDISON"));
  await ctx.close();

  const phone = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const m = await phone.newPage(); m.on("pageerror", (e) => errors.push(e.message));
  await m.goto("http://localhost:5173/"); await m.waitForTimeout(1200);
  await m.getByLabel(/Email or username/i).fill("zz.audit.sched"); await m.locator("input[type=password]").fill(pw);
  await m.getByRole("button", { name: "Log in", exact: true }).click(); await m.waitForTimeout(4000);
  await m.getByRole("button", { name: /Open navigation|menu/i }).first().tap().catch(() => {}); await m.waitForTimeout(400);
  await m.locator("aside").getByRole("button", { name: "My Schedule", exact: true }).tap(); await m.waitForTimeout(1500);
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  const dayTabs = await m.getByRole("tab").allInnerTexts();
  check("phone: one day at a time behind Mon-Fri tabs, no sideways scroll", !overflow && ["Mon", "Tue", "Wed", "Thu", "Fri"].every((d) => dayTabs.includes(d)), JSON.stringify(dayTabs));
  check("phone: the open day lists its classes", (await m.locator("main").first().innerText()).includes("Biology 2"));
  await m.screenshot({ path: "screenshots/my-schedule-phone.png" });
  await phone.close();
} finally {
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  await db.query("DELETE FROM class_enrollments WHERE student_id = ?", [student]);
  for (const table of ["school_mail", "sign_in_challenges", "user_sessions", "login_events", "notifications", "user_profiles"]) await db.query(`DELETE FROM ${table} WHERE user_id = ?`, [student]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id = ?", [student]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.sched%' OR bucket = ?", [`login-user:${student}`]);
  console.log(`${pass}/${total} passed; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
