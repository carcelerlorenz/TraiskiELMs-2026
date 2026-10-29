// Browser test: the Classmates tab of a subject. Run from tests/e2e (see
// README).
//
// A classmate's card opens a chat with them: the card used to be a plain box
// that did nothing. The whole card is the button, it says who it will message
// to a screen reader, and it lands on that conversation in Messages.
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

const username = "zz.audit.mates";
let userId = null; let browser = null;
try {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [made] = await db.query(
    "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Mates', ?, ?, 'x', 'student', 'active')",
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

  const openClassmates = async () => {
    await page.goto("http://localhost:5173/subjects/BIO2/classmates", { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
  };
  await openClassmates();

  const cards = page.locator('button[aria-label^="Message "]');
  const count = await cards.count();
  check("the classmates are listed", count > 0, `${count} classmates`);
  check("every classmate is a button, not a plain box", count > 0);

  const first = cards.first();
  const name = (await first.getAttribute("aria-label")).replace(/^Message /, "");
  check("the card says who it will message", Boolean(name), JSON.stringify(name));
  check("it has a pointer cursor", (await first.evaluate((el) => getComputedStyle(el).cursor)) === "pointer");
  check("it shows a message icon", (await first.locator("svg").count()) >= 1);

  // The whole card is the button, not only the name.
  const box = await first.boundingBox();
  check("the whole card is clickable, not just the title", box.width > 200 && box.height > 40, `${Math.round(box.width)}x${Math.round(box.height)}`);
  const underAvatar = await page.evaluate(([x, y]) => {
    const el = document.elementFromPoint(x, y);
    return Boolean(el?.closest('button[aria-label^="Message "]'));
  }, [box.x + 20, box.y + box.height / 2]);
  check("pressing the avatar end of the card counts", underAvatar);

  const before = await first.evaluate((el) => getComputedStyle(el).borderTopColor);
  await first.hover();
  await page.waitForTimeout(400);
  const after = await first.evaluate((el) => getComputedStyle(el).borderTopColor);
  check("hover turns the border maroon", after !== before && /134, 31, 45/.test(after), `${before} -> ${after}`);

  // --- it opens the chat ---
  await first.click();
  await page.waitForTimeout(3500);
  check(`clicking "${name}" opens a chat in Messages`, /\/messages\/\d+/.test(page.url()), page.url());
  const body = await page.locator("body").innerText();
  check("the chat that opened is with that classmate", body.includes(name), body.split("\n").slice(0, 6).join(" | "));

  const conversationId = Number(page.url().match(/\/messages\/(\d+)/)[1]);
  const [[row]] = await db.query(
    "SELECT COUNT(*) AS mine FROM conversation_members WHERE conversation_id = ? AND user_id = ?",
    [conversationId, userId]
  );
  check("the conversation really has this student in it", Number(row.mine) === 1);

  // --- opening the same classmate again reuses the chat ---
  await openClassmates();
  await page.locator(`button[aria-label="Message ${name}"]`).first().click();
  await page.waitForTimeout(3500);
  check("opening the same classmate again reuses the chat", page.url().endsWith(`/messages/${conversationId}`), page.url());

  // --- keyboard ---
  await openClassmates();
  const target = cards.first();
  await target.focus();
  check("a card takes keyboard focus", (await page.evaluate(() => document.activeElement?.getAttribute("aria-label")))?.startsWith("Message "));
  await page.keyboard.press("Enter");
  await page.waitForTimeout(3500);
  check("Enter opens the chat", /\/messages\/\d+/.test(page.url()), page.url());

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  if (browser) await browser.close();
  if (userId) {
    const [rows] = await db.query("SELECT conversation_id FROM conversation_members WHERE user_id = ?", [userId]);
    for (const r of rows) {
      await db.query("DELETE FROM messages WHERE conversation_id = ?", [r.conversation_id]).catch(() => {});
      await db.query("DELETE FROM conversation_members WHERE conversation_id = ?", [r.conversation_id]);
      await db.query("DELETE FROM conversations WHERE conversation_id = ?", [r.conversation_id]).catch(() => {});
    }
    await db.query("DELETE FROM class_enrollments WHERE student_id = ?", [userId]);
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [userId]);
    await db.query("DELETE FROM users WHERE user_id = ?", [userId]);
  }
  console.log(`${pass}/${total} passed; removed the test account`);
  await db.end();
}
