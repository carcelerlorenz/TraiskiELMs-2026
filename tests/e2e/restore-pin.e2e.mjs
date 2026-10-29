// Browser and API test: restoring something archived asks for the admin's
// 6-digit restore PIN, like Messenger's PIN for encrypted chats. Run from
// tests/e2e (see README).
//
// An admin without a PIN makes one (with their password) the first time they
// restore; after that only the PIN is asked. Wrong PINs are counted, 5 lock
// restoring for 15 minutes, and a new PIN made with the password clears it.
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
const pw = "Restore!Pin2026xx";
const pin = "739154";
const call = (method, p, body, cookie) => fetch("http://localhost:4000/api" + p, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
const make = async (username, last, role, status = "active") => {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', ?, ?, ?, ?, ?, ?)", [last, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role, status]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password, archived_at) VALUES (?, 0, 0, ?)", [r.insertId, status === "inactive" ? new Date() : null]);
  return r.insertId;
};
const admin = await make("zz.audit.pinadmin", "Pinadmin", "admin");
const student = await make("zz.audit.pinstudent", "Pinstudent", "student", "inactive");
await agreeToPrivacy(db);
const b = await chromium.launch(); const errors = [];
try {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.pinadmin"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  const cookie = (await ctx.cookies()).filter((c) => c.name.startsWith("traiski_")).map((c) => `${c.name}=${c.value}`).join("; ");
  const restore = (body) => call("POST", `/admin/archives/accounts/${student}/restore`, body, cookie);

  // --- no PIN yet ---
  const none = await restore({});
  check("without a PIN set, restore is refused: 'Create your restore PIN first.'", none.status === 428 && none.json.code === "RESTORE_PIN_NOT_SET");
  const noPassword = await call("POST", "/admin/restore-pin", { pin, password: "wrong" }, cookie);
  check("making a PIN needs the right password", noPassword.status === 401 && noPassword.json.message === "Incorrect password.");
  const easy = await call("POST", "/admin/restore-pin", { pin: "123456", password: pw }, cookie);
  check("an easy PIN (123456) is refused", easy.status === 400 && /harder PIN/.test(easy.json.message));
  const same = await call("POST", "/admin/restore-pin", { pin: "000000", password: pw }, cookie);
  check("one digit six times is refused", same.status === 400);

  // --- the page: the first restore makes the PIN ---
  await p.locator("aside").getByRole("button", { name: "Archived Accounts", exact: true }).click(); await p.waitForTimeout(1500);
  await p.locator("main").locator("div.flex", { hasText: "zz.audit.pinstudent" }).getByRole("button", { name: "Restore" }).first().click(); await p.waitForTimeout(800);
  let dialog = await p.getByRole("dialog").innerText();
  check("first restore: 'Create your restore PIN' with PIN, again and password", /Create your restore PIN/i.test(dialog) && (await p.locator("#restore-pin-new").count()) === 1 && (await p.locator("#restore-pin-again").count()) === 1 && (await p.locator("#restore-pin-password").count()) === 1, dialog.split("\n").slice(0, 5).join(" | "));
  await p.locator("#restore-pin-new").fill(pin); await p.locator("#restore-pin-again").fill("739155"); await p.locator("#restore-pin-password").fill(pw);
  await p.getByRole("dialog").getByRole("button", { name: "Save PIN and restore" }).click(); await p.waitForTimeout(500);
  check("two different PINs: 'The two PINs do not match.'", /The two PINs do not match\./.test(await p.getByRole("dialog").innerText()));
  await p.locator("#restore-pin-again").fill(pin);
  await p.getByRole("dialog").getByRole("button", { name: "Save PIN and restore" }).click(); await p.waitForTimeout(2500);
  check("saved and restored in one go", /Audit Pinstudent's account was restored\./.test(await p.locator("main").innerText()));
  const [[saved]] = await db.query("SELECT p.restore_pin_hash, u.status FROM user_profiles p JOIN users u USING (user_id) WHERE p.user_id = ?", [admin]);
  check("the PIN is kept only as a hash", saved.restore_pin_hash?.startsWith("$2") && !saved.restore_pin_hash.includes(pin));
  const [[back]] = await db.query("SELECT status FROM users WHERE user_id = ?", [student]);
  check("the account is active again", back.status === "active");

  // --- after that, only the PIN; wrong ones are counted and lock ---
  await db.query("UPDATE users SET status = 'inactive' WHERE user_id = ?", [student]);
  await db.query("UPDATE user_profiles SET archived_at = NOW() WHERE user_id = ?", [student]);
  await p.reload(); await p.waitForTimeout(3000);
  await p.locator("aside").getByRole("button", { name: "Archived Accounts", exact: true }).click(); await p.waitForTimeout(1500);
  await p.locator("main").locator("div.flex", { hasText: "zz.audit.pinstudent" }).getByRole("button", { name: "Restore" }).first().click(); await p.waitForTimeout(800);
  check("next time only the PIN is asked", (await p.locator("#restore-pin").count()) === 1 && (await p.locator("#restore-pin-password").count()) === 0);
  await p.locator("#restore-pin").fill("111222"); await p.getByRole("dialog").getByRole("button", { name: "Restore", exact: true }).click(); await p.waitForTimeout(1200);
  dialog = await p.getByRole("dialog").innerText();
  check("a wrong PIN: 'Wrong PIN. 4 attempts left.' and the window stays open", /Wrong PIN\. 4 attempts left\./.test(dialog), dialog.split("\n").slice(0, 6).join(" | "));
  await p.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  let last;
  for (let i = 0; i < 4; i++) last = await restore({ restore_pin: "111222" });
  check("the 5th wrong PIN locks restoring for 15 minutes", last.status === 429 && last.json.code === "RESTORE_PIN_LOCKED" && /15 minutes/.test(last.json.message), last.json?.message);
  const lockedRight = await restore({ restore_pin: pin });
  check("while locked even the right PIN is refused", lockedRight.status === 429);
  const [logs] = await db.query("SELECT action FROM activity_logs WHERE actor_id = ? AND created_at >= ? AND action LIKE 'Restore PIN%'", [admin, startedAt]);
  check("Audit Logs: 'Restore PIN created', 'Restore PIN wrong' and 'Restore PIN locked'", ["Restore PIN created", "Restore PIN wrong", "Restore PIN locked"].every((a) => logs.some((row) => row.action === a)), logs.map((row) => row.action).join(", "));

  // --- forgot the PIN: a new one with the password clears the lock ---
  const changed = await call("POST", "/admin/restore-pin", { pin: "580263", password: pw }, cookie);
  check("a new PIN with the password: 'Restore PIN changed.'", changed.status === 200 && changed.json.message === "Restore PIN changed.");
  const oldPin = await restore({ restore_pin: pin });
  check("the old PIN no longer works", oldPin.status === 401);
  const ok = await restore({ restore_pin: "580263" });
  check("the new PIN restores", ok.status === 200, ok.json?.message);

  // --- classes, sections and subjects ask too ---
  const item = await call("POST", "/admin/archives/restore", { type: "Subject", id: 999999 }, cookie);
  check("Classes & Subjects restores ask for the PIN too", item.status === 401 && item.json.code === "RESTORE_PIN_WRONG");

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  await b.close();
  const [removed] = await db.query("DELETE FROM activity_logs WHERE actor_id = ? AND created_at >= ?", [admin, startedAt]);
  for (const id of [admin, student]) {
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [id]);
    await db.query("DELETE FROM users WHERE user_id = ?", [id]);
  }
  console.log(`${pass}/${total} passed; removed the test accounts and ${removed.affectedRows} log rows`);
  await db.end();
}
