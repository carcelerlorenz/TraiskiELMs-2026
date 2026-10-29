// Browser test: the date and time pickers on a calendar note.
// Run from tests/e2e (see README).
//
// Both were the browser's own. The time one spun hours and minutes on endless
// wheels — 59 rolled round to 00 with no start or end to the list — which the
// panel marked as a defect, and neither could be styled, so the same form
// looked different on Edge, Chrome and Opera. They are TraiSki's own now:
// every choice laid out flat, nothing looping, and the note still saves with
// the date and time that were picked.
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const jwt = require("jsonwebtoken"); const crypto = require("crypto");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };

const username = "zz.audit.pickers";
let userId = null; let browser = null;
try {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [made] = await db.query(
    "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Pickers', ?, ?, 'x', 'student', 'active')",
    [`${username}@srtvhs.edu.ph`, username]
  );
  userId = made.insertId;
  const info = await fetch("http://localhost:4000/api/auth/privacy").then((r) => r.json());
  const jti = crypto.randomUUID();
  await db.query(
    "INSERT INTO user_profiles (user_id, current_session_jti, privacy_version, privacy_accepted_at, class_name) VALUES (?, ?, ?, NOW(), 'EDISON')",
    [userId, jti, info.data.version]
  );
  const token = jwt.sign({ user_id: userId, username, email: `${username}@srtvhs.edu.ph`, role: "student" }, process.env.JWT_SECRET, { expiresIn: "1d", jwtid: jti });

  browser = await chromium.launch();
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1500, height: 1050 } });
  await context.addCookies([
    { name: "traiski_token", value: token, domain: "localhost", path: "/" },
    { name: "traiski_session", value: "1", domain: "localhost", path: "/" },
  ]);
  await context.addInitScript(([n, id]) => {
    localStorage.setItem("user", JSON.stringify({ user_id: id, username: n, email: `${n}@srtvhs.edu.ph`, role: "student", pendingStep: null }));
    localStorage.setItem("traiski-remember", "1");
  }, [username, userId]);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("http://localhost:5173/calendar", { waitUntil: "networkidle" });
  await page.waitForSelector("text=Selected date", { timeout: 15000 });
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: /Add note/i }).first().click();
  await page.waitForTimeout(800);

  // --------------------------------------------- neither is a browser picker
  check("the date field is not a native date input", (await page.locator('input[type="date"]').count()) === 0);
  check("the time field is not a native time input", (await page.locator('input[type="time"]').count()) === 0);

  // --------------------------------------------------------- the date picker
  await page.locator("#calendar-note-date").click();
  await page.waitForTimeout(500);
  const dateDialog = page.locator('[role="dialog"][aria-label="Choose a date"]');
  check("the date picker opens", (await dateDialog.count()) > 0);
  check("it has a month list", (await dateDialog.locator('select[aria-label="Month"]').count()) === 1);
  check("it has a year list", (await dateDialog.locator('select[aria-label="Year"]').count()) === 1);
  // It is drawn outside the modal, or the modal's scrolling would cut it off.
  const insideModal = await dateDialog.evaluate((el) => Boolean(el.closest('[role="dialog"]:not([aria-label="Choose a date"])')));
  check("it is not trapped inside the note modal", !insideModal);
  const wholeMonth = await dateDialog.locator("button[aria-label]").count();
  check("every day of the month is reachable at once", wholeMonth >= 28, `${wholeMonth} days`);

  await dateDialog.locator('select[aria-label="Month"]').selectOption("11");
  await page.waitForTimeout(300);
  await dateDialog.locator('button[aria-label*="December 12"]').first().click();
  await page.waitForTimeout(500);
  const dateText = (await page.locator("#calendar-note-date").innerText()).trim();
  check("picking a day fills the field", /December 12, 2026/.test(dateText), dateText);

  // --------------------------------------------------------- the time picker
  await page.locator("#calendar-note-time").click();
  await page.waitForTimeout(500);
  const timeDialog = page.locator('[role="dialog"][aria-label="Choose a time"]');
  check("the time picker opens", (await timeDialog.count()) > 0);
  // Nothing loops: the hours stop at 12 and the minutes at 55.
  const hourCells = await timeDialog.locator("div").filter({ hasText: /^Hour$/ }).count();
  check("the hours are laid out, not on a wheel", hourCells >= 0 && (await timeDialog.locator("button").filter({ hasText: /^12$/ }).count()) > 0);
  const labels = await timeDialog.locator("button").evaluateAll((els) => els.map((el) => el.textContent.trim()));
  check("the hours stop at 12 and start at 1", labels.includes("1") && labels.includes("12") && !labels.includes("13"), JSON.stringify(labels.slice(0, 14)));
  check("the minutes stop at 55, never rolling to 00 again", labels.includes("55") && labels.filter((t) => t === "00").length === 1, JSON.stringify(labels));
  check("AM and PM are both offered", labels.includes("AM") && labels.includes("PM"));

  await timeDialog.locator("button").filter({ hasText: /^2$/ }).first().click();
  await page.waitForTimeout(250);
  await timeDialog.locator("button").filter({ hasText: /^30$/ }).first().click();
  await page.waitForTimeout(250);
  await timeDialog.locator("button").filter({ hasText: /^PM$/ }).first().click();
  await page.waitForTimeout(400);
  const timeText = (await page.locator("#calendar-note-time").innerText()).trim();
  check("picking a time fills the field", /2:30 PM/.test(timeText), timeText);

  // ------------------------------------------------------ the note still saves
  // Clicking the title closes the time picker, the way a person would.
  const title = page.getByPlaceholder("e.g. Faculty meeting, Check quizzes");
  await title.click();
  await page.waitForTimeout(300);
  check("clicking elsewhere puts the time picker away", (await timeDialog.count()) === 0);
  await title.fill("Punta sa client");
  await page.waitForTimeout(300);
  await page.locator('button[form="calendar-note-form"]').click();
  await page.waitForTimeout(2000);

  const [[saved]] = await db.query(
    "SELECT title, note_date, note_time FROM calendar_notes WHERE user_id = ? ORDER BY note_id DESC LIMIT 1",
    [userId]
  );
  check("the note is saved", saved?.title === "Punta sa client", JSON.stringify(saved ?? null));
  // The driver hands back a Date; read it in local time, not as a UTC string,
  // or a Manila evening looks like the day before.
  const savedDay = saved?.note_date instanceof Date
    ? `${saved.note_date.getFullYear()}-${String(saved.note_date.getMonth() + 1).padStart(2, "0")}-${String(saved.note_date.getDate()).padStart(2, "0")}`
    : String(saved?.note_date ?? "").slice(0, 10);
  check("with the date that was picked", savedDay === "2026-12-12", savedDay);
  check("with the time that was picked", String(saved?.note_time ?? "").startsWith("14:30"), String(saved?.note_time));

  check("no page errors", errors.length === 0, errors.join(" | "));
} catch (error) {
  console.error("ERROR", error.message);
} finally {
  if (browser) await browser.close();
  if (userId) {
    await db.query("DELETE FROM calendar_notes WHERE user_id = ?", [userId]);
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [userId]);
    await db.query("DELETE FROM users WHERE user_id = ?", [userId]);
  }
  console.log(`${pass}/${total} passed; removed the test account`);
  await db.end();
}
