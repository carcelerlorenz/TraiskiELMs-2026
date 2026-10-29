// Browser + API test: getting back into an account with a code sent to the
// personal Gmail. Run from tests/e2e (see README).
//
// The code is kept hashed, lasts RECOVERY_CODE_EXPIRY_MINUTES, works once,
// allows five wrong tries, and cannot be asked for more than three times in
// 15 minutes. Only the masked address ever reaches the page.
//
// Codes really are emailed, so the test account uses a plus-address on the
// school's own mailbox (traiski2000+audit@gmail.com): it lands in that inbox
// and is easy to filter out.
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

const minutes = Math.max(1, Math.min(60, Number.parseInt(process.env.RECOVERY_CODE_EXPIRY_MINUTES ?? "5", 10) || 5));
const api = "http://localhost:4000/api";
const call = (path, body) =>
  fetch(api + path, { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki" }, body: JSON.stringify(body) })
    .then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));

// The code is only ever stored hashed. The test finds it the way nobody else
// can be bothered to: by hashing all million and matching.
const findCode = (challengeId, hash) => {
  for (let n = 0; n < 1_000_000; n += 1) {
    const guess = String(n).padStart(6, "0");
    if (crypto.createHash("sha256").update(`${challengeId}:${guess}`).digest("hex") === hash) return guess;
  }
  return null;
};

