// Browser test: school mail filters. Run from tests/e2e (see README).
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
const pw = "Mail!Filter2026xy";
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop(), json: await r.json().catch(() => null) }));
const make = async (username) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Mail', 'Filter', ?, ?, ?, 'admin', 'active')", [`${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10)]);
  await db.query("INSERT INTO user_profiles (user_id, must_change_password) VALUES (?, 0)", [r.insertId]);
  return r.insertId;
};
const uid = await make("zz.audit.mailf");
const other = await make("zz.audit.mailother");
const ids = [uid, other];
const put = (category, subject, body, daysAgo, read) => db.query(
  "INSERT INTO school_mail (user_id, to_address, category, subject, body, created_at, read_at) VALUES (?, 'zz.audit.mailf@srtvhs.edu.ph', ?, ?, ?, NOW() - INTERVAL ? DAY, ?)",
  [uid, category, subject, body, daysAgo, read ? new Date() : null]);
const openSchoolMail = async (page) => {
  await page.getByRole("button", { name: /^School Mail/ }).click(); await page.waitForTimeout(500);
  await page.getByRole("button", { name: /See all school mail/ }).click();
};
const b = await chromium.launch(); const errors = [];
await agreeToPrivacy(db);
try {
  // the user's mail: categories, ages, read and unread
  await put("welcome", "Welcome to TraiSki", "Your school account is ready.", 40, true);
  await put("login", "New login: Desktop · Chrome on Windows, Oct 20.", "A new login to your account.", 6, false);
  await put("login", "Account locked for 5 minutes.", "Too many wrong passwords.", 2, true);
  await put("password", "Password reset by administrator.", "A school administrator reset your password.", 12, false);
  await put("account", "Mobile number changed.", "The mobile number on your account was changed to +63 ••• ••• 0372.", 0, false);
  const [o] = await db.query("INSERT INTO school_mail (user_id, to_address, category, subject, body) VALUES (?, 'x', 'account', 'Other person', 'secret')", [other]);

  // new messages get their category when created: a password change
  const l = await call("POST", "/auth/login", { username: "zz.audit.mailf", password: pw });
  await call("POST", "/auth/change-password", { current_password: pw, new_password: "Mail!Filter2026zz" }, l.cookie);
  const [[made]] = await db.query("SELECT category FROM school_mail WHERE user_id = ? AND subject = 'Your password was changed.'", [uid]);
  check("a new notice gets its category (password)", made?.category === "password", JSON.stringify(made));
  const pw2 = "Mail!Filter2026zz";
  const l2 = await call("POST", "/auth/login", { username: "zz.audit.mailf", password: pw2 });
  const list = await call("GET", "/school-mail", null, l2.cookie);
  check("list has categories", list.json.data.mail.every((m) => m.category));
  const theirs = await call("PATCH", `/school-mail/${o.insertId}/read`, { read: true }, l2.cookie);
  check("cannot mark another person's message", theirs.status === 404);

  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.mailf"); await p.locator("input[type=password]").fill(pw2);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  // notices made during this test (new logins, the password change): out
  await db.query("DELETE FROM school_mail WHERE user_id = ? AND created_at >= ? AND (subject LIKE 'New login:%Oct 27%' OR subject LIKE 'New login: %, 20__, %' OR subject = 'Your password was changed.') AND subject <> 'New login: Desktop · Chrome on Windows, Oct 20.'", [uid, startedAt]);
  await p.reload(); await p.waitForTimeout(3000);
  const badge = async () => (await p.getByRole("button", { name: /^School Mail/ }).innerText()).replace(/\D/g, "");
  await openSchoolMail(p); await p.waitForTimeout(1500);
  const count = async () => (await p.locator("p[aria-live=polite]").innerText()).trim();
  const body = () => p.locator("main").innerText();
  check("5 messages, '3 unread', badge 3", (await count()) === "5 messages" && await p.getByRole("button", { name: "3 unread", exact: true }).isVisible() && (await badge()) === "3", `${await count()} badge ${await badge()}`);
  await p.getByRole("button", { name: "3 unread", exact: true }).click(); await p.waitForTimeout(300);
  check("click '3 unread': unread only, highlighted with x", (await count()) === "3 messages" && await p.getByRole("button", { name: "Show all messages" }).isVisible() && await p.getByRole("tab", { name: "Unread", exact: true }).getAttribute("aria-selected") === "true");
  await p.getByLabel("Category").selectOption("login"); await p.getByLabel("Date").selectOption("7"); await p.waitForTimeout(300);
  check("Unread + Login alerts + Last 7 days: 1 message", (await count()) === "1 message" && /New login: Desktop/.test(await body()));
  // keeps filters while a message is opened
  await p.getByRole("button", { name: /New login: Desktop/ }).first().click(); await p.waitForTimeout(1200);
  check("opening a message keeps the filters; badge drops to 2", await p.getByLabel("Category").inputValue() === "login" && (await badge()) === "2");
  await p.getByRole("button", { name: "Show all messages" }).click().catch(() => {}); await p.waitForTimeout(300);
  await p.getByLabel("Category").selectOption("all"); await p.getByLabel("Date").selectOption("any");
  await p.getByLabel("Search messages").fill("+63"); await p.waitForTimeout(300);
  check("search covers the message text", (await count()) === "1 message" && /Mobile number changed/.test(await body()));
  await p.getByLabel("Search messages").fill("nothing like this"); await p.waitForTimeout(300);
  check("empty: 'No messages.' with Clear filters", /No messages\./.test(await body()) && await p.getByRole("button", { name: "Clear filters" }).isVisible());
  await p.getByRole("button", { name: "Clear filters" }).click(); await p.waitForTimeout(300);
  check("Clear filters: all 5 back", (await count()) === "5 messages");
  await p.getByLabel("Date").selectOption("today"); await p.waitForTimeout(300);
  check("Today", (await count()) === "1 message", await count());
  await p.getByLabel("Date").selectOption("any"); await p.getByRole("tab", { name: "Read", exact: true }).click(); await p.waitForTimeout(300);
  check("Read tab", (await count()) === "3 messages", await count());
  await p.getByRole("tab", { name: "All", exact: true }).click();
  // the small menu
  await p.getByRole("button", { name: "More for Welcome to TraiSki" }).click();
  await p.getByRole("menuitem", { name: "Mark as unread" }).click(); await p.waitForTimeout(1200);
  check("menu: Mark as unread; '3 unread', badge 3", (await badge()) === "3" && await p.getByRole("button", { name: "3 unread", exact: true }).isVisible(), await badge());
  await p.getByRole("button", { name: "Mark all as read" }).click(); await p.waitForTimeout(1500);
  check("Mark all as read: 'All read' (not clickable), button gone, badge cleared", /All read/.test(await body()) && await p.getByRole("button", { name: "All read", exact: true }).count() === 0 && await p.getByRole("button", { name: "Mark all as read" }).count() === 0 && (await badge()) === "");
  // leaving the page resets the filters
  await p.getByLabel("Category").selectOption("password");
  await p.locator("aside").getByRole("button", { name: "Dashboard", exact: true }).click(); await p.waitForTimeout(800);
  await openSchoolMail(p); await p.waitForTimeout(1200);
  check("leaving the page resets the filters", await p.getByLabel("Category").inputValue() === "all");
  await p.screenshot({ path: "mail-desktop.png" });
  await ctx.close();

  // phone, dark mode: one Filter button
  await db.query("UPDATE school_mail SET read_at = NULL WHERE user_id = ? AND category = 'login'", [uid]);
  const m = await b.newContext({ viewport: { width: 390, height: 844 } }); const mp = await m.newPage(); mp.on("pageerror", (e) => errors.push(e.message));
  await m.addInitScript(() => localStorage.setItem("traiski-theme", "dark"));
  await mp.goto("http://localhost:5173/"); await mp.waitForTimeout(1200);
  await mp.getByLabel(/Email or username/i).fill("zz.audit.mailf"); await mp.locator("input[type=password]").fill(pw2);
  await mp.getByRole("button", { name: "Log in", exact: true }).click(); await mp.waitForTimeout(3500);
  await db.query("DELETE FROM school_mail WHERE user_id = ? AND created_at >= ? AND (subject LIKE 'New login:%Oct 27%' OR subject LIKE 'New login: %, 20__, %' OR subject = 'Your password was changed.') AND subject <> 'New login: Desktop · Chrome on Windows, Oct 20.'", [uid, startedAt]);
  await openSchoolMail(mp); await mp.waitForTimeout(1500);
  check("phone: filters folded behind 'Filter'", !(await mp.getByLabel("Category").isVisible()) && await mp.getByRole("button", { name: "Filter" }).isVisible());
  await mp.getByRole("button", { name: "Filter" }).click(); await mp.waitForTimeout(300);
  check("phone: 'Filter' opens them", await mp.getByLabel("Category").isVisible());
  check("phone: no sideways scroll", await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mp.screenshot({ path: "mail-phone-dark.png", fullPage: true });
  await m.close();
} finally {
  for (const t of ["school_mail", "sign_in_challenges", "notifications", "user_sessions", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.mail%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%zz.audit.mail%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; removed the test accounts and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
