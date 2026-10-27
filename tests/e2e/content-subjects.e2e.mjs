// Browser test: Admin Dashboard "Submissions by subject" and Content Monitoring
// use each class's CURRENT subject, leave out archived subjects and classes,
// and list active subjects with no assignments as "No assignments yet".
// Run from tests/e2e (see README).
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
const pw = "Subjects!Check2026";
const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Subjectadmin', 'zz.audit.subadmin@srtvhs.edu.ph', 'zz.audit.subadmin', ?, 'admin', 'active')", [await bcrypt.hash(pw, 10)]);
const admin = r.insertId;
await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, 0, 0)", [admin]);
await agreeToPrivacy(db);
await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'off') ON DUPLICATE KEY UPDATE setting_value = 'off'");
const b = await chromium.launch(); const errors = [];
try {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.subadmin"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(4000);
  const cookie = (await ctx.cookies()).filter((c) => c.name.startsWith("traiski_")).map((c) => `${c.name}=${c.value}`).join("; ");
  const content = (await (await fetch("http://localhost:4000/api/admin/content", { headers: { "X-Requested-With": "TraiSki", Cookie: cookie } })).json()).data;
  const archived = ["Oral Communication", "Personal Development", "Pre-Calculus", "Earth and Life Science", "General Biology 1", "21st Century Literature"];
  check("Content Monitoring: nothing under an archived subject", !content.some((item) => archived.includes(item.subject_name)), [...new Set(content.map((i) => i.subject_name))].join(", "));
  check("moved assignments show under Effective Communication", content.some((item) => item.source === "assignments" && item.subject_name === "Effective Communication"));
  const [[stale]] = await db.query(`SELECT COUNT(*) n FROM assignments a JOIN classes c ON c.class_id = a.class_id WHERE c.status = 'active' AND a.subject_id <> c.subject_id`);
  check("(the old saved subject on those assignments differs, which is why)", Number(stale.n) > 0, String(stale.n));

  const text = await p.locator("main").first().innerText();
  const card = text.slice(text.indexOf("Submissions by subject"));
  check("Dashboard: Effective Communication, General Science, Biology 2 listed", ["Effective Communication", "General Science", "Biology 2"].every((n) => card.includes(n)));
  check("Dashboard: no archived subjects", !archived.some((n) => card.includes(n)), archived.filter((n) => card.includes(n)).join(", "));
  check("Dashboard: 'No assignments yet' for subjects without any", /Biology 1[\s\S]{0,60}No assignments yet/.test(card));
  await p.screenshot({ path: "screenshots/submissions-by-subject.png", fullPage: true });
  await ctx.close();
} finally {
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const table of ["school_mail", "sign_in_challenges", "user_sessions", "login_events", "notifications", "user_profiles"]) await db.query(`DELETE FROM ${table} WHERE user_id = ?`, [admin]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id = ?", [admin]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.subadmin%' OR bucket = ?", [`login-user:${admin}`]);
  console.log(`${pass}/${total} passed; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
