// Browser test: handing work in clears it from the To-do at once.
// Run from tests/e2e (see README).
//
// The dashboard To-do counts pending work still within its deadline only
// (nothing handed in, nothing graded) and says so: "7 pending · 4 subjects". A subject's badge is the
// number of pending assignments in its own Assignments tab. Submitting one
// drops it out of the To-do, out of both its views and out of the subject's
// count, with no page reload, and the Assignments tab changes to Submitted.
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
const username = "zz.audit.todo";
let userId = null; let browser = null; let posted = [];
try {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [made] = await db.query(
    "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Todo', ?, ?, 'x', 'student', 'active')",
    [`${username}@srtvhs.edu.ph`, username]
  );
  userId = made.insertId;
  const info = await fetch("http://localhost:4000/api/auth/privacy").then((r) => r.json());
  const jti = crypto.randomUUID();
  await db.query(
    "INSERT INTO user_profiles (user_id, current_session_jti, privacy_version, privacy_accepted_at, class_name) VALUES (?, ?, ?, NOW(), 'EDISON')",
    [userId, jti, info.data.version]
  );
  const [classes] = await db.query("SELECT class_id FROM classes WHERE name = 'EDISON' AND status = 'active'");
  for (const row of classes) {
    await db.query(
      "INSERT INTO class_enrollments (class_id, student_id, enrolled_at) VALUES (?, ?, '2026-06-01 08:00:00')",
      [row.class_id, userId]
    );
  }
  // The seeded work is all past its deadline, and the To-do leaves that to the
  // teacher: this test posts its own so there is something pending.
  posted = await addOpenAssignments(db, "EDISON", ["Audit Todo A", "Audit Todo B"]);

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
  await context.addInitScript(([n, id]) => {
    localStorage.setItem("user", JSON.stringify({ user_id: id, username: n, email: `${n}@srtvhs.edu.ph`, role: "student", pendingStep: null }));
    localStorage.setItem("traiski-remember", "1");
    localStorage.setItem("dashboard.todoView", JSON.stringify("subject"));
  }, [username, userId]);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));

  const openDashboard = async () => {
    await page.goto("http://localhost:5173/dashboard", { waitUntil: "networkidle" });
    await page.waitForSelector("text=My subjects", { timeout: 15000 });
    await page.waitForTimeout(1500);
  };
  const header = () => page.locator('button[aria-expanded]').filter({ hasText: /pending/ }).first();
  const readHeader = async () => (await header().innerText()).replace(/\s+/g, " ").trim();
  const openGroup = async () => {
    if ((await header().getAttribute("aria-expanded")) === "false") {
      await header().click();
      await page.waitForTimeout(600);
    }
  };
  const subjectRows = () =>
    page.locator('button:has(span.rounded-full)').filter({ hasText: /·/ }).evaluateAll((els) =>
      els
        .map((el) => {
          const lines = el.innerText.split("\n").map((t) => t.trim()).filter(Boolean);
          return { subject: lines[0], detail: lines[1] ?? "", count: Number(lines[2] ?? 0) };
        })
        .filter((r) => r.detail.includes("·")),
    );

  await openDashboard();

  // --- what the header counts ---
  const head = await readHeader();
  check('the header says what it counts ("N pending · M subjects")', /^\d+ pending · \d+ subjects?$/.test(head), JSON.stringify(head));
  const startTotal = Number(head.match(/^(\d+)/)[1]);
  const startSubjects = Number(head.match(/· (\d+)/)[1]);

  await openGroup();
  const rows = await subjectRows();
  check("the subject count in the header matches the list", rows.length === startSubjects, `${rows.length} listed vs ${startSubjects} in header`);
  check("the per-subject badges add up to the total", rows.reduce((t, r) => t + r.count, 0) === startTotal, `${rows.reduce((t, r) => t + r.count, 0)} vs ${startTotal}`);

  // --- the badge equals the pending rows in that subject's Assignments tab ---
  const target = rows[0];
  await page.locator(`button:has-text("${target.subject}")`).last().click();
  await page.waitForTimeout(2000);
  await page.locator('button:has-text("Assignments")').first().click();
  await page.waitForTimeout(1200);
  const tabRows = () =>
    page.locator("button").filter({ hasText: /\/\d+$/ }).evaluateAll((els) =>
      els.map((el) => el.innerText.split("\n").map((t) => t.trim()).filter(Boolean)),
    );
  const before = await tabRows();
  const pendingBefore = stillOpenRows(before);
  check(`${target.subject}: the badge equals its pending rows`, pendingBefore.length === target.count, `tab ${pendingBefore.length} vs badge ${target.count}`);
  check("the tab lists every assignment, pending or not", before.length >= pendingBefore.length, `${before.length} rows, ${pendingBefore.length} pending`);

  // --- hand one in, in the page, and watch it change with no reload ---
  const title = pendingBefore[0][0];
  await page.locator(`button:has-text("${title}")`).first().click();
  await page.waitForTimeout(1500);
  // The answer box opens behind "Prepare answer".
  const prepare = page.locator('button:has-text("Prepare answer")');
  if (await prepare.count()) {
    await prepare.first().click();
    await page.waitForTimeout(800);
  }
  const box = page.locator("textarea").first();
  await box.fill("Audit answer for the To-do check.");
  await page.waitForTimeout(400);
  const submitButton = page.locator('button:has-text("Submit")').filter({ hasNotText: "another" }).last();
  await submitButton.click();
  await page.waitForTimeout(1200);
  // A confirmation may stand between.
  const confirm = page.locator('[role="alertdialog"] button:has-text("Submit"), [role="dialog"] button:has-text("Submit")');
  if (await confirm.count()) {
    await confirm.last().click();
    await page.waitForTimeout(1500);
  }
  await page.waitForTimeout(2500);

  const [[row]] = await db.query(
    `SELECT s.status, s.late FROM submissions s
     JOIN assignments a ON a.assignment_id = s.assignment_id
     WHERE s.student_id = ? AND a.title = ?`,
    [userId, title]
  );
  check(`"${title}" was handed in`, Boolean(row) && row.status === "pending", JSON.stringify(row));

  // Back to the Assignments tab without reloading the page.
  await page.locator('button:has-text("Assignments")').first().click();
  await page.waitForTimeout(1500);
  const after = await tabRows();
  const changed = after.find((r) => r[0] === title);
  check("the Assignments tab now reads Submitted", changed && /^Submitted/.test(changed[1] ?? ""), JSON.stringify(changed));
  check("past its deadline it reads Submitted late", !row.late || changed[1] === "Submitted late", JSON.stringify(changed?.[1]));
  const pendingAfter = stillOpenRows(after);
  check("one fewer pending row in the tab", pendingAfter.length === pendingBefore.length - 1, `${pendingAfter.length} vs ${pendingBefore.length}`);

  // --- the dashboard To-do, reached without a page reload ---
  await page.locator('button:has-text("Dashboard"), a:has-text("Dashboard")').first().click();
  await page.waitForTimeout(2500);
  const headAfter = await readHeader();
  check("the To-do total dropped by one, with no reload", headAfter.startsWith(`${startTotal - 1} pending`), `${JSON.stringify(headAfter)} after ${JSON.stringify(head)}`);

  await openGroup();
  const rowsAfter = await subjectRows();
  const same = rowsAfter.find((r) => r.subject === target.subject);
  const badgeNow = same ? same.count : 0;
  check(`${target.subject}: its badge dropped by one`, badgeNow === target.count - 1, `${badgeNow} vs ${target.count}`);
  if (target.count === 1) check("a subject with nothing left is gone from the list", !same, JSON.stringify(rowsAfter.map((r) => r.subject)));
  check("the badges still add up to the header total", rowsAfter.reduce((t, r) => t + r.count, 0) === startTotal - 1);

  // "By date" agrees too.
  await page.locator('button:has-text("By date")').first().click();
  await page.waitForTimeout(900);
  const byDate = await page.locator('h2:has-text("Deadlines")').locator("xpath=following-sibling::p[1]").first().innerText();
  check('"By date" shows the same new total', byDate.replace(/\s+/g, " ").trim() === headAfter, `${JSON.stringify(byDate)} vs ${JSON.stringify(headAfter)}`);

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  if (browser) await browser.close();
  await removeAssignments(db, posted);
  if (userId) {
    await db.query("DELETE FROM submissions WHERE student_id = ?", [userId]);
    await db.query("DELETE FROM class_enrollments WHERE student_id = ?", [userId]);
    await db.query("DELETE FROM lesson_progress WHERE student_id = ?", [userId]);
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [userId]);
    await db.query("DELETE FROM users WHERE user_id = ?", [userId]);
  }
  console.log(`${pass}/${total} passed; removed the test account`);
  await db.end();
}
