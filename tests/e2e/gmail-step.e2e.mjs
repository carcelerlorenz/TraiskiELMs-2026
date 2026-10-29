// Browser test: "Add your Gmail", the login step after the authenticator app.
// Run from tests/e2e (see README).
//
// An account with the app linked and no Gmail is asked for one after its
// code. The Gmail typed is saved only once the code sent to it comes back,
// and from then on "Use another method" offers "Send to your registered
// email". The code really goes out, to the school's own mailbox
// (traiski2000+gmailstep@gmail.com, like recover-gmail.e2e.mjs); the test
// reads it back by trying every 6-digit code against the stored hash.
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { agreeToPrivacy } from "./helpers.mjs";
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
const codeAt = (secret, step) => {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hash = crypto.createHmac("sha1", decode(secret)).update(counter).digest();
  const offset = hash[hash.length - 1] & 0xf;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
};
// Each app code works once, so the second login waits for the next 30 seconds.
let lastStep = 0;
const freshAppCode = async (secret) => {
  let step = Math.floor(Date.now() / 30_000);
  while (step <= lastStep) {
    await new Promise((done) => setTimeout(done, 1000));
    step = Math.floor(Date.now() / 30_000);
  }
  lastStep = step;
  return codeAt(secret, step);
};
// The 6 digits behind sign_in_challenges.code_hash (auth.controller.js hashCode).
const codeFromHash = (challengeId, hash) => {
  for (let n = 0; n < 1_000_000; n++) {
    const code = String(n).padStart(6, "0");
    if (crypto.createHash("sha256").update(`${challengeId}:${code}`).digest("hex") === hash) return code;
  }
  return null;
};

