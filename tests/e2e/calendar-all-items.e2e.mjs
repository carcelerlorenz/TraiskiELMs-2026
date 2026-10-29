// Browser test: every calendar item opens, in every view.
// Run from tests/e2e (see README).
//
// One helper in CalendarPage decides where an item goes (a class to its
// subject's Modules tab, a deadline to its assignment, a quiz to its lesson),
// and the month grid, the week view, the agenda and the "Selected date"
// panel all use it. A personal note opens for editing. Nothing is a dead card.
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

const username = "zz.audit.allcal";
let userId = null; let browser = null;
try {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [made] = await db.query(
    "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Allcal', ?, ?, 'x', 'student', 'active')",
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
    await db.query("INSERT INTO class_enrollments (class_id, student_id, enrolled_at) VALUES (?, ?, '2026-06-01 08:00:00')", [row.class_id, userId]);
  }
  // A personal note to open for editing.
  await db.query(
    "INSERT INTO calendar_notes (user_id, title, description, note_date, note_time, tag) VALUES (?, 'Audit reminder', 'Written by the calendar test.', '2026-10-02', '10:00:00', 'reminder')",
    [userId]
  ).catch(async () => {
    await db.query("INSERT INTO calendar_notes (user_id, title, note_date, tag) VALUES (?, 'Audit reminder', '2026-10-02', 'reminder')", [userId]);
  });
  const token = jwt.sign({ user_id: userId, username, email: `${username}@srtvhs.edu.ph`, role: "student" }, process.env.JWT_SECRET, { expiresIn: "1d", jwtid: jti });

  browser = await chromium.launch();
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1500, height: 1100 } });
  await context.addCookies([
    { name: "traiski_token", value: token, domain: "localhost", path: "/" },
    { name: "traiski_session", value: "1", domain: "localhost", path: "/" },
  ]);
  await context.addInitScript(([n, id]) => {
    localStorage.setItem("user", JSON.stringify({ user_id: id, username: n, email: `${n}@srtvhs.edu.ph`, role: "student", pendingStep: null }));
    localStorage.setItem("traiski-remember", "1");
    localStorage.setItem("calendar.view", JSON.stringify("month"));
  }, [username, userId]);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));

  // Classes only run inside the term (utils/schedule: 1 Nov 2026 to 31 Jan
  // 2027), so a day with classes on it means December, while the deadlines
  // and the note sit in October.
  const openCalendar = async (view = "month") => {
    await page.goto("http://localhost:5173/calendar", { waitUntil: "networkidle" });
    await page.waitForSelector("text=Selected date", { timeout: 15000 });
    await page.waitForTimeout(1600);
    await page.locator('button[aria-pressed]:has-text("Month")').first().click();
    await page.waitForTimeout(800);
    if (view !== "month") {
      await page.locator(`button[aria-pressed]:has-text("${view === "week" ? "Week" : "Agenda"}")`).first().click();
      await page.waitForTimeout(1000);
    }
  };
  const toMonth = async (times) => {
    for (let i = 0; i < times; i += 1) {
      await page.locator('button[aria-label="Next month"]').click();
      await page.waitForTimeout(500);
    }
    await page.waitForTimeout(600);
  };
  const cell = (label) => page.locator("div").filter({ has: page.locator(`button[aria-label*="${label}"]`) }).last();
  const panel = () => page.locator("aside").last();
  const pickDay = async (label) => {
    await page.locator(`button[aria-label*="${label}"]`).first().click();
    await page.waitForTimeout(900);
  };

  const oct2 = "October 2, 2026";
  const dec2 = "December 2, 2026";

  await openCalendar();
  await pickDay(oct2);

  // ------------------------------------------------ nothing is a dead card
  const dead = await panel().locator("button[disabled]").count();
  check("no card in the panel is disabled", dead === 0, `${dead} disabled`);

  // ------------------------------------------------ a CLASS chip
  await openCalendar();
  await toMonth(2);
  const classChip = cell(dec2).locator("span[title]").filter({ hasText: /^(BIO2|GENMATH|GENSCI|EFFCOM|HGP)$/ }).first();
  const chipCount = await classChip.count();
  check("the grid shows class chips", chipCount > 0);
  if (chipCount) {
    const label = await classChip.getAttribute("title");
    check("a class chip names the subject, time and room", /^[A-Z0-9]+ – .+ · .+/.test(label ?? ""), JSON.stringify(label));
    // The chip is a label on the tile, so the tile's pointer is what shows.
    check("the class chip is plain text", (await classChip.evaluate((el) => el.tagName)) === "SPAN");
    const code = (await classChip.innerText()).trim();
    await classChip.click();
    await page.waitForTimeout(1800);
    check(`pressing the "${code}" chip stays on the calendar`, page.url().endsWith("/calendar"), page.url());
    check(`pressing the "${code}" chip selects its day`, /December 2, 2026/.test(await panel().locator("h2").first().innerText()));
  }

  // ------------------------------------------------ CLASS cards in the panel
  await openCalendar();
  await toMonth(2);
  await pickDay(dec2);
  const classCards = panel().locator("button").filter({ hasText: "Class" });
  const cardCount = await classCards.count();
  check("the panel shows CLASS cards", cardCount > 0, `${cardCount} cards`);
  if (cardCount) {
    const name = (await classCards.first().innerText()).split("\n").filter(Boolean)[1];
    check("a class card shows an arrow", (await classCards.first().locator("svg").count()) >= 2);
    await classCards.first().click();
    await page.waitForTimeout(2500);
    check(`clicking the "${name}" class card opens its subject`, /\/subjects\/[^/]+\/modules/.test(page.url()), page.url());
  }

  // Every class on that day opens a subject, whatever its name.
  await openCalendar();
  await toMonth(2);
  await pickDay(dec2);
  const names = await panel().locator("button").filter({ hasText: "Class" }).evaluateAll((els) =>
    els.map((el) => el.innerText.split("\n").filter(Boolean)[1]),
  );
  let opened = 0;
  for (const name of names) {
    await openCalendar();
    await toMonth(2);
    await pickDay(dec2);
    const card = panel().locator("button").filter({ hasText: name }).first();
    if (!(await card.count())) continue;
    await card.click();
    await page.waitForTimeout(2200);
    if (/\/subjects\/[^/]+\/modules/.test(page.url())) opened += 1;
  }
  check(`every class card on the day opens its subject (${opened}/${names.length})`, names.length > 0 && opened === names.length, JSON.stringify(names));

  // ------------------------------------------------ assignments still work
  await openCalendar();
  await pickDay(oct2);
  const work = panel().locator("button").filter({ hasText: /Assignment/ }).first();
  if (await work.count()) {
    const title = (await work.innerText()).split("\n").filter(Boolean)[1];
    await work.click();
    await page.waitForTimeout(2500);
    check(`an assignment card still opens its assignment ("${title}")`, /\/subjects\/[^/]+\/assignments\/assignment\//.test(page.url()), page.url());
  }

  // ------------------------------------------------ a personal note
  await openCalendar();
  await pickDay(oct2);
  const note = panel().locator("button").filter({ hasText: "Audit reminder" }).first();
  check("the note is on the panel", (await note.count()) > 0);
  if (await note.count()) {
    await note.click();
    await page.waitForTimeout(1200);
    const dialog = await page.locator("body").innerText();
    check("a note opens for editing", /Edit note|Audit reminder/.test(dialog) && (await page.locator('input[value="Audit reminder"]').count()) > 0, dialog.split("\n").slice(0, 3).join(" | "));
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
  }

  // ------------------------------------------------ "+N more"
  await openCalendar();
  const more = cell(oct2).locator("span").filter({ hasText: /^\+\d+ more$/ }).first();
  if (await more.count()) {
    const hidden = Number((await more.innerText()).match(/\+(\d+)/)[1]);
    const chips = await cell(oct2).locator("span[title]").count();
    await more.click();
    await page.waitForTimeout(1200);
    const listed = await panel().locator("button").filter({ hasText: /Class|Assignment|Reminder/ }).count();
    check('"+N more" shows every item for the date', listed >= chips + hidden, `panel ${listed}, grid ${chips} + ${hidden}`);
  }

  // ------------------------------------------------ an empty part of a day
  await openCalendar();
  await cell("October 5, 2026").click({ position: { x: 10, y: 70 } });
  await page.waitForTimeout(900);
  check("clicking an empty part of a day still selects it", /October 5, 2026/.test(await panel().locator("h2").first().innerText()));

  // ------------------------------------------------ Week view
  await openCalendar();
  await toMonth(2);
  await pickDay(dec2);
  await page.locator('button[aria-pressed]:has-text("Week")').first().click();
  await page.waitForTimeout(1200);
  check("the week view is showing", (await page.locator('button[aria-pressed="true"]:has-text("Week")').count()) > 0);
  const weekChip = page.locator("span[title]").filter({ hasText: /^(BIO2|GENMATH|GENSCI|EFFCOM|HGP)$/ }).first();
  if (await weekChip.count()) {
    const code = (await weekChip.innerText()).trim();
    await weekChip.click();
    await page.waitForTimeout(1800);
    check(`week view: the "${code}" chip stays on the calendar`, page.url().endsWith("/calendar"), page.url());
  } else {
    check("week view: a chip to press", false, "none found");
  }

  // ------------------------------------------------ Agenda view
  await openCalendar();
  await toMonth(2);
  await page.locator('button[aria-pressed]:has-text("Agenda")').first().click();
  await page.waitForTimeout(1200);
  check("the agenda view is showing", (await page.locator('button[aria-pressed="true"]:has-text("Agenda")').count()) > 0);
  const agendaItem = page.locator("li button[title]").first();
  if (await agendaItem.count()) {
    const title = (await agendaItem.innerText()).trim();
    await agendaItem.click();
    await page.waitForTimeout(2500);
    check(`agenda view: "${title}" opens`, /\/subjects\//.test(page.url()) || (await page.locator('[role="dialog"]').count()) > 0, page.url());
  } else {
    check("agenda view: an item to click", false, "none found");
  }

  // ------------------------------------------------ Tab and Enter
  await openCalendar();
  // The chips are labels, so Tab walks days, not every class on the month.
  check("no chip is a tab stop", (await cell(oct2).locator("button[title]").count()) === 0);
  const focusDay = page.locator(`button[aria-label*="${oct2}"]`).first();
  await focusDay.focus();
  check("the day number takes keyboard focus", (await page.evaluate(() => document.activeElement?.tagName)) === "BUTTON");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1200);
  check("Enter on the day selects it", new RegExp(oct2).test(await panel().locator("h2").first().innerText()));

  await openCalendar();
  await pickDay(oct2);
  const firstCard = panel().locator("button").filter({ hasText: /Class|Assignment/ }).first();
  await firstCard.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(2500);
  check("Enter opens a panel card", /\/subjects\//.test(page.url()), page.url());

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  if (browser) await browser.close();
  if (userId) {
    await db.query("DELETE FROM calendar_notes WHERE user_id = ?", [userId]).catch(() => {});
    await db.query("DELETE FROM class_enrollments WHERE student_id = ?", [userId]);
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [userId]);
    await db.query("DELETE FROM users WHERE user_id = ?", [userId]);
  }
  console.log(`${pass}/${total} passed; removed the test account`);
  await db.end();
}
