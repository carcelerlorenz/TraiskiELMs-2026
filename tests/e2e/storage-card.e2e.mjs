// Browser test: Admin Dashboard > Cloud storage, and "Storage almost full" in
// the Audit Logs. Run from tests/e2e (see README).
//
// The card shows how much of STORAGE_LIMIT_GB the uploads, database and
// backups use. The warning look is checked with a faked answer; the Audit Log
// entry by running the check with a limit small enough to be "almost full".
import { createRequire } from "module";
import { fileURLToPath, pathToFileURL } from "url";
import { agreeToPrivacy } from "./helpers.mjs";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const bcrypt = require("bcrypt");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };
const pw = "Storage!Card2026x";
const username = "zz.audit.storage";
const startedAt = new Date(Date.now() - 2000);
await db.query("DELETE FROM users WHERE username = ?", [username]);
const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Storage', ?, ?, ?, 'admin', 'active')", [`${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10)]);
await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, 0, 0)", [r.insertId]);
await agreeToPrivacy(db);
const b = await chromium.launch(); const errors = [];
try {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill(username); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(4000);
  let card = await p.getByRole("article", { name: "Cloud storage" }).innerText();
  check("the dashboard shows Cloud storage with % used", /Cloud storage/.test(card) && /\d+(\.\d)?% used/.test(card), card.replace(/\n/g, " | "));
  check("it shows used of limit and the three parts", / of \d+\.\d+ GB/.test(card) && /Files/.test(card) && /Database/.test(card) && /Backups/.test(card));
  check("no warning while there is room", !/almost full|% full/.test(card));

  // The warning look, from a faked answer at 85%.
  const gb = 1024 ** 3;
  await p.route("**/api/admin/storage", (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify({ success: true, data: { limit: 20 * gb, used: 17 * gb, percent: 85, level: "warning", warn_percent: 80, parts: { files: 12 * gb, database: gb, backups: 4 * gb }, checked_at: new Date().toISOString() } }) }));
  await p.locator("aside").getByRole("button", { name: "Audit Logs", exact: true }).click(); await p.waitForTimeout(800);
  await p.locator("aside").getByRole("button", { name: "Dashboard", exact: true }).click(); await p.waitForTimeout(1500);
  card = await p.getByRole("article", { name: "Cloud storage" }).innerText();
  check("at 85%: 'Storage is over 80% full'", /85% used/.test(card) && /Storage is over 80% full/.test(card), card.replace(/\n/g, " | "));
  check("it says to tell the System Owner, with a link to the Audit Logs", /System Owner/.test(card) && /See Audit Logs/.test(card));
  check("'Needs your attention' starts with 'Cloud storage is 85% full'", /Needs your attention\s*Cloud storage is 85% full/.test(await p.locator("main").innerText()));
  await p.screenshot({ path: "storage-warning.png", fullPage: false });
  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  await b.close();
}

// The Audit Log entry: the check with a limit just above what is used now.
process.env.STORAGE_LIMIT_GB = "0.0001";
const { checkStorage } = await import(pathToFileURL(backend + "/src/utils/storageUsage.js").href);
const status = await checkStorage();
check("a tiny limit reads as critical", status?.level === "critical", status?.percent);
const [[logged]] = await db.query("SELECT action, target, category FROM activity_logs WHERE action LIKE 'Storage almost full%' AND created_at >= ? ORDER BY log_id DESC LIMIT 1", [startedAt]);
check("'Storage almost full (critical)' is in the Audit Logs (System)", logged?.action === "Storage almost full (critical)" && logged.category === "System" && /% used: .* of .*files .*database .*backups/.test(logged.target), JSON.stringify(logged));
await checkStorage();
const [[count]] = await db.query("SELECT COUNT(*) AS n FROM activity_logs WHERE action LIKE 'Storage almost full%' AND created_at >= ?", [startedAt]);
check("checking again the same day does not log it twice", Number(count.n) === 1, count.n);
const [removed] = await db.query("DELETE FROM activity_logs WHERE action LIKE 'Storage almost full%' AND created_at >= ?", [startedAt]);
await db.query("DELETE FROM user_profiles WHERE user_id = ?", [r.insertId]);
await db.query("DELETE FROM users WHERE user_id = ?", [r.insertId]);
console.log(`${pass}/${total} passed; removed the test account and ${removed.affectedRows} log rows`);
await db.end();
process.exit(0);
