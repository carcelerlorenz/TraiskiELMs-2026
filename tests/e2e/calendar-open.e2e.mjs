// Browser test: the cards in the calendar's "Selected date" panel open their
// assignment. Run from tests/e2e (see README).
//
// Each card carried no way to open it, so the panel rendered them as disabled
// buttons. A deadline now knows its subject and its assignment id and opens
// the same view the subject's Assignments tab opens.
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

const username = "zz.audit.cal";
let userId = null; let browser = null;
try {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [made] = await db.query(
    "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Cal', ?, ?, 'x', 'student', 'active')",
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
  // Each day cell is labelled with its full date.
  const pickDay = async (day) => {
    await page.locator(`button[aria-label*="October ${day}, 2026"]`).first().click();
    await page.waitForTimeout(900);
  };
  const cards = () =>
    page.locator('aside').last().locator("button").filter({ hasText: /Assignment due|Assignment \(/ });

  await openCalendar();
  await pickDay(2);

  const count = await cards().count();
  check("the Oct 2 panel lists deadline cards", count > 0, `${count} cards`);

  // ---------------------------------------------------- looks clickable
  const first = cards().first();
  check("the card is not disabled", !(await first.isDisabled()));
  const cursor = await first.evaluate((el) => getComputedStyle(el).cursor);
  check("pointer cursor", cursor === "pointer", cursor);
  check("an arrow shows on the right", (await first.locator("svg").count()) >= 2);
  const before = await first.evaluate((el) => getComputedStyle(el).borderTopColor);
  await first.hover();
  await page.waitForTimeout(400);
  const after = await first.evaluate((el) => getComputedStyle(el).borderTopColor);
  check("hover turns the border maroon", after !== before && /134, 31, 45/.test(after), `${before} -> ${after}`);

  // ---------------------------------------------------- each named card
  const open = async (title, expectSubject) => {
    await openCalendar();
    await pickDay(expectSubject.day);
    const card = page.locator("aside").last().locator("button").filter({ hasText: title }).first();
    if (!(await card.count())) return check(`"${title}" is on the panel`, false, "card not found");
    await card.click();
    await page.waitForTimeout(2500);
    const url = page.url();
    const body = await page.locator("body").innerText();
    check(
      `clicking "${title}" opens ${expectSubject.name}'s ${title}`,
      url.includes(`/subjects/${expectSubject.code}/assignments/assignment/`) && body.includes(title),
      url,
    );
  };

  await open("Microscopy Activity", { code: "BIO2", name: "Biology 2", day: 2 });
  await open("Graphing Worksheet", { code: "GENMATH", name: "General Mathematics", day: 2 });
  await open("Self-Concept Reflection", { code: "LIFESKILLS", name: "Life and Career Skills", day: 2 });

  // ---------------------------------------------------- another date
  await openCalendar();
  await pickDay(9);
  const oct9 = await cards().count();
  check("Oct 9 has cards too", oct9 > 0, `${oct9} cards`);
  if (oct9) {
    const title = (await cards().first().innerText()).split("\n").filter(Boolean)[1];
    await cards().first().click();
    await page.waitForTimeout(2500);
    check(`an Oct 9 card opens its assignment ("${title}")`, /\/subjects\/[^/]+\/assignments\/assignment\//.test(page.url()), page.url());
  }

  // ---------------------------------------------------- Tab then Enter
  await openCalendar();
  await pickDay(2);
  await cards().first().focus();
  const focused = await page.evaluate(() => document.activeElement?.tagName);
  check("the card takes keyboard focus", focused === "BUTTON", String(focused));
  await page.keyboard.press("Enter");
  await page.waitForTimeout(2500);
  check("Enter opens it", /\/subjects\/[^/]+\/assignments\/assignment\//.test(page.url()), page.url());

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
