// Browser test: the order of a first login. Run from tests/e2e (see README).
//
// A new account sets its own password, then links an authenticator app, then
// adds its Gmail or skips it for now (gmail-step.e2e.mjs covers adding one),
// and only then is the portal open. The "password changed" screen used to come
// between the two, which made the account look finished while the app was
// still unlinked.
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const bcrypt = require("bcrypt"); const crypto = require("crypto");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };

// The code an authenticator app would show for a key (utils/totp.js).
const decode = (secret) => {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const char of secret.replace(/=+$/, "").toUpperCase()) bits += alphabet.indexOf(char).toString(2).padStart(5, "0");
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
};
const codeNow = (secret) => {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 1000 / 30)));
  const hash = crypto.createHmac("sha1", decode(secret)).update(counter).digest();
  const offset = hash[hash.length - 1] & 0xf;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
};

const temporary = "Audit!First2026x";
const fresh = "Audit!Second2026y";
const names = ["zz.audit.first", "zz.audit.firstt"];
let browser = null;
try {
  const info = await fetch("http://localhost:4000/api/auth/privacy").then((r) => r.json());
  const make = async (username, role) => {
    await db.query("DELETE FROM users WHERE username = ?", [username]);
    const [row] = await db.query(
      "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'First', ?, ?, ?, ?, 'active')",
      [`${username}@srtvhs.edu.ph`, username, await bcrypt.hash(temporary, 10), role]
    );
    // Privacy already agreed, so the only steps left are the two under test.
    await db.query(
      "INSERT INTO user_profiles (user_id, must_change_password, password_updated_at, privacy_version, privacy_accepted_at) VALUES (?, 1, NOW(), ?, NOW())",
      [row.insertId, info.data.version]
    );
    return row.insertId;
  };

  browser = await chromium.launch();
  const errors = [];

  const logIn = async (page, username, password) => {
    await page.goto("http://localhost:5173/", { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    await page.locator("input[autocomplete='username']").fill(username);
    await page.locator("input[type='password']").first().fill(password);
    await page.locator('button:has-text("Log in")').first().click();
    await page.waitForTimeout(3000);
  };

  // ---------------------------------------------------------- a student
  const studentId = await make(names[0], "student");
  const context = await browser.newContext({ viewport: { width: 1500, height: 1050 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));

  await logIn(page, names[0], temporary);
  let body = await page.locator("body").innerText();
  check("the temporary password leads to the new-password screen", /Create a new password/.test(body), body.split("\n").slice(0, 4).join(" | "));
  check("the step trail shows step 1", /1\.\s*New password/.test(body) && /2\.\s*Link authenticator/.test(body) && /3\.\s*Add Gmail/.test(body) && /4\.\s*Done/.test(body));

  // --- the new password must NOT be the end of it ---
  const boxes = page.locator("input[type='password']");
  await boxes.nth(0).fill(fresh);
  await boxes.nth(1).fill(fresh);
  await page.locator('button:has-text("Change password")').click();
  await page.waitForTimeout(3500);
  body = await page.locator("body").innerText();
  check('"Password changed successfully" is gone', !/Password changed successfully/.test(body));
  check("after the password it goes straight to the authenticator step", /Link an authenticator app/.test(body), body.split("\n").slice(0, 5).join(" | "));
  check("the step trail now shows step 2", /2\.\s*Link authenticator/.test(body));
  check("the portal has not opened", !/Dashboard/.test(body));

  // --- the portal cannot be reached by typing its address ---
  await page.goto("http://localhost:5173/dashboard", { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  body = await page.locator("body").innerText();
  check("typing /dashboard does not open the portal", !/My subjects/.test(body) && /Link an authenticator app|Welcome to SRTVHS/.test(body), body.split("\n").slice(0, 4).join(" | "));

  // --- closing the page and logging in again returns to the step left ---
  await context.close();
  const second = await browser.newContext({ viewport: { width: 1500, height: 1050 } });
  const page2 = await second.newPage();
  page2.on("pageerror", (e) => errors.push(e.message));
  await logIn(page2, names[0], fresh);
  body = await page2.locator("body").innerText();
  check("logging in again goes to the authenticator step, not the password one", /Link an authenticator app/.test(body) && !/Create a new password/.test(body), body.split("\n").slice(0, 4).join(" | "));

  // --- link the app the way a phone would ---
  await page2.waitForTimeout(1200);
  const [[profile]] = await db.query("SELECT totp_pending_secret FROM user_profiles WHERE user_id = ?", [studentId]);
  check("the QR screen made a key to scan", Boolean(profile?.totp_pending_secret));
  await page2.locator("input").last().fill(codeNow(profile.totp_pending_secret));
  await page2.waitForTimeout(3500);
  body = await page2.locator("body").innerText();
  check("the code is accepted and the backup codes are shown", /Backup codes/.test(body), body.split("\n").slice(0, 4).join(" | "));
  check("still not the portal", !/My subjects/.test(body));

  await page2.locator('button:has-text("I saved my backup codes")').click();
  await page2.waitForTimeout(2000);
  body = await page2.locator("body").innerText();
  check("after the backup codes comes the Gmail step, not the ready screen", /Insert your Gmail for authentication/.test(body) && !/Your account is ready/.test(body), body.split("\n").slice(0, 6).join(" | "));
  check("the step trail shows step 3", /3\.\s*Add Gmail/.test(body));
  check("still not the portal", !/My subjects/.test(body));

  // The Gmail is required: no "Skip for now" (gmail-step.e2e.mjs adds one).
  check("the Gmail step cannot be skipped", (await page2.locator('button:has-text("Skip for now")').count()) === 0);
  const [[done]] = await db.query("SELECT must_change_password, totp_secret FROM user_profiles WHERE user_id = ?", [studentId]);
  check("password changed and app linked", done.must_change_password === 0 && Boolean(done.totp_secret));
  await page2.goto("http://localhost:5173/dashboard", { waitUntil: "networkidle" });
  await page2.waitForTimeout(2500);
  check("typing /dashboard does not open the portal before the Gmail", !/My subjects/.test(await page2.locator("body").innerText()));
  await second.close();

  // ---------------------------------------------------------- a teacher
  const teacherId = await make(names[1], "teacher");
  const third = await browser.newContext({ viewport: { width: 1500, height: 1050 } });
  const page3 = await third.newPage();
  page3.on("pageerror", (e) => errors.push(e.message));
  await logIn(page3, names[1], temporary);
  const t1 = await page3.locator("body").innerText();
  check("teacher: the new-password screen comes first", /Create a new password/.test(t1));
  const tBoxes = page3.locator("input[type='password']");
  await tBoxes.nth(0).fill(fresh);
  await tBoxes.nth(1).fill(fresh);
  await page3.locator('button:has-text("Change password")').click();
  await page3.waitForTimeout(3500);
  check("teacher: straight to the authenticator step", /Link an authenticator app/.test(await page3.locator("body").innerText()));
  const [[tp]] = await db.query("SELECT totp_pending_secret FROM user_profiles WHERE user_id = ?", [teacherId]);
  await page3.locator("input").last().fill(codeNow(tp.totp_pending_secret));
  await page3.waitForTimeout(3500);
  await page3.locator('button:has-text("I saved my backup codes")').click();
  await page3.waitForTimeout(2000);
  check("teacher: the Gmail step follows", /Insert your Gmail for authentication/.test(await page3.locator("body").innerText()));
  check("teacher: no Skip for now", (await page3.locator('button:has-text("Skip for now")').count()) === 0);
  await third.close();

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  if (browser) await browser.close();
  const [rows] = await db.query("SELECT user_id FROM users WHERE username IN (?)", [names]);
  for (const r of rows) {
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [r.user_id]);
    await db.query("DELETE FROM users WHERE user_id = ?", [r.user_id]);
  }
  console.log(`${pass}/${total} passed; removed the test accounts`);
  await db.end();
}
