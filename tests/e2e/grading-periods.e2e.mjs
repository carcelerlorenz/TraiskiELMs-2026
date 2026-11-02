// Browser test: the three terms (1st, 2nd, 3rd Term), always the same;
// the admin sets only their dates, and teacher pages open on today's term.
// Run from tests/e2e (see README).
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { agreeToPrivacy } from "./helpers.mjs";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const bcrypt = require("bcrypt");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT, dateStrings: true });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };
const startedAt = new Date(Date.now() - 2000);
const pw = "Periods!Check2026";
const terms = ["1st Term", "2nd Term", "3rd Term"];
// A term's end date through the page's own date picker (term: 0, 1 or 2).
const pickEnd = async (main, page, term, iso) => {
  const [year, month, day] = iso.split("-").map(Number);
  await main.locator('button[id$="-end"]').nth(term).click();
  const picker = page.locator('[role="dialog"][aria-label="Choose a date"]');
  await picker.locator('select[aria-label="Year"]').selectOption(String(year));
  await picker.locator('select[aria-label="Month"]').selectOption(String(month - 1));
  const label = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }).format(new Date(year, month - 1, day));
  await picker.locator(`button[aria-label="${label}"]`).click();
  await page.waitForTimeout(200);
};
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null), cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop() }));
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
// The date field shows "October 1, 2026" (components/DateField.jsx).
const shown = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "Asia/Manila" });
const b = await chromium.launch(); const errors = [];
try {
  const [old] = await db.query(`SELECT 'modules' t, COUNT(*) n FROM modules WHERE grading_period NOT IN (?)
                                UNION ALL SELECT 'assignments', COUNT(*) FROM assignments WHERE grading_period NOT IN (?)
                                UNION ALL SELECT 'hidden terms', COUNT(*) FROM class_hidden_terms WHERE grading_period NOT IN (?)`, [terms, terms, terms]);
  check("modules, assignments and hidden terms all use the three terms", old.every((row) => Number(row.n) === 0), JSON.stringify(old));

  const a = await call("POST", "/auth/login", { username: "zz.audit.gpadmin", password: pw });
  const s = await call("POST", "/auth/login", { username: "zz.audit.gpstudent", password: pw });
  const list = await call("GET", "/grading-periods", null, s.cookie);
  check("GET /grading-periods: 1st, 2nd, 3rd Term", JSON.stringify(list.json.data.periods.map((x) => x.name)) === JSON.stringify(terms));
  check("a student can't change the dates", (await call("PUT", "/admin/grading-periods", { periods: [] }, s.cookie)).status === 403);
  const rows = (await call("GET", "/admin/grading-periods", null, a.cookie)).json.data;
  const dates = [[day(-60), day(-31)], [day(-30), day(30)], [day(31), day(90)]];
  const body = (changes = {}, extra = []) => ({ periods: [...rows.map((row, index) => ({ period_id: row.period_id, starts_on: dates[index][0], ends_on: dates[index][1], ...(changes[index] ?? {}) })), ...extra] });
  const save = (payload) => call("PUT", "/admin/grading-periods", payload, a.cookie);

  // Only dates can change.
  const only = "Only the dates of the terms can be changed.";
  check("adding a period refused", (await save(body({}, [{ name: "4th Term", starts_on: day(91), ends_on: day(120) }]))).json?.message === only);
  check("removing a period refused", (await save({ periods: body().periods.slice(0, 2) })).json?.message === only);
  check("renaming refused", (await save(body({ 2: { name: "Third Term" } }))).json?.message === only);
  check("reordering refused", (await save(body({ 0: { sort_order: 3 } }))).json?.message === only);
  check("deactivating refused", (await save(body({ 1: { active: false } }))).json?.message === only);

  // Date rules.
  check("'Start and end dates are required.'", (await save(body({ 0: { ends_on: null } }))).json?.message === "Start and end dates are required.");
  check("'End date must be after start date.'", (await save(body({ 1: { starts_on: day(30), ends_on: day(-30) } }))).json?.message === "End date must be after start date.");
  const overlap = await save(body({ 0: { ends_on: day(0) } }));
  check("'Dates overlap with 2nd Term.' on the 1st Term", overlap.json?.message === "Dates overlap with 2nd Term." && overlap.json.period_id === rows[0].period_id, overlap.json?.message);
  const ok = await save(body());
  check("saved: 'Dates saved.'", ok.json?.message === "Dates saved.");
  check("current period follows the dates: 2nd Term", (await call("GET", "/grading-periods", null, s.cookie)).json.data.current === "2nd Term");
  const [[names]] = await db.query("SELECT GROUP_CONCAT(name ORDER BY sort_order) n, SUM(active) a FROM grading_periods");
  check("names, order and active unchanged", names.n === terms.join(",") && Number(names.a) === 3);

  // Teacher pages open on the 2nd Term.
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("teacher456"); await p.locator("input[type=password]").fill("Srtvhs@2026");
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(4000);
  const periodSelect = () => p.locator("main select").filter({ has: p.locator("option", { hasText: "1st Term" }) }).first();
  for (const page of ["Gradebook", "Mastery", "Modules"]) {
    await p.locator("aside").getByRole("button", { name: page, exact: true }).click(); await p.waitForTimeout(2000);
    const options = await periodSelect().locator("option").allInnerTexts();
    check(`${page}: opens on the 2nd Term, three terms listed`, await periodSelect().inputValue() === "2nd Term" && JSON.stringify(options.filter((x) => x !== "All periods")) === JSON.stringify(terms), options.join(", "));
  }
  check("Modules: no old period names", !/Prelim|Midterm|Pre-final|Final\b|4th Term/.test(await p.locator("main").first().innerText()));
  await ctx.close();

  // The admin page: three fixed rows, dates only.
  const ctx2 = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p2 = await ctx2.newPage(); p2.on("pageerror", (e) => errors.push(e.message));
  await p2.goto("http://localhost:5173/"); await p2.waitForTimeout(1200);
  await p2.getByLabel(/Email or username/i).fill("zz.audit.gpadmin"); await p2.locator("input[type=password]").fill(pw);
  await p2.getByRole("button", { name: "Log in", exact: true }).click(); await p2.waitForTimeout(3500);
  await p2.locator("aside").getByRole("button", { name: "Grading Periods", exact: true }).click(); await p2.waitForTimeout(1500);
  const main = p2.locator("main").first();
  const text = await main.innerText();
  check("description", text.includes("Set the start and end dates of each term. The current term opens by default in Modules, Gradebook, and Mastery."));
  check("three fixed names, no name fields", terms.every((q) => text.includes(q)) && await main.locator("input:not([type=date])").count() === 0);
  check("no Add period, arrows or Active", !/Add period|Active/.test(text) && await main.getByRole("button", { name: /Move/ }).count() === 0);
  check("statuses: Ended, Current, Upcoming", /1st Term\s*Ended/.test(text) && /2nd Term\s*Current/.test(text) && /3rd Term\s*Upcoming/.test(text));
  check(`dates shown like "${shown(dates[1][0])}"`, text.includes(shown(dates[1][0])) && text.includes(shown(dates[2][1])));
  // Overlap from the page: the message under the 1st Term.
  await pickEnd(main, p2, 0, dates[1][0]);
  await main.getByRole("button", { name: "Save dates" }).click(); await p2.waitForTimeout(400);
  check("overlap shows under its term", (await main.getByRole("alert").innerText()) === "Dates overlap with 2nd Term.");
  await p2.screenshot({ path: "screenshots/grading-periods-overlap.png" });
  await pickEnd(main, p2, 0, dates[0][1]);
  await main.getByRole("button", { name: "Save dates" }).click(); await p2.waitForTimeout(1200);
  check("'Dates saved.'", /Dates saved\./.test(await main.innerText()));
  await p2.screenshot({ path: "screenshots/grading-periods-admin.png" });
  await ctx2.close();
} finally {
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
