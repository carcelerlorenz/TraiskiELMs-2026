// Browser test: the chips and "+N more" inside the calendar grid.
// Run from tests/e2e (see README).
//
// The chips only say what is on a day. They used to open their own page, but
// on a packed day that made the grid a minefield: aiming at a chip and
// missing by a few pixels threw the person out of the calendar and into a
// subject, and the only safe place left to press was the gap between chips.
// Now the whole tile is one target that selects the day, wherever it is
// pressed, words included, and the "Selected date" panel beside it is where
// an item is opened on purpose (see calendar-open.e2e.mjs).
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

const username = "zz.audit.chips";
let userId = null; let browser = null;
try {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [made] = await db.query(
    "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Chips', ?, ?, 'x', 'student', 'active')",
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

  const openCalendar = async () => {
    await page.goto("http://localhost:5173/calendar", { waitUntil: "networkidle" });
    await page.waitForSelector("text=Selected date", { timeout: 15000 });
    await page.waitForTimeout(1500);
  };
  // The box for one day of the month: the cell holding that day's button.
  const cell = (day) =>
    page.locator("div").filter({ has: page.locator(`button[aria-label*="October ${day}, 2026"]`) }).last();
  const panel = () => page.locator("aside").last();

  await openCalendar();

  // --------------------------------------- a chip never leaves the calendar
  const chipOf = (day, text) => cell(day).locator("span[title]").filter({ hasText: text }).first();
  const pressChip = async (day, text) => {
    await openCalendar();
    const chip = chipOf(day, text);
    if (!(await chip.count())) return check(`a chip for "${text}" is on Oct ${day}`, false, "chip not found");
    await chip.click();
    await page.waitForTimeout(1500);
    check(`pressing "${text}" on Oct ${day} stays on the calendar`, page.url().endsWith("/calendar"), page.url());
    check(`pressing "${text}" selects Oct ${day}`, new RegExp(`October ${day}, 2026`).test(await panel().locator("h2").first().innerText()));
  };
  await pressChip(2, "Microscopy");
  await pressChip(9, "Cell Transport");

  // ------------------------------------------------ the chip looks right
  await openCalendar();
  const chip = chipOf(2, "Microscopy");
  check("hovering a chip shows the full title", (await chip.getAttribute("title")) === "Microscopy Activity – Biology 2", JSON.stringify(await chip.getAttribute("title")));
  check("a chip is plain text, not a button of its own", (await chip.evaluate((el) => el.tagName)) === "SPAN");
  // Nothing inside the tile may be reached on its own, or Tab would walk
  // through every class on the month before reaching the next day.
  check("a chip is not a tab stop", (await cell(2).locator("span[title] a, span[title] button").count()) === 0);

  // The day number is still the thing Tab reaches to choose a date.
  const dayButton = page.locator('button[aria-label*="October 2, 2026"]').first();
  await dayButton.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(900);
  check("the day number still selects the date by keyboard", /October 2, 2026/.test(await panel().locator("h2").first().innerText()));

  // ------------------------------------------------ "+N more"
  await openCalendar();
  const more = cell(2).locator("span").filter({ hasText: /^\+\d+ more$/ }).first();
  const hasMore = (await more.count()) > 0;
  check('Oct 2 shows a "+N more"', hasMore);
  if (hasMore) {
    const hiddenCount = Number((await more.innerText()).match(/\+(\d+)/)[1]);
    const shownChips = await cell(2).locator("span[title]").count();
    await more.click();
    await page.waitForTimeout(1200);
    check('"+N more" did not open an assignment', !page.url().includes("/assignments/assignment/"), page.url());
    const heading = await panel().locator("h2").first().innerText();
    check('"+N more" selects that date', /October 2, 2026/.test(heading), heading);
    const listed = await panel().locator("button").filter({ hasText: /Assignment due|Assignment \(|Class|Asynchronous/ }).count();
    check("the panel lists every item for the day, hidden ones included", listed >= shownChips + hiddenCount, `panel ${listed}, grid ${shownChips} + ${hiddenCount} hidden`);
  }

  // ------------------------------------------------ an empty part of a day
  await openCalendar();
  const empty = cell(5);
  await empty.click({ position: { x: 10, y: 60 } });
  await page.waitForTimeout(1000);
  check("clicking an empty part of a day still selects it", /October 5, 2026/.test(await panel().locator("h2").first().innerText()), await panel().locator("h2").first().innerText());
  check("and it did not open anything", !page.url().includes("/assignments/assignment/"));

  // ------------------------- the way to an item is still there, in the panel
  await openCalendar();
  await page.locator('button[aria-label*="October 2, 2026"]').first().click();
  await page.waitForTimeout(900);
  const card = panel().locator("button").filter({ hasText: "Microscopy Activity" }).first();
  check("the panel still offers the item", (await card.count()) > 0);
  if (await card.count()) {
    await card.click();
    await page.waitForTimeout(2500);
    check("a panel card still opens the assignment", page.url().includes("/subjects/BIO2/assignments/assignment/"), page.url());
  }

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  if (browser) await browser.close();
  if (userId) {
    await db.query("DELETE FROM class_enrollments WHERE student_id = ?", [userId]);
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [userId]);
    await db.query("DELETE FROM users WHERE user_id = ?", [userId]);
  }
  console.log(`${pass}/${total} passed; removed the test account`);
  await db.end();
}
