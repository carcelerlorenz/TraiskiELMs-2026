// Browser test: the notification Archive. Run from tests/e2e (see README).
//
// The trash icon moves a notification to the Archive instead of removing it:
// archived ones are left out of the list the page and the bell read, "Restore"
// puts one back, and only "Delete permanently" (offered in the Archive) stops
// it being sent again. Checked here on a throwaway account, so nobody's real
// notifications are touched.
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { chromium } from "playwright-core";
import { agreeToPrivacy } from "./helpers.mjs";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const jwt = require("jsonwebtoken"); const crypto = require("crypto");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };

const api = "http://localhost:4000/api";
let userId = null; let browser = null;
try {
  await agreeToPrivacy(db);
  const username = "zz.audit.notifs";
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [made] = await db.query(
    "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Notifs', ?, ?, 'x', 'student', 'active')",
    [`${username}@srtvhs.edu.ph`, username]
  );
  userId = made.insertId;
  const jti = crypto.randomUUID();
  const info = await fetch(`${api}/auth/privacy`).then((r) => r.json());
  await db.query(
    "INSERT INTO user_profiles (user_id, current_session_jti, privacy_version, privacy_accepted_at) VALUES (?, ?, ?, NOW())",
    [userId, jti, info.data.version]
  );
  const token = jwt.sign(
    { user_id: userId, username, email: `${username}@srtvhs.edu.ph`, role: "student" },
    process.env.JWT_SECRET,
    { expiresIn: "1d", jwtid: jti }
  );
  const call = (method, path, body) =>
    fetch(api + path, {
      method,
      headers: { Cookie: `traiski_token=${token}`, "X-Requested-With": "TraiSki", "Content-Type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));

  // Three unread notifications to work with.
  const ids = [];
  for (const title of ["Audit one", "Audit two", "Audit three"]) {
    const [row] = await db.query(
      "INSERT INTO notifications (user_id, title, message, category, is_read) VALUES (?, ?, 'Audit message', 'Course', 0)",
      [userId, title]
    );
    ids.push(row.insertId);
  }

  const list = async () => (await call("GET", "/notifications")).json.data;
  const start = await list();
  check("the list carries archived_at for every notification", start.length === 3 && start.every((row) => "archived_at" in row), JSON.stringify(start.map((r) => r.title)));
  check("nothing starts archived", start.every((row) => row.archived_at === null));

  // --- removing one archives it ---
  const archive = await call("PATCH", `/notifications/${ids[0]}/archive`, { archived: true });
  check("removing a notification archives it", archive.status === 200, JSON.stringify(archive.json));
  const afterArchive = await list();
  const archived = afterArchive.filter((row) => row.archived_at !== null);
  check("it is marked archived, not deleted", archived.length === 1 && archived[0].notification_id === ids[0]);
  check("the other two are untouched", afterArchive.filter((row) => row.archived_at === null).length === 2);
  check("archiving survives a refresh (it is in the database)", (await db.query("SELECT archived_at FROM notifications WHERE notification_id = ?", [ids[0]]))[0][0].archived_at !== null);

  // --- an archived one is left out of "Mark all as read" ---
  await call("PATCH", "/notifications/read-all");
  const afterRead = await list();
  const archivedRow = afterRead.find((row) => row.notification_id === ids[0]);
  check("an archived notification keeps its unread mark", archivedRow.is_read === 0);
  check("the notifications on the page are all read", afterRead.filter((row) => row.archived_at === null).every((row) => row.is_read === 1));

  // --- Undo / Restore ---
  const restore = await call("PATCH", `/notifications/${ids[0]}/archive`, { archived: false });
  check("Restore puts it back", restore.status === 200);
  const afterRestore = await list();
  check("it is in the normal list again, still unread", afterRestore.find((row) => row.notification_id === ids[0]).archived_at === null && afterRestore.find((row) => row.notification_id === ids[0]).is_read === 0);

  // --- Delete permanently ---
  await call("PATCH", `/notifications/${ids[1]}/archive`, { archived: true });
  const removed = await call("DELETE", `/notifications/${ids[1]}`);
  check("Delete permanently answers 200", removed.status === 200, JSON.stringify(removed.json));
  const afterDelete = await list();
  check("a permanently deleted notification is never sent again", !afterDelete.some((row) => row.notification_id === ids[1]));
  check("deleting the same one twice is refused", (await call("DELETE", `/notifications/${ids[1]}`)).status === 404);

  // --- someone else's notification is not theirs to touch ---
  const [[other]] = await db.query("SELECT notification_id FROM notifications WHERE user_id <> ? LIMIT 1", [userId]);
  if (other) {
    const theirs = await call("PATCH", `/notifications/${other.notification_id}/archive`, { archived: true });
    check("another person's notification cannot be archived", theirs.status === 404, JSON.stringify(theirs.json));
  }

  // ------------------------------------------------------------ the page
  // A clean set to work with in the browser.
  await db.query("DELETE FROM notifications WHERE user_id = ?", [userId]);
  for (const [title, category] of [["Page one", "Course"], ["Page two", "Grade"], ["Page three", "Course"]]) {
    await db.query(
      "INSERT INTO notifications (user_id, title, message, category, is_read) VALUES (?, ?, 'Audit message', ?, 0)",
      [userId, title, category]
    );
  }

  browser = await chromium.launch();
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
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
  const openPage = async () => {
    await page.goto("http://localhost:5173/notifications", { waitUntil: "networkidle" });
    await page.waitForSelector("h1:has-text('Notifications')", { timeout: 15000 });
    await page.waitForTimeout(900);
  };
  await openPage();

  // Every tab carries its count.
  const tabText = async () =>
    (await page.locator('button[aria-pressed]').allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
  const tabs = await tabText();
  check("the tabs are All, Unread and (once used) Archive, each with a count", tabs.length === 2 && tabs.every((t) => /\d+$/.test(t)), JSON.stringify(tabs));
  check("the counts are right to start with", tabs.includes("All 3") && tabs.includes("Unread 3"), JSON.stringify(tabs));
  check("there is no Archive tab while the Archive is empty", !tabs.some((t) => t.startsWith("Archive")), JSON.stringify(tabs));

  // The trash icon asks first, and Cancel changes nothing.
  await page.locator('button[aria-label^="Remove"]').first().click();
  await page.waitForTimeout(400);
  const asked = await page.locator('[role="alertdialog"]').innerText();
  check("the trash icon asks before removing", /Do you want to remove this notification\?/.test(asked), JSON.stringify(asked.split("\n")[1] ?? asked));
  check("it offers Cancel and Remove", /Cancel/.test(asked) && /Remove/.test(asked));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  check("Escape cancels", (await page.locator('[role="alertdialog"]').count()) === 0);
  check("nothing was removed by cancelling", (await tabText()).includes("All 3"));

  // Clicking outside also cancels.
  await page.locator('button[aria-label^="Remove"]').first().click();
  await page.waitForTimeout(400);
  await page.mouse.click(12, 12);
  await page.waitForTimeout(400);
  check("clicking outside cancels", (await page.locator('[role="alertdialog"]').count()) === 0);
  check("still nothing removed", (await tabText()).includes("All 3"));

  // Remove really archives, with a toast offering Undo.
  await page.locator('button[aria-label^="Remove"]').first().click();
  await page.waitForTimeout(400);
  await page.locator('[role="alertdialog"] button:has-text("Remove")').click();
  await page.waitForTimeout(900);
  const afterRemove = await tabText();
  check("the removed one leaves the list", afterRemove.includes("All 2"), JSON.stringify(afterRemove));
  check("an Archive tab appears with it in", afterRemove.includes("Archive 1"), JSON.stringify(afterRemove));
  check("the unread count drops too", afterRemove.includes("Unread 2"), JSON.stringify(afterRemove));
  check("a toast says where it went", /Notification moved to Archive/.test(await page.locator("body").innerText()));

  // Undo puts it straight back.
  await page.locator('button:has-text("Undo")').click();
  await page.waitForTimeout(900);
  const afterUndo = await tabText();
  check("Undo restores it", afterUndo.includes("All 3") && afterUndo.includes("Unread 3"), JSON.stringify(afterUndo));

  // Archive again, then check it survives a refresh and stays out of the tabs.
  await page.locator('button[aria-label^="Remove"]').first().click();
  await page.waitForTimeout(400);
  await page.locator('[role="alertdialog"] button:has-text("Remove")').click();
  await page.waitForTimeout(900);
  await openPage();
  const afterReload = await tabText();
  check("the Archive survives a refresh", afterReload.includes("All 2") && afterReload.includes("Archive 1"), JSON.stringify(afterReload));

  const bell = await page.locator("header").innerText();
  check("the bell count leaves archived ones out", /\b2\b/.test(bell) && !/\b3\b/.test(bell), JSON.stringify(bell.replace(/\s+/g, " ").slice(0, 60)));

  // Inside the Archive: Restore and Delete permanently.
  await page.locator('button[aria-pressed]:has-text("Archive")').click();
  await page.waitForTimeout(600);
  check("the Archive lists the archived one", (await page.locator("article").count()) === 1);
  check("it offers Restore", (await page.locator('button[aria-label^="Restore"]').count()) === 1);
  check("it offers Delete permanently", (await page.locator('button[aria-label*="permanently"]').count()) === 1);

  await page.locator('button[aria-label*="permanently"]').first().click();
  await page.waitForTimeout(400);
  const deleteAsk = await page.locator('[role="alertdialog"]').innerText();
  check("Delete permanently asks first", /Delete this notification\?/.test(deleteAsk) && /cannot be restored/.test(deleteAsk));
  await page.locator('[role="alertdialog"] button:has-text("Delete permanently")').click();
  await page.waitForTimeout(1000);
  const [[left]] = await db.query("SELECT COUNT(*) c FROM notifications WHERE user_id = ? AND deleted_at IS NULL", [userId]);
  check("deleting for good really removes it", Number(left.c) === 2, `${left.c} left`);
  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  if (browser) await browser.close();
  if (userId) {
    await db.query("DELETE FROM notifications WHERE user_id = ?", [userId]);
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [userId]);
    await db.query("DELETE FROM users WHERE user_id = ?", [userId]);
  }
  console.log(`${pass}/${total} passed; removed the test account`);
  await db.end();
}
