// API and browser test: freeing cloud storage needs the Super Admin's
// approval. Run from tests/e2e (see README).
//
// An admin asks to remove old database backups (keep the newest N); nothing
// is deleted until the Super Admin, with System Settings unlocked, approves.
//
// The backups folder holds the real backups, so the test never lets one of
// them go: it adds fake backups dated in the year 2000 (the oldest), asks to
// keep exactly as many as there are real ones, and checks that only the fake
// files would be removed before it approves. It stops if anything else would be.
import { createRequire } from "module";
import crypto from "crypto";
import fs from "fs";
import path from "path";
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
const pw = "Storage!Cleanup2026";
const secret = "JBSWY3DPEHPK3PXP";
const totp = () => {
  const bits = [...secret].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g).map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const hash = crypto.createHmac("sha1", key).update(counter).digest(); const o = hash[hash.length - 1] & 0xf;
  return String((hash.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, "0");
};
const call = (method, p, body, cookie) => fetch("http://localhost:4000/api" + p, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) })
  .then(async (r) => ({ status: r.status, json: await r.json().catch(() => null), cookies: r.headers.getSetCookie?.() ?? [] }));
const cookieOf = (response, name) => (response.cookies.filter((c) => c.startsWith(`${name}=`) && !c.startsWith(`${name}=;`)).pop() ?? "").split(";")[0];

const backupDir = path.resolve(process.env.BACKUP_DIR || path.join(backend, "backups"));
const isBackup = (name) => /^traiski-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}\.sql$/.test(name);
const fakes = ["traiski-2000-01-01-00-00-01.sql", "traiski-2000-01-01-00-00-02.sql"];
const realBefore = fs.readdirSync(backupDir).filter((name) => isBackup(name) && !fakes.includes(name)).sort();
const others = fs.readdirSync(backupDir).filter((name) => !isBackup(name)).sort();

const make = async (username, last, owner) => {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', ?, ?, ?, ?, 'admin', 'active')", [last, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10)]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password, totp_secret, totp_enabled_at) VALUES (?, ?, 0, ?, ?)", [r.insertId, owner ? 1 : 0, owner ? secret : null, owner ? new Date() : null]);
  return r.insertId;
};
const owner = await make("zz.audit.cleanowner", "Cleanowner", true);
const admin = await make("zz.audit.cleanadmin", "Cleanadmin", false);
await agreeToPrivacy(db);
// Requests left by an earlier run would block a new one.
await db.query("DELETE FROM storage_cleanup_requests WHERE status = 'pending' AND requested_by IN (?)", [[owner, admin]]);
for (const name of fakes) fs.writeFileSync(path.join(backupDir, name), "-- fake backup for storage-cleanup.e2e.mjs\n".repeat(100));

