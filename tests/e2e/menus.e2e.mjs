// Browser test: menus. Run from tests/e2e (see README).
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
const pw = "Menu!Check2026xy";
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop(), json: await r.json().catch(() => null) }));
const make = async (username) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Menu', ?, ?, ?, ?, 'admin', 'active')", [username.split(".").pop(), `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10)]);
  await db.query("INSERT INTO user_profiles (user_id, must_change_password) VALUES (?, 0)", [r.insertId]);
  return r.insertId;
};
const uid = await make("zz.audit.menua");
const other = await make("zz.audit.menub");
// Messages is for teachers and students: two teachers, login codes off for the test
const [t1] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Menu', 'menuc', 'zz.audit.menuc@srtvhs.edu.ph', 'zz.audit.menuc', ?, 'teacher', 'active')", [await bcrypt.hash(pw, 10)]);
const [t2] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Menu', 'menud', 'zz.audit.menud@srtvhs.edu.ph', 'zz.audit.menud', ?, 'teacher', 'active')", [await bcrypt.hash(pw, 10)]);
await db.query("INSERT INTO user_profiles (user_id, must_change_password) VALUES (?, 0), (?, 0)", [t1.insertId, t2.insertId]);
const ids = [uid, other, t1.insertId, t2.insertId];
await db.query("INSERT INTO school_mail (user_id, to_address, category, subject, body, read_at) VALUES (?, 'x', 'password', 'Your password was changed.', 'Your TraiSki password was changed on Oct 27, 2026.', NOW())", [uid]);
const b = await chromium.launch(); const errors = [];
// the menu is inside the window and nothing covers it (its middle is the menu itself)
const fullyShown = (p) => p.evaluate(() => {
  const menu = document.querySelector("[role=menu]");
  if (!menu) return { ok: false, why: "no menu" };
  const r = menu.getBoundingClientRect();
  const inside = r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
  const hit = document.elementFromPoint(r.left + r.width / 2, r.bottom - 6);
  return { ok: inside && menu.contains(hit), inBody: menu.parentElement === document.body, r: [Math.round(r.top), Math.round(r.bottom)] };
});
const login = async (ctx, name = "zz.audit.menua") => {
  const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill(name); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  await db.query("DELETE FROM school_mail WHERE user_id = ? AND subject LIKE 'New login:%'", [uid]);
  return p;
};
const openSchoolMail = async (page) => {
  await page.getByRole("button", { name: /^School Mail/ }).click(); await page.waitForTimeout(500);
  await page.getByRole("button", { name: /See all school mail/ }).click();
};
await agreeToPrivacy(db);
try {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
  const p = await login(ctx);
  await openSchoolMail(p); await p.waitForTimeout(1500);
  await p.getByRole("tab", { name: "Read", exact: true }).click(); await p.waitForTimeout(300);
  const card = await p.locator("section").filter({ hasText: "Inbox" }).first().boundingBox();
  check("inbox card has a minimum height with 1 message", card.height >= 440, String(Math.round(card.height)));
  const more = p.getByRole("button", { name: /More for Your password was changed/ });
  await more.click(); await p.waitForTimeout(300);
  let shown = await fullyShown(p);
  check("1 message: the menu is fully shown, drawn on <body>", shown.ok && shown.inBody, JSON.stringify(shown));
  const mb = await more.boundingBox(); const menuBox = await p.locator("[role=menu]").boundingBox();
  check("lined up with the ⋮ button, below it", Math.abs(menuBox.x + menuBox.width - (mb.x + mb.width)) < 2 && menuBox.y >= mb.y + mb.height, `${JSON.stringify(menuBox)} vs ${JSON.stringify(mb)}`);
  await p.screenshot({ path: "menu-mail.png" });
  await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  check("Escape closes it", await p.locator("[role=menu]").count() === 0);
  await more.click(); await p.mouse.click(700, 120); await p.waitForTimeout(200);
  check("click elsewhere closes it", await p.locator("[role=menu]").count() === 0);
  await p.setViewportSize({ width: 1366, height: 520 }); await p.waitForTimeout(300);
  await more.scrollIntoViewIfNeeded(); await more.click(); await p.waitForTimeout(200);
  const opened = await p.locator("[role=menu]").count() === 1;
  await p.mouse.move(700, 300); await p.mouse.wheel(0, 200); await p.waitForTimeout(400);
  check("scrolling closes it", opened && await p.locator("[role=menu]").count() === 0, String(opened));
  await p.setViewportSize({ width: 1366, height: 768 }); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
  await more.click(); await p.getByRole("menuitem", { name: "Mark as unread" }).click(); await p.waitForTimeout(1000);
  check("choosing closes it and marks unread", await p.locator("[role=menu]").count() === 0 && await p.getByRole("button", { name: "1 unread", exact: true }).isVisible());
  // no room below: opens upward
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.getByRole("tab", { name: "All", exact: true }).click(); await p.waitForTimeout(300);
  const btn = p.getByRole("button", { name: /More for Your password was changed/ });
  const bb = await btn.boundingBox();
  await p.evaluate((y) => window.scrollBy(0, y), bb.y - 768 + 40); await p.waitForTimeout(300);
  await p.setViewportSize({ width: 1366, height: Math.round((await btn.boundingBox()).y + 40) }); await p.waitForTimeout(400);
  await btn.click(); await p.waitForTimeout(300);
  shown = await fullyShown(p);
  const nb = await btn.boundingBox(); const up = await p.locator("[role=menu]").boundingBox();
  check("near the bottom: opens upward, fully shown", shown.ok && up.y + up.height <= nb.y + 1, JSON.stringify({ shown, up, nb }));
  await p.keyboard.press("Escape");
  await ctx.close();

  // phone, dark mode, right edge
  const m = await b.newContext({ viewport: { width: 390, height: 844 } });
  await m.addInitScript(() => localStorage.setItem("traiski-theme", "dark"));
  const mp = await login(m);
  await openSchoolMail(mp); await mp.waitForTimeout(1500);
  await mp.getByRole("button", { name: /More for Your password was changed/ }).click(); await mp.waitForTimeout(300);
  shown = await fullyShown(mp);
  check("phone: menu fully on screen", shown.ok, JSON.stringify(shown));
  const bg = await mp.locator("[role=menu]").evaluate((el) => getComputedStyle(el).backgroundColor);
  check("dark mode: menu is dark", bg !== "rgb(255, 255, 255)", bg);
  await mp.screenshot({ path: "menu-mail-phone-dark.png" });
  await m.close();

  // Messages: the conversation menu
  await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'off') ON DUPLICATE KEY UPDATE setting_value = 'off'");
  const l = await call("POST", "/auth/login", { username: "zz.audit.menuc", password: pw });
  const conv = await call("POST", "/messages/conversations/direct", { user_id: t2.insertId }, l.cookie);
  console.log("conversation:", conv.status, conv.json?.message ?? "");
  const c = await b.newContext({ viewport: { width: 1366, height: 768 } });
  const cp = await login(c, "zz.audit.menuc");
  await cp.locator("aside").getByRole("button", { name: /Messages/ }).click(); await cp.waitForTimeout(2000);
  await cp.getByText(/Menu menud/).first().click(); await cp.waitForTimeout(1200);
  await cp.getByRole("button", { name: "Conversation options" }).click(); await cp.waitForTimeout(300);
  shown = await fullyShown(cp);
  check("Messages: conversation menu fully shown, on <body>", shown.ok && shown.inBody && await cp.getByRole("button", { name: /Delete conversation/ }).isVisible(), JSON.stringify(shown));
  await cp.screenshot({ path: "menu-messages.png" });
  await cp.keyboard.press("Escape"); await cp.waitForTimeout(200);
  check("Messages: Escape closes it", await cp.locator("[role=menu]").count() === 0);
  await cp.getByRole("button", { name: "Conversation options" }).click(); await cp.getByRole("button", { name: /Mark as priority/ }).click(); await cp.waitForTimeout(800);
  check("Messages: choosing an option closes it", await cp.locator("[role=menu]").count() === 0);
  await c.close();
} finally {
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  await db.query("DELETE cm FROM conversation_members cm JOIN conversation_members mine ON mine.conversation_id = cm.conversation_id WHERE mine.user_id IN (?)", [ids]).catch((e) => console.log(e.message));
  for (const t of ["school_mail", "sign_in_challenges", "notifications", "user_sessions", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM conversations WHERE conversation_id NOT IN (SELECT conversation_id FROM conversation_members)").catch((e) => console.log(e.message));
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]).catch((e) => console.log("users:", e.message));
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.menu%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%zz.audit.menu%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; removed the test accounts and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