const withGmail = "zz.audit.gmailrec";
const without = "zz.audit.nogmail";
const gmail = "traiski2000+audit@gmail.com";
const pw = "Audit!Recover2026x";
let browser = null;
try {
  const make = async (username, recoveryEmail) => {
    await db.query("DELETE FROM users WHERE username = ?", [username]);
    const [row] = await db.query(
      "INSERT INTO users (first_name, last_name, email, username, password, role, status, recovery_email) VALUES ('Audit', 'Recover', ?, ?, ?, 'student', 'active', ?)",
      [`${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), recoveryEmail]
    );
    const info = await fetch(`${api}/auth/privacy`).then((r) => r.json());
    await db.query(
      "INSERT INTO user_profiles (user_id, must_change_password, privacy_version, privacy_accepted_at) VALUES (?, 0, ?, NOW())",
      [row.insertId, info.data.version]
    );
    return row.insertId;
  };
  const userId = await make(withGmail, gmail);
  await make(without, null);

  // ----------------------------------------------------- the option shows
  const started = await call("/auth/recover/start", { identifier: withGmail });
  check("the account offers its Gmail", started.json.data?.methods?.gmail != null, JSON.stringify(started.json.data?.methods));
  check("only the masked Gmail is sent to the page", started.json.data.methods.gmail !== gmail && /@gmail\.com$/.test(started.json.data.methods.gmail), started.json.data.methods.gmail);
  check("the full address never leaves the server", !JSON.stringify(started.json).includes(gmail));
  const challenge = started.json.data.challenge;

  const noGmail = await call("/auth/recover/start", { identifier: without });
  check("an account with no Gmail is not offered one", noGmail.json.data?.methods?.gmail == null, JSON.stringify(noGmail.json.data?.methods));

  // ----------------------------------------------------- sending a code
  const sent = await call("/auth/recover/gmail", { challenge });
  check("Send code is accepted and really emails", sent.status === 200, JSON.stringify(sent.json?.message));
  check("the page is told the masked address and how long it lasts", sent.json.data?.sent_to?.endsWith("@gmail.com") && sent.json.data.expires_minutes === minutes, JSON.stringify(sent.json?.data));
  check(`the code lasts ${minutes} minutes, from one setting`, sent.json.data.expires_minutes === minutes);

  const [[row]] = await db.query("SELECT code_hash, sent_via, code_expires_at, attempts FROM password_reset_challenges WHERE challenge_id = ?", [challenge]);
  check("the code is kept hashed, never in the clear", Boolean(row.code_hash) && row.code_hash.length === 64);
  check("it is recorded as having gone to the Gmail", row.sent_via === "gmail", String(row.sent_via));
  const code = findCode(challenge, row.code_hash);
  check("the stored hash is of a 6-digit code", Boolean(code), String(code));

  // ----------------------------------------------------- wrong codes
  const wrong = String((Number(code) + 1) % 1_000_000).padStart(6, "0");
  const firstWrong = await call("/auth/recover/verify", { challenge, code: wrong, method: "sms" });
  check("a wrong code is refused with a count of tries left", firstWrong.status === 401 && /attempts? remaining/.test(firstWrong.json.message), JSON.stringify(firstWrong.json?.message));
  for (let i = 0; i < 3; i += 1) await call("/auth/recover/verify", { challenge, code: wrong, method: "sms" });
  const fifth = await call("/auth/recover/verify", { challenge, code: wrong, method: "sms" });
  check("five wrong tries means a new code is needed", fifth.status === 401 && /new code/i.test(fifth.json.message), `${fifth.status} ${JSON.stringify(fifth.json?.message)}`);
  const afterLock = await call("/auth/recover/verify", { challenge, code, method: "sms" });
  check("even the right code is refused once the tries are used up", afterLock.status === 429, String(afterLock.status));

  // ----------------------------------------------------- a fresh code works
  await db.query("UPDATE password_reset_challenges SET last_sent_at = NOW() - INTERVAL 2 MINUTE WHERE challenge_id = ?", [challenge]);
  const again = await call("/auth/recover/gmail", { challenge });
  check("a new code can be asked for after that", again.status === 200, JSON.stringify(again.json?.message));
  const [[row2]] = await db.query("SELECT code_hash FROM password_reset_challenges WHERE challenge_id = ?", [challenge]);
  const code2 = findCode(challenge, row2.code_hash);
  check("the new code is a different one", code2 && code2 !== code);
  const good = await call("/auth/recover/verify", { challenge, code: code2, method: "sms" });
  check("the right code is accepted", good.status === 200, JSON.stringify(good.json?.message));
  const reuse = await call("/auth/recover/verify", { challenge, code: code2, method: "sms" });
  check("the same code cannot be used twice", reuse.status !== 200, String(reuse.status));
  const saved = await call("/auth/recover/password", { challenge, password: "Audit!Brand2026new" });
  check("it leads on to choosing a new password", saved.status === 200, JSON.stringify(saved.json?.message));

  // ----------------------------------------------------- expiry
  const second = await call("/auth/recover/start", { identifier: withGmail });
  const ch2 = second.json.data.challenge;
  await call("/auth/recover/gmail", { challenge: ch2 });
  const [[row3]] = await db.query("SELECT code_hash FROM password_reset_challenges WHERE challenge_id = ?", [ch2]);
  const code3 = findCode(ch2, row3.code_hash);
  // Wind the clock past its life rather than waiting it out.
  await db.query("UPDATE password_reset_challenges SET code_expires_at = NOW() - INTERVAL 1 SECOND WHERE challenge_id = ?", [ch2]);
  const stale = await call("/auth/recover/verify", { challenge: ch2, code: code3, method: "sms" });
  check(`a code stops working after ${minutes} minutes`, stale.status === 400 && stale.json.code === "CODE_EXPIRED", JSON.stringify(stale.json));

  // ----------------------------------------------------- the two limits
  const tooSoon = await call("/auth/recover/gmail", { challenge: ch2 });
  check("asking again within 60 seconds is refused", tooSoon.status === 429 && /\d+ seconds/.test(tooSoon.json.message), JSON.stringify(tooSoon.json?.message));

  // Keep asking, stepping past the 60-second wait each time, until the
  // 15-minute cap stops it. Counted from the account's sends, so codes on an
  // earlier challenge count too.
  const [[before]] = await db.query(
    "SELECT COALESCE(SUM(sends), 0) AS sends FROM password_reset_challenges WHERE user_id = ? AND sent_via = 'gmail' AND last_sent_at > NOW() - INTERVAL 15 MINUTE",
    [userId]
  );
  let stopped = null; let more = 0;
  for (let i = 0; i < 5 && !stopped; i += 1) {
    await db.query("UPDATE password_reset_challenges SET last_sent_at = NOW() - INTERVAL 2 MINUTE WHERE challenge_id = ?", [ch2]);
    const next = await call("/auth/recover/gmail", { challenge: ch2 });
    if (next.status === 429 && /15 minutes/.test(next.json.message)) stopped = next;
    else more += 1;
  }
  check("codes to a Gmail are capped at three in 15 minutes", Boolean(stopped), stopped ? JSON.stringify(stopped.json.message) : "never stopped");
  check("the cap counts the account's codes, not one request", Number(before.sends) + more <= 3, `${before.sends} already + ${more} more`);

  // ----------------------------------------------------- the page itself
  browser = await chromium.launch();
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1400, height: 1050 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await page.locator("text=Can't access your account?").first().click();
  await page.waitForTimeout(800);
  await page.locator("#recover-identifier").fill(withGmail);
  await page.locator('button:has-text("Next")').first().click();
  await page.waitForTimeout(2500);

  let body = await page.locator("body").innerText();
  check('the page offers "Send to my registered email"', /Send to my registered email/.test(body), body.split("\n").slice(0, 8).join(" | "));
  check("it shows the masked Gmail under it", /•{3,}\S*@gmail\.com/.test(body), (body.match(/\S*@gmail\.com/) ?? ["(none)"])[0]);
  check("the authenticator option is untouched", /Enter a code from my authenticator app/.test(body) || !/authenticator/i.test(body));

  await page.locator('label:has-text("Send to my registered email")').click();
  await page.waitForTimeout(600);
  body = await page.locator("body").innerText();
  check("choosing it explains what will happen", /We'll send a 6-digit code to/.test(body), body.split("\n").find((l) => /6-digit/.test(l)) ?? "");
  check('and offers "Send code"', (await page.locator('button:has-text("Send code")').count()) > 0);

  // The account with no Gmail only has the authenticator-less list.
  await page.goto("http://localhost:5173/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await page.locator("text=Can't access your account?").first().click();
  await page.waitForTimeout(800);
  await page.locator("#recover-identifier").fill(without);
  await page.locator('button:has-text("Next")').first().click();
  await page.waitForTimeout(2500);
  check("an account with no Gmail never sees the option", !/Send to my registered email/.test(await page.locator("body").innerText()));

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  if (browser) await browser.close();
  const [rows] = await db.query("SELECT user_id FROM users WHERE username IN (?)", [[withGmail, without]]);
  for (const r of rows) {
    await db.query("DELETE FROM password_reset_challenges WHERE user_id = ?", [r.user_id]);
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [r.user_id]);
    await db.query("DELETE FROM users WHERE user_id = ?", [r.user_id]);
  }
  console.log(`${pass}/${total} passed; removed the test accounts`);
  await db.end();
}
