// Browser test: three quarters (1st, 2nd, 3rd Quarter) set by an admin, and
// teacher pages opening on today's quarter. Run from tests/e2e (see README).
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
const pw = "Periods!Check2026";
const quarters = ["1st Quarter", "2nd Quarter", "3rd Quarter"];
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null), cookie: r.headers.get("set-cookie")?.split(";")[0] }));
const make = async (username, first, last, role) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, ?, 'active')", [first, last, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, 0, 0)", [r.insertId]);
  return r.insertId;
};
const [savedPeriods] = await db.query("SELECT period_id, name, sort_order, active, starts_on, ends_on FROM grading_periods");
const [[t]] = await db.query("SELECT user_id FROM users WHERE username = 'teacher456'");
const [[before]] = await db.query("SELECT current_session_jti j, privacy_version v, privacy_accepted_at a FROM user_profiles WHERE user_id = ?", [t.user_id]);
const admin = await make("zz.audit.gpadmin", "Audit", "Periodadmin", "admin");
const student = await make("zz.audit.gpstudent", "Audit", "Periodstudent", "student");
const ids = [admin, student];
await agreeToPrivacy(db);
const privacy = await fetch("http://localhost:4000/api/auth/privacy").then((response) => response.json());
await db.query("UPDATE user_profiles SET privacy_version = ?, privacy_accepted_at = NOW() WHERE user_id = ?", [privacy.data.version, t.user_id]);
await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'off') ON DUPLICATE KEY UPDATE setting_value = 'off'");
const day = (offset) => new Date(Date.now() + offset * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
const b = await chromium.launch(); const errors = [];
try {
  // The data: nothing left under the old periods.
  const [old] = await db.query(`SELECT 'modules' t, COUNT(*) n FROM modules WHERE grading_period NOT IN (?)
                                UNION ALL SELECT 'assignments', COUNT(*) FROM assignments WHERE grading_period NOT IN (?)
                                UNION ALL SELECT 'hidden terms', COUNT(*) FROM class_hidden_terms WHERE grading_period NOT IN (?)`, [quarters, quarters, quarters]);
  check("modules, assignments and hidden terms all use the three quarters", old.every((row) => Number(row.n) === 0), JSON.stringify(old));

  const a = await call("POST", "/auth/login", { username: "zz.audit.gpadmin", password: pw });
  const s = await call("POST", "/auth/login", { username: "zz.audit.gpstudent", password: pw });
  const list = await call("GET", "/grading-periods", null, s.cookie);
  check("GET /grading-periods: 1st, 2nd, 3rd Quarter", JSON.stringify(list.json.data.periods.map((x) => x.name)) === JSON.stringify(quarters), JSON.stringify(list.json.data));
  check("no dates: the current period is the 1st Quarter", list.json.data.current === "1st Quarter");
  const studentSave = await call("PUT", "/admin/grading-periods", { periods: [] }, s.cookie);
  check("a student can't change the periods", studentSave.status === 403);
  const rows = (await call("GET", "/admin/grading-periods", null, a.cookie)).json.data;
  const body = (changes) => ({ periods: rows.map((row, index) => ({ period_id: row.period_id, name: row.name, active: true, starts_on: null, ends_on: null, ...(changes[index] ?? {}) })) });
  const overlap = await call("PUT", "/admin/grading-periods", body({ 0: { starts_on: day(-10), ends_on: day(5) }, 1: { starts_on: day(0), ends_on: day(20) } }), a.cookie);
  check("overlapping dates refused", overlap.status === 400 && /dates overlap/.test(overlap.json.message), overlap.json?.message);
  const none = await call("PUT", "/admin/grading-periods", body({ 0: { active: false }, 1: { active: false }, 2: { active: false } }), a.cookie);
  check("all inactive refused: 'At least 1 grading period must be active.'", none.json?.message === "At least 1 grading period must be active.");
  const oneDate = await call("PUT", "/admin/grading-periods", body({ 0: { starts_on: day(0) } }), a.cookie);
  check("a start without an end refused", oneDate.status === 400 && /both dates are required/.test(oneDate.json.message), oneDate.json?.message);

  // Rename: modules and assignments follow; then back.
  const [[count3]] = await db.query("SELECT (SELECT COUNT(*) FROM modules WHERE grading_period = '3rd Quarter') m, (SELECT COUNT(*) FROM assignments WHERE grading_period = '3rd Quarter') a");
  const renamed = await call("PUT", "/admin/grading-periods", body({ 2: { name: "Third Term" } }), a.cookie);
  const [[moved]] = await db.query("SELECT (SELECT COUNT(*) FROM modules WHERE grading_period = 'Third Term') m, (SELECT COUNT(*) FROM assignments WHERE grading_period = 'Third Term') a");
  check("rename: modules and assignments move to the new name", renamed.status === 200 && moved.m === count3.m && moved.a === count3.a, `${JSON.stringify(count3)} -> ${JSON.stringify(moved)}`);
  await call("PUT", "/admin/grading-periods", body({}), a.cookie);
  const [[back]] = await db.query("SELECT COUNT(*) n FROM modules WHERE grading_period = '3rd Quarter'");
  check("renamed back", back.n === count3.m);

  // Today inside the 2nd Quarter: the teacher pages open on it.
  const dated = await call("PUT", "/admin/grading-periods", body({ 0: { starts_on: day(-60), ends_on: day(-31) }, 1: { starts_on: day(-30), ends_on: day(30) }, 2: { starts_on: day(31), ends_on: day(90) } }), a.cookie);
  check("dates saved: 'Grading periods saved.'", dated.json?.message === "Grading periods saved.", dated.json?.message);
  check("current period follows the dates: 2nd Quarter", (await call("GET", "/grading-periods", null, s.cookie)).json.data.current === "2nd Quarter");

  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("teacher456"); await p.locator("input[type=password]").fill("Srtvhs@2026");
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(4000);
  const periodSelect = () => p.locator("main select").filter({ has: p.locator("option", { hasText: "1st Quarter" }) }).first();
  for (const page of ["Gradebook", "Mastery", "Modules"]) {
    await p.locator("aside").getByRole("button", { name: page, exact: true }).click(); await p.waitForTimeout(2000);
    const options = await periodSelect().locator("option").allInnerTexts();
    check(`${page}: opens on the 2nd Quarter`, await periodSelect().inputValue() === "2nd Quarter");
    check(`${page}: periods are the three quarters`, JSON.stringify(options.filter((x) => x !== "All periods")) === JSON.stringify(quarters), options.join(", "));
  }
  const text = await p.locator("main").innerText();
  check("Modules: no old period names", !/Prelim|Midterm|Pre-final|Final\b|4th Quarter/.test(text));
  await p.screenshot({ path: "screenshots/grading-periods-modules.png" });
  await ctx.close();

  // The admin page.
  const ctx2 = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p2 = await ctx2.newPage(); p2.on("pageerror", (e) => errors.push(e.message));
  await p2.goto("http://localhost:5173/"); await p2.waitForTimeout(1200);
  await p2.getByLabel(/Email or username/i).fill("zz.audit.gpadmin"); await p2.locator("input[type=password]").fill(pw);
  await p2.getByRole("button", { name: "Log in", exact: true }).click(); await p2.waitForTimeout(3500);
  await p2.locator("aside").getByRole("button", { name: "Grading Periods", exact: true }).click(); await p2.waitForTimeout(1500);
  const names = await p2.locator("main input:not([type=date]):not([type=checkbox])").evaluateAll((inputs) => inputs.map((input) => input.value));
  check("Grading Periods page: the three quarters in order", JSON.stringify(names) === JSON.stringify(quarters), names.join(", "));
  check("the 2nd Quarter is marked Current", /2nd Quarter|Current/.test(await p2.locator("main").innerText()) && await p2.locator("main label", { hasText: "Current" }).locator("input").inputValue() === "2nd Quarter");
  await p2.getByRole("button", { name: "Move 3rd Quarter up" }).click();
  await p2.getByRole("button", { name: "Save grading periods" }).click(); await p2.waitForTimeout(1200);
  const [order] = await db.query("SELECT name FROM grading_periods WHERE active = 1 ORDER BY sort_order");
  check("reorder saved from the page", order.map((x) => x.name).join(",") === "1st Quarter,3rd Quarter,2nd Quarter" && /Grading periods saved\./.test(await p2.locator("main").innerText()));
  await p2.screenshot({ path: "screenshots/grading-periods-admin.png" });
  await ctx2.close();
} finally {
  for (const row of savedPeriods) await db.query("UPDATE grading_periods SET name = CONCAT('~', period_id) WHERE period_id = ?", [row.period_id]);
  for (const row of savedPeriods) await db.query("UPDATE grading_periods SET name = ?, sort_order = ?, active = ?, starts_on = ?, ends_on = ? WHERE period_id = ?", [row.name, row.sort_order, row.active, row.starts_on, row.ends_on, row.period_id]);
  await db.query("DELETE FROM grading_periods WHERE period_id NOT IN (?)", [savedPeriods.map((row) => row.period_id)]);
  // The server's copy of the list, back to the saved one.
  const a = await call("POST", "/auth/login", { username: "zz.audit.gpadmin", password: pw }).catch(() => null);
  if (a?.cookie) await call("GET", "/admin/grading-periods", null, a.cookie);
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const table of ["school_mail", "sign_in_challenges", "user_sessions", "login_events", "notifications", "user_profiles"]) await db.query(`DELETE FROM ${table} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.gp%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  await db.query("DELETE FROM school_mail WHERE user_id = ? AND created_at >= ?", [t.user_id, startedAt]);
  await db.query("DELETE FROM login_events WHERE created_at >= ? AND user_id = ?", [startedAt, t.user_id]);
  await db.query("DELETE FROM user_sessions WHERE created_at >= ? AND user_id = ?", [startedAt, t.user_id]);
  await db.query("UPDATE user_profiles SET current_session_jti = ?, privacy_version = ?, privacy_accepted_at = ? WHERE user_id = ?", [before.j, before.v, before.a, t.user_id]);
  await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND actor_id IN (?)", [startedAt, [...ids, t.user_id]]);
  console.log(`${pass}/${total} passed; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
