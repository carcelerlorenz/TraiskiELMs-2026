// Browser test: System Settings lock (password + authenticator code, 5 minutes, server-checked). Run from tests/e2e (see README).
import { createRequire } from "module";
import crypto from "crypto";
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
const pw = "Settings!Lock2026x";
const secret = "JBSWY3DPEHPK3PXP";
// The authenticator app's current code (same as backend/src/utils/totp.js).
const totp = () => {
  const bits = [...secret].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g).map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const hash = crypto.createHmac("sha1", key).update(counter).digest(); const o = hash[hash.length - 1] & 0xf;
  return String((hash.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, "0");
};
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) })
  .then(async (r) => ({ status: r.status, json: await r.json().catch(() => null), cookies: r.headers.getSetCookie?.() ?? [] }));
const cookieOf = (response, name) => (response.cookies.filter((c) => c.startsWith(`${name}=`) && !c.startsWith(`${name}=;`)).pop() ?? "").split(";")[0];
const make = async (username, last, owner, app) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', ?, ?, ?, ?, 'admin', 'active')", [last, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10)]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password, totp_secret, totp_enabled_at) VALUES (?, ?, 0, ?, ?)", [r.insertId, owner ? 1 : 0, app ? secret : null, app ? new Date() : null]);
  return r.insertId;
};
await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.lock%'");
const owner = await make("zz.audit.lockowner", "Lockowner", true, true);
const admin = await make("zz.audit.lockadmin", "Lockadmin", false, false);
const ids = [owner, admin];
await agreeToPrivacy(db);
const [[before]] = await db.query("SELECT setting_value FROM app_settings WHERE setting_key = 'otp_channel'").catch(() => [[null]]);
const b = await chromium.launch(); const errors = [];
try {
  const o = await call("POST", "/auth/owner-login", { username: "zz.audit.lockowner", password: pw });
  const session = cookieOf(o, "traiski_token");
  const locked = await call("GET", "/admin/system", null, session);
  check("settings refused while locked: 'System Settings locked.'", locked.status === 403 && locked.json.code === "SETTINGS_LOCKED" && locked.json.message === "System Settings locked.");
  const lockedPut = await call("PUT", "/admin/system/otp-channel", { channel: "off" }, session);
  check("a change refused while locked (checked on the server)", lockedPut.status === 403);
  const wrong = await call("POST", "/admin/system/unlock", { password: pw, code: totp() === "000000" ? "111111" : "000000" }, session);
  check("wrong code: 'Incorrect password or code.'", wrong.status === 401 && wrong.json.message === "Incorrect password or code.");
  const [[failLog]] = await db.query("SELECT COUNT(*) n FROM activity_logs WHERE created_at >= ? AND action = 'System Settings unlock failed'", [startedAt]);
  check("audit log: 'System Settings unlock failed'", Number(failLog.n) === 1);
  const ok = await call("POST", "/admin/system/unlock", { password: pw, code: totp() }, session);
  const unlock = cookieOf(ok, "traiski_settings");
  check("password + code: unlocked for 5 minutes", ok.status === 200 && Boolean(unlock) && ok.json.data.minutes === 5);
  const both = `${session}; ${unlock}`;
  const open = await call("GET", "/admin/system", null, both);
  check("unlocked: settings load", open.status === 200);
  const put = await call("PUT", "/admin/system/otp-channel", { channel: before?.setting_value ?? null }, both);
  check("unlocked: a change is accepted", put.status === 200);
  const other = await call("POST", "/auth/owner-login", { username: "zz.audit.lockowner", password: pw });
  const otherSession = cookieOf(other, "traiski_token");
  const reused = await call("GET", "/admin/system", null, `${otherSession}; ${unlock}`);
  check("the unlock works only for the session that unlocked", reused.status === 403);
  const lockNow = await call("POST", "/admin/system/lock", null, `${otherSession}; ${unlock}`);
  check("lock clears the unlock", lockNow.status === 200 && lockNow.cookies.some((c) => c.startsWith("traiski_settings=;")));
  const a = await call("POST", "/auth/login", { username: "zz.audit.lockadmin", password: pw });
  const adminTry = await call("POST", "/admin/system/unlock", { password: pw, code: "123456" }, cookieOf(a, "traiski_token"));
  check("an Admin can't unlock System Settings", adminTry.status === 403);
  // no authenticator: link one first
  await db.query("UPDATE user_profiles SET totp_secret = NULL, totp_enabled_at = NULL WHERE user_id = ?", [owner]);
  const noApp = await call("POST", "/admin/system/unlock", { password: pw, code: "123456" }, otherSession);
  check("no authenticator: 'Link an authenticator app first.'", noApp.status === 409 && noApp.json.code === "LINK_REQUIRED");
  await db.query("UPDATE user_profiles SET totp_secret = ?, totp_enabled_at = NOW(), totp_last_step = NULL WHERE user_id = ?", [secret, owner]);
  // lockout: wrong tries count toward the account lock
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.lock%' OR bucket = ?", [`login-user:${owner}`]);
  let last; for (let i = 0; i < 5; i++) last = await call("POST", "/admin/system/unlock", { password: "Wrong!Pass2026x", code: "000000" }, otherSession);
  check("5 wrong tries: 'Too many attempts. Try again in 5 minutes.'", last.status === 429 && last.json.message === "Too many attempts. Try again in 5 minutes.", last.json?.message);
  const loginLocked = await call("POST", "/auth/owner-login", { username: "zz.audit.lockowner", password: pw });
  check("the same lock stops the login", loginLocked.status === 429);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.lock%' OR bucket = ?", [`login-user:${owner}`]);

  // the page
  await db.query("UPDATE user_profiles SET totp_last_step = NULL WHERE user_id = ?", [owner]);
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  const spot = p.locator("span[aria-hidden=true].fixed.bottom-0.right-0");
  for (let i = 0; i < 6; i += 1) { await spot.click(); await p.waitForTimeout(120); }
  const dialog = p.getByRole("dialog", { name: "System owner login" });
  await dialog.locator("input").first().fill("zz.audit.lockowner"); await dialog.locator("#owner-password").fill(pw);
  await dialog.getByRole("button", { name: /Log in/ }).click(); await p.waitForTimeout(3500);
  await p.locator("aside").getByRole("button", { name: "System Settings", exact: true }).click(); await p.waitForTimeout(1500);
  check("opening: 'Verify to unlock System Settings' with password and code", await p.getByRole("dialog", { name: "Verify to unlock System Settings" }).isVisible() && await p.locator("#settings-password").isVisible() && await p.locator("#settings-code").isVisible());
  await p.getByRole("button", { name: "Cancel" }).click(); await p.waitForTimeout(300);
  check("Cancel: the page stays locked", /System Settings locked/.test(await p.locator("main").innerText()) && !/Login code/.test(await p.locator("main").innerText()));
  await p.getByRole("button", { name: "Unlock", exact: true }).click(); await p.waitForTimeout(300);
  await p.locator("#settings-password").fill(pw); await p.locator("#settings-code").fill(totp());
  await p.getByRole("dialog").getByRole("button", { name: "Unlock", exact: true }).click(); await p.waitForTimeout(2500);
  const unlockedText = await p.locator("main").innerText();
  check("unlocked: settings shown with 'Unlocked · locks in 4:5x' countdown", /Unlocked · locks in [45]:\d\d/.test(unlockedText) && /Login code/.test(unlockedText), (unlockedText.match(/Unlocked[^\n]*/) ?? [""])[0]);
  await p.screenshot({ path: "settings-unlocked.png" });
  await p.locator("aside").getByRole("button", { name: "Dashboard", exact: true }).click(); await p.waitForTimeout(1200);
  await p.locator("aside").getByRole("button", { name: "System Settings", exact: true }).click(); await p.waitForTimeout(1500);
  check("leaving the page locks it again", await p.getByRole("dialog", { name: "Verify to unlock System Settings" }).isVisible());
  await ctx.close();
} finally {
  if (before) await db.query("UPDATE app_settings SET setting_value = ? WHERE setting_key = 'otp_channel'", [before.setting_value]);
  else await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const t of ["school_mail", "user_sessions", "login_events", "authenticator_backup_codes", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.lock%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%zz.audit.lock%' OR target LIKE '%Lockowner%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; removed the test accounts and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