const b = await chromium.launch(); const errors = [];
try {
  const keep = realBefore.length;
  check("there are between 3 and 50 real backups, so they can all be kept", keep >= 3 && keep <= 50, keep);

  // --- the admin asks (in the browser) ---
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.cleanadmin"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(4000);
  const adminCookie = (await ctx.cookies()).filter((c) => c.name.startsWith("traiski_")).map((c) => `${c.name}=${c.value}`).join("; ");
  const card = p.getByRole("article", { name: "Cloud storage" });
  check("the card offers 'Ask to remove old backups'", /Free up space/.test(await card.innerText()) && (await card.getByRole("button", { name: "Ask to remove old backups" }).count()) === 1);

  const tooFew = await call("POST", "/admin/storage/cleanup", { keep_newest: 2, reason: "x" }, adminCookie);
  check("keeping fewer than 3 is refused", tooFew.status === 400 && /Keep between 3 and 50/.test(tooFew.json.message), tooFew.json?.message);
  const noReason = await call("POST", "/admin/storage/cleanup", { keep_newest: keep, reason: " " }, adminCookie);
  check("a reason is required", noReason.status === 400 && noReason.json.message === "Reason is required.");
  const asked = await call("POST", "/admin/storage/cleanup", { keep_newest: keep, reason: "Audit test: remove the fake backups" }, adminCookie);
  check("the request is sent: 'Request sent to the Super Admin.'", asked.status === 201 && asked.json.message === "Request sent to the Super Admin.", JSON.stringify(asked.json));
  const id = asked.json?.data?.id;
  check("nothing is deleted on asking", fakes.every((name) => fs.existsSync(path.join(backupDir, name))));
  const twice = await call("POST", "/admin/storage/cleanup", { keep_newest: keep, reason: "again" }, adminCookie);
  check("a second request while one waits is refused", twice.status === 409);
  await new Promise((done) => setTimeout(done, 1500));
  const [[mail]] = await db.query("SELECT COUNT(*) AS n FROM school_mail WHERE user_id = ? AND subject = 'Storage cleanup waiting for your approval.'", [owner]);
  check("the Super Admin is told in School Mail", Number(mail.n) === 1, mail.n);
  const [[askedLog]] = await db.query("SELECT target FROM activity_logs WHERE action = 'Storage cleanup requested' AND actor_id = ? AND created_at >= ?", [admin, startedAt]);
  check("Audit Logs: 'Storage cleanup requested'", /removes 2/.test(askedLog?.target ?? ""), askedLog?.target);

  await p.reload(); await p.waitForTimeout(3500);
  check("the card says it is waiting for the Super Admin", /Waiting for the Super Admin.s approval/.test(await p.getByRole("article", { name: "Cloud storage" }).innerText()));

  // --- only the Super Admin, unlocked, decides ---
  const byAdmin = await call("POST", `/admin/storage/cleanup/${id}/approve`, {}, adminCookie);
  check("an admin cannot approve", byAdmin.status === 403, byAdmin.status);
  const o = await call("POST", "/auth/owner-login", { username: "zz.audit.cleanowner", password: pw });
  let ownerCookie = cookieOf(o, "traiski_token");
  const locked = await call("POST", `/admin/storage/cleanup/${id}/approve`, {}, ownerCookie);
  check("the Super Admin must unlock System Settings first", locked.status === 403 && locked.json.code === "SETTINGS_LOCKED", locked.json?.message);
  const unlocked = await call("POST", "/admin/system/unlock", { password: pw, code: totp() }, ownerCookie);
  ownerCookie = `${ownerCookie}; ${cookieOf(unlocked, "traiski_settings")}`;
  check("unlocked", unlocked.status === 200, unlocked.json?.message);

  // The safety check before anything is deleted.
  const view = await call("GET", "/admin/storage/cleanup", null, ownerCookie);
  const wouldGo = view.json.data.backups.slice(view.json.data.pending.keep_newest).map((item) => item.name);
  const safe = wouldGo.length === fakes.length && wouldGo.every((name) => fakes.includes(name));
  check("only the two fake backups would be removed", safe, wouldGo.join(", "));
  if (!safe) throw new Error("Stopped: a real backup would have been removed.");

  const approved = await call("POST", `/admin/storage/cleanup/${id}/approve`, {}, ownerCookie);
  check("approved: 'Removed 2 old backups ...'", approved.status === 200 && /^Removed 2 old backups, freed/.test(approved.json.message), approved.json?.message);
  check("the fake backups are gone", fakes.every((name) => !fs.existsSync(path.join(backupDir, name))));
  const realAfter = fs.readdirSync(backupDir).filter(isBackup).sort();
  check("every real backup is still there", JSON.stringify(realAfter) === JSON.stringify(realBefore), `${realAfter.length} of ${realBefore.length}`);
  check("the other files in the folder are untouched", JSON.stringify(fs.readdirSync(backupDir).filter((name) => !isBackup(name)).sort()) === JSON.stringify(others));
  const again = await call("POST", `/admin/storage/cleanup/${id}/approve`, {}, ownerCookie);
  check("a decided request cannot be approved again", again.status === 409);
  const [[row]] = await db.query("SELECT status, decided_by, removed_count FROM storage_cleanup_requests WHERE request_id = ?", [id]);
  check("the request records who approved and what was removed", row.status === "approved" && row.decided_by === owner && row.removed_count === 2);
  const [[approvedLog]] = await db.query("SELECT COUNT(*) AS n FROM activity_logs WHERE action = 'Storage cleanup approved' AND actor_id = ? AND created_at >= ?", [owner, startedAt]);
  check("Audit Logs: 'Storage cleanup approved'", Number(approvedLog.n) === 1);

  // --- a rejection deletes nothing ---
  for (const name of fakes) fs.writeFileSync(path.join(backupDir, name), "-- fake\n");
  const second = await call("POST", "/admin/storage/cleanup", { keep_newest: keep, reason: "Audit test: reject this one" }, adminCookie);
  const rejected = await call("POST", `/admin/storage/cleanup/${second.json.data.id}/reject`, { note: "Not yet" }, ownerCookie);
  check("rejected: 'No backups were removed.'", rejected.status === 200 && /No backups were removed/.test(rejected.json.message), rejected.json?.message);
  check("after a rejection the files are all still there", fakes.every((name) => fs.existsSync(path.join(backupDir, name))));

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  await b.close();
  for (const name of fakes) fs.rmSync(path.join(backupDir, name), { force: true });
  await db.query("DELETE FROM storage_cleanup_requests WHERE requested_by IN (?)", [[owner, admin]]);
  const [removed] = await db.query("DELETE FROM activity_logs WHERE action LIKE 'Storage cleanup%' AND actor_id IN (?) AND created_at >= ?", [[owner, admin], startedAt]);
  for (const id of [owner, admin]) {
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [id]);
    await db.query("DELETE FROM users WHERE user_id = ?", [id]);
  }
  console.log(`${pass}/${total} passed; removed the fake backups, the test accounts and ${removed.affectedRows} log rows`);
  await db.end();
}