const password = "Audit!GmailStep2026";
const names = ["zz.audit.gmailstep", "zz.audit.gmailtaken"];
const gmail = "traiski2000+gmailstep@gmail.com";
const takenGmail = "traiski2000+gmailtaken@gmail.com";
const secret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
let browser = null;
try {
  await db.query("DELETE FROM users WHERE username IN (?)", [names]);
  const hash = await bcrypt.hash(password, 10);
  const [student] = await db.query(
    "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Gmail', ?, ?, ?, 'student', 'active')",
    [`${names[0]}@srtvhs.edu.ph`, names[0], hash]
  );
  const userId = student.insertId;
  // The app already linked; no mobile number, so the app is the first method.
  await db.query("INSERT INTO user_profiles (user_id, must_change_password, totp_secret, totp_enabled_at) VALUES (?, 0, ?, NOW())", [userId, secret]);
  const [other] = await db.query(
    "INSERT INTO users (first_name, last_name, email, recovery_email, username, password, role, status) VALUES ('Audit', 'Taken', ?, ?, ?, ?, 'student', 'active')",
    [`${names[1]}@srtvhs.edu.ph`, takenGmail, names[1], hash]
  );
  await db.query("INSERT INTO user_profiles (user_id, must_change_password) VALUES (?, 0)", [other.insertId]);
  await agreeToPrivacy(db);

  browser = await chromium.launch();
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  const body = () => page.locator("body").innerText();

  const logIn = async () => {
    await page.goto("http://localhost:5173/", { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    await page.locator("input[autocomplete='username']").fill(names[0]);
    await page.locator("input[type='password']").first().fill(password);
    await page.locator('button:has-text("Log in")').first().click();
    await page.waitForTimeout(2500);
  };

  // --- the first login after the app: asked for a Gmail ---
  await logIn();
  check("the code step asks for the app code", /authenticator/i.test(await body()), (await body()).split("\n").slice(0, 4).join(" | "));
  check("no Gmail yet, so no 'Send to your registered email'", !/Send to your registered email/.test(await body()));
  await page.locator("input[autocomplete='one-time-code']").fill(await freshAppCode(secret));
  await page.keyboard.press("Enter");
  await page.waitForTimeout(3000);
  let text = await body();
  check("after the code: 'Insert your Gmail for authentication'", /Insert your Gmail for authentication/.test(text), text.split("\n").slice(0, 6).join(" | "));
  check("the portal has not opened", !/My subjects/.test(text));

  await page.locator("#gmail-address").fill("juan@yahoo.com");
  await page.locator('button:has-text("Send code")').click();
  await page.waitForTimeout(800);
  check("a non-Gmail address is refused", /ends in @gmail\.com/.test(await body()));

  await page.locator("#gmail-address").fill(takenGmail);
  await page.locator('button:has-text("Send code")').click();
  await page.waitForTimeout(2000);
  check("a Gmail another account has is refused", /already used by another account/.test(await body()));

  // --- the real code, to the school's own mailbox ---
  await page.locator("#gmail-address").fill(gmail);
  await page.locator('button:has-text("Send code")').click();
  await page.waitForTimeout(6000);
  text = await body();
  check("the code is sent and the address shown masked", /Code sent to/.test(text) && !text.includes(gmail), text.split("\n").slice(0, 8).join(" | "));
  const [[challenge]] = await db.query("SELECT challenge_id, gmail, code_hash FROM sign_in_challenges WHERE user_id = ? ORDER BY created_at DESC LIMIT 1", [userId]);
  check("the challenge remembers which Gmail the code went to", challenge?.gmail === gmail, challenge?.gmail);
  const code = codeFromHash(challenge.challenge_id, challenge.code_hash);
  check("the code is stored hashed", Boolean(code) && !challenge.code_hash.includes(code));
  const [[before]] = await db.query("SELECT recovery_email FROM users WHERE user_id = ?", [userId]);
  check("nothing is saved before the code comes back", before.recovery_email === null);

  await page.locator("#gmail-code").fill(code === "000000" ? "111111" : "000000");
  await page.locator('button:has-text("Confirm Gmail")').click();
  await page.waitForTimeout(1500);
  check("a wrong code: 'Incorrect code. 4 attempts remaining.'", /Incorrect code\. 4 attempts remaining\./.test(await body()));

  await page.locator("#gmail-code").fill(code);
  await page.locator('button:has-text("Confirm Gmail")').click();
  await page.waitForTimeout(3000);
  text = await body();
  check("the right code: 'Your account is ready'", /Your account is ready/.test(text) && /Your Gmail is saved/.test(text), text.split("\n").slice(0, 8).join(" | "));
  check("it explains 'Use another method' sends to the registered email", /Use another method/.test(text) && /registered email/.test(text));
  check("the step trail has reached Done", /Add Gmail\s*\(done\)/.test(text) || /Add Gmail[\s\S]*Done/.test(text));
  const [[after]] = await db.query("SELECT recovery_email FROM users WHERE user_id = ?", [userId]);
  check("the Gmail is saved on the account", after.recovery_email === gmail, after.recovery_email);
  const [[logged]] = await db.query("SELECT target FROM activity_logs WHERE action = 'Personal Gmail added' AND actor_id = ? ORDER BY log_id DESC LIMIT 1", [userId]);
  check("the Audit Log records 'Personal Gmail added', masked", logged?.target === `${names[0]} • t•••••p@gmail.com`, logged?.target);

  await page.locator('button:has-text("Continue to Portal")').click();
  await page.waitForTimeout(3500);
  check("Continue to Portal opens the portal", /My subjects|Dashboard/.test(await body()), page.url());

  // --- the next login: the Gmail is offered, and not asked for again ---
  await page.evaluate(() => fetch("/api/auth/logout", { method: "POST", credentials: "include", headers: { "X-Requested-With": "TraiSki" } }).catch(() => {}));
  await context.clearCookies();
  await page.evaluate(() => localStorage.clear());
  await logIn();
  const another = page.getByRole("button", { name: "Use another method" });
  if (await another.count()) await another.first().click();
  await page.waitForTimeout(600);
  text = await body();
  check("'Use another method' offers 'Send to your registered email'", /Send to your registered email/.test(text), text.split("\n").slice(0, 14).join(" | "));
  check("it names the masked Gmail under it", /6-digit code to t•+p@gmail\.com/.test(text));
  // Back to the app code (the list closes again on a second click).
  if (await another.count()) await another.first().click();
  await page.locator("input[autocomplete='one-time-code']").fill(await freshAppCode(secret));
  await page.keyboard.press("Enter");
  await page.waitForTimeout(3500);
  text = await body();
  check("with a Gmail saved the step is not asked again", !/Insert your Gmail/.test(text) && /My subjects|Dashboard/.test(text), text.split("\n").slice(0, 4).join(" | "));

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
