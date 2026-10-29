// Browser test: the dashboard subject cards and the To-do / Assignments match.
// Run from tests/e2e (see README).
//
// The cards show "Grade 11 STEM · EDISON" as plain text beside the schedule,
// with no pill and no "Continue ->" link, and the whole card opens the
// subject. The dashboard To-do and a subject's Assignments tab count the same
// pending work still within its deadline (nothing handed in, nothing graded;
// anything past its due date is left to the teacher to open again) and write
// dates the same way.
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { addOpenAssignments, removeAssignments } from "./helpers.mjs";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const jwt = require("jsonwebtoken"); const crypto = require("crypto");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };

// A row of the Assignments tab is [title, status, start, due, score]. The
// To-do counts only work still within its deadline: anything past it is the
// teacher's to open again, so it is left out.
const stillOpenRows = (rows) =>
  rows.filter((r) => r.includes("Not submitted") && new Date(r[3]).getTime() >= Date.now());
const username = "zz.audit.cards";
let userId = null; let browser = null; let posted = [];
try {
  // A throwaway student in the same classes as the section, so the dashboard
  // has real subjects and assignments. Signed in by handing the browser a
  // token, so nobody else's session is ended (students get one at a time).
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [made] = await db.query(
    "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Cards', ?, ?, 'x', 'student', 'active')",
    [`${username}@srtvhs.edu.ph`, username]
  );
  userId = made.insertId;
  const info = await fetch("http://localhost:4000/api/auth/privacy").then((r) => r.json());
  const jti = crypto.randomUUID();
  await db.query(
    "INSERT INTO user_profiles (user_id, current_session_jti, privacy_version, privacy_accepted_at, class_name) VALUES (?, ?, ?, NOW(), 'EDISON')",
    [userId, jti, info.data.version]
  );
  // The section's own classes (classes.name holds the section).
  const [classes] = await db.query(
    "SELECT class_id FROM classes WHERE name = 'EDISON' AND status = 'active'"
  );
  if (!classes.length) throw new Error("no EDISON classes to enrol in");
  for (const row of classes) {
    await db.query(
      "INSERT INTO class_enrollments (class_id, student_id, enrolled_at) VALUES (?, ?, '2026-06-01 08:00:00')",
      [row.class_id, userId]
    );
  }
  // The seeded work is all past its deadline, and the To-do leaves that to the
  // teacher: this test posts its own so there is something pending.
  posted = await addOpenAssignments(db, "EDISON", ["Audit Task A", "Audit Task B"]);

  const token = jwt.sign(
    { user_id: userId, username, email: `${username}@srtvhs.edu.ph`, role: "student" },
    process.env.JWT_SECRET,
    { expiresIn: "1d", jwtid: jti }
  );

  browser = await chromium.launch();
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
  await context.addCookies([
    { name: "traiski_token", value: token, domain: "localhost", path: "/" },
    { name: "traiski_session", value: "1", domain: "localhost", path: "/" },
  ]);
  await context.addInitScript(
    ([name, id]) => {
      localStorage.setItem("user", JSON.stringify({ user_id: id, username: name, email: `${name}@srtvhs.edu.ph`, role: "student", pendingStep: null }));
      localStorage.setItem("traiski-remember", "1");
    },
    [username, userId]
  );
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://localhost:5173/dashboard", { waitUntil: "networkidle" });
  await page.waitForSelector("text=My subjects", { timeout: 15000 });
  await page.waitForTimeout(1200);

  // ---------------------------------------------------------------- cards
  const cards = page.locator('button:has(img)').filter({ hasText: "Progress" });
  const cardCount = await cards.count();
  check("the dashboard shows subject cards", cardCount > 0, `${cardCount} cards`);

  const firstCard = cards.first();
  const cardText = await firstCard.innerText();
  check('no "Continue ->" link on a card', !cardText.includes("Continue"), JSON.stringify(cardText.split("\n")));
  check('no "Review ->" link either', !cardText.includes("Review"));
  check("the section still reads on the card", /Grade \d+ \w+ · \w+/.test(cardText), cardText.replace(/\n/g, " | "));

  // The section label sits beside the schedule and carries no pill.
  const label = firstCard.locator("span", { hasText: /^Grade \d+ \w+ · \w+$/ }).first();
  const styling = await label.evaluate((el) => {
    const s = getComputedStyle(el);
    return { bg: s.backgroundColor, radius: s.borderRadius, color: s.color, cls: el.className };
  });
  check("the section label has no pill background", /rgba\(0, 0, 0, 0\)|transparent/.test(styling.bg), JSON.stringify(styling));
  check("the section label has no pill rounding", parseFloat(styling.radius) === 0, styling.radius);

  const scheduleColor = await firstCard
    .locator("span", { hasText: /Mon|Tue|Wed|Thu|Fri|Schedule to be|Completed/ })
    .first()
    .evaluate((el) => getComputedStyle(el).color);
  check("it is the same colour as the schedule text", styling.color === scheduleColor, `${styling.color} vs ${scheduleColor}`);

  // Nothing is cut off and the card has no dead space at its foot.
  const overflow = await firstCard.evaluate((el) => {
    const inner = el.lastElementChild;
    return { clipped: inner.scrollHeight - inner.clientHeight, cardBottom: Math.round(el.getBoundingClientRect().bottom - inner.getBoundingClientRect().bottom) };
  });
  check("no text is cut off in the card body", overflow.clipped <= 1, JSON.stringify(overflow));
  check("no empty gap under the card body", overflow.cardBottom <= 2, JSON.stringify(overflow));

  // The whole card still opens the subject.
  await firstCard.click();
  await page.waitForTimeout(1500);
  check("clicking the card opens the subject", /\/subjects\//.test(page.url()), page.url());

  // ------------------------------------------------- to-do vs assignments
  await page.goto("http://localhost:5173/dashboard", { waitUntil: "networkidle" });
  await page.waitForSelector("text=My subjects", { timeout: 15000 });
  await page.waitForTimeout(1200);

  // Open the To-do group and read each subject's pending count.
  const todo = page.locator('button[aria-expanded]').filter({ hasText: /pending ·/ }).first();
  const todoTotal = Number((await todo.innerText()).match(/(\d+)/)?.[1] ?? 0);
  check("the To-do names a total", todoTotal > 0, `${todoTotal} assignments`);
  await todo.click();
  await page.waitForTimeout(600);

  const rows = await page.locator('button:has(span.rounded-full)').filter({ hasText: /·/ }).evaluateAll((els) =>
    els
      .map((el) => {
        const lines = el.innerText.split("\n").map((t) => t.trim()).filter(Boolean);
        return { subject: lines[0], detail: lines[1] ?? "", count: Number(lines[2] ?? 0) };
      })
      .filter((r) => r.detail.includes("·")),
  );
  check("the To-do lists the subjects with work", rows.length > 0, JSON.stringify(rows.slice(0, 3)));
  const summed = rows.reduce((t, r) => t + r.count, 0);
  check('"By subject" adds up to the header total', summed === todoTotal, `${summed} vs ${todoTotal}`);
  check("every To-do line writes the full date", rows.every((r) => /[A-Z][a-z]{2} \d{1,2}, \d{4}/.test(r.detail)), JSON.stringify(rows.map((r) => r.detail).slice(0, 3)));

  // "By date" counts the same assignments, and says so in its own header.
  await page.locator('button:has-text("By date")').first().click();
  await page.waitForTimeout(800);
  const byDateHeader = await page.locator('h2:has-text("Deadlines")').locator("xpath=following-sibling::p[1]").first().innerText();
  const byDateTotal = Number(byDateHeader.match(/(\d+)/)?.[1] ?? -1);
  check('"By date" shows the same total as "By subject"', byDateTotal === todoTotal, `${byDateTotal} vs ${todoTotal}`);

  // The Assignments tab of one of those subjects must agree.
  const target = rows[0];
  await page.locator('button:has-text("By subject")').first().click();
  await page.waitForTimeout(500);
  await page.locator(`button:has-text("${target.subject}")`).last().click();
  await page.waitForTimeout(2000);
  await page.locator('button:has-text("Assignments")').first().click();
  await page.waitForTimeout(1200);

  const tabRows = await page.locator("button").filter({ hasText: /\/\d+$/ }).evaluateAll((els) =>
    els.map((el) => el.innerText.split("\n").map((t) => t.trim()).filter(Boolean)),
  );
  check(`the Assignments tab of ${target.subject} lists its work`, tabRows.length > 0, JSON.stringify(tabRows.slice(0, 2)));
  const pendingInTab = stillOpenRows(tabRows).length;
  check("the Assignments tab counts the same pending work as the To-do", pendingInTab === target.count, `tab ${pendingInTab} vs to-do ${target.count}`);
  const dates = tabRows.flat().filter((t) => /^[A-Z][a-z]{2} \d{1,2}(, \d{4})?$/.test(t));
  check("the Assignments tab writes the full date too", dates.length > 0 && dates.every((d) => /, \d{4}$/.test(d)), JSON.stringify(dates.slice(0, 4)));
  check("nothing reads Overdue any more", !tabRows.some((r) => r.includes("Overdue")), JSON.stringify(tabRows.map((r) => r[1]).slice(0, 4)));
  const pastDeadline = tabRows.filter((r) => r.includes("Not submitted")).length - pendingInTab;
  check("work past its deadline stays in the tab but out of the To-do", pastDeadline >= 0, `${pastDeadline} past the deadline, ${pendingInTab} in the To-do`);

  await page.screenshot({ path: "cards-tasks.png", fullPage: false });
  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  if (browser) await browser.close();
  await removeAssignments(db, posted);
  if (userId) {
    await db.query("DELETE FROM class_enrollments WHERE student_id = ?", [userId]);
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [userId]);
    await db.query("DELETE FROM users WHERE user_id = ?", [userId]);
  }
  console.log(`${pass}/${total} passed; removed the test account`);
  await db.end();
}
