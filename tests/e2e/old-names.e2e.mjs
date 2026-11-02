// Browser test: no old sections or subjects left in live data and pages (after
// the schedule import): announcements, Peer Learning (student, teacher, admin),
// notifications, chat, profiles; announcements follow their class when it is
// archived and restored. Run from tests/e2e (see README).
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
const pw = "Names!Check2026";
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
const make = async (username, first, last, role) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, ?, 'active')", [first, last, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, 0, 0)", [r.insertId]);
  return r.insertId;
};
const admin = await make("zz.audit.onadmin", "Audit", "Namesadmin", "admin");
const student = await make("zz.audit.onstudent", "Audit", "Namesstudent", "student");
const teacher = await make("zz.audit.onteacher", "Audit", "Namesteacher", "teacher");
const ids = [admin, student, teacher];
const [edison] = await db.query("SELECT class_id FROM classes WHERE name = 'EDISON' AND status = 'active'");
await db.query("INSERT INTO class_enrollments (class_id, student_id) VALUES ?", [edison.map((c) => [c.class_id, student])]);
const [[subject]] = await db.query("SELECT subject_id FROM subjects WHERE subject_name = 'Biology 1'");
const [testClass] = await db.query("INSERT INTO classes (name, subject_id, teacher_id, status) VALUES ('EDISON', ?, ?, 'active')", [subject.subject_id, teacher]);
const [testNote] = await db.query("INSERT INTO announcements (created_by, title, content, audience, class_id, status) VALUES (?, 'Audit note', 'Audit note', 'EDISON', ?, 'published')", [teacher, testClass.insertId]);
await agreeToPrivacy(db);
await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'off') ON DUPLICATE KEY UPDATE setting_value = 'off'");
const old = /STEM 11-[ABC]|Oral Communication|Personal Development|Pre-Calculus|Earth and Life Science|General Biology 1|21st Century Literature|Prelim|Midterm|Pre-final/;
const b = await chromium.launch(); const errors = [];
try {
  // Live data (the Audit Logs and archived items are records; they keep their names).
  const [live] = await db.query(`SELECT 'announcement' k, CONCAT(title, ' ', content, ' ', audience) t FROM announcements WHERE archived_at IS NULL AND announcement_id <> ?
    UNION ALL SELECT 'notification', CONCAT(title, ' ', message) FROM notifications
    UNION ALL SELECT 'chat', body FROM chat_messages UNION ALL SELECT 'conversation', name FROM conversations
    UNION ALL SELECT 'help request', subject FROM support_concerns
    UNION ALL SELECT 'profile', CONCAT(COALESCE(class_name, ''), ' ', COALESCE(assignment, '')) FROM user_profiles`, [testNote.insertId]);
  const leftover = live.filter((row) => old.test(row.t));
  check("announcements, notifications, chat, help requests and profiles: no old names", leftover.length === 0, leftover.slice(0, 3).map((r) => `${r.k}: ${r.t.slice(0, 50)}`).join(" | "));
  const [[unarchived]] = await db.query("SELECT COUNT(*) n FROM announcements a JOIN classes c ON c.class_id = a.class_id WHERE c.status = 'inactive' AND a.archived_at IS NULL");
  check("every announcement of an archived class is archived (kept, not deleted)", Number(unarchived.n) === 0);
  const [[kept]] = await db.query("SELECT COUNT(*) n FROM announcements WHERE archived_at IS NOT NULL");
  check("archived announcements are still in the database", Number(kept.n) >= 10, String(kept.n));
  const [[badPosts]] = await db.query("SELECT COUNT(*) n FROM discussions d JOIN subjects s ON s.subject_id = d.subject_id WHERE s.status <> 'active'");
  check("Peer Learning posts all sit under current subjects", Number(badPosts.n) === 0);

  const cookieOf = async (username) => {
    const r = await fetch("http://localhost:4000/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki" }, body: JSON.stringify({ username, password: pw }) });
    return r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop();
  };
  const sc = await cookieOf("zz.audit.onstudent");
  const board = (await call("GET", "/discussions", null, sc)).json.data;
  const names = board.subjects.map((x) => x.subject_name).sort();
  const expected = (await db.query("SELECT DISTINCT s.subject_name FROM classes c JOIN subjects s ON s.subject_id = c.subject_id JOIN class_enrollments e ON e.class_id = c.class_id WHERE e.student_id = ? AND c.status = 'active' AND s.status = 'active'", [student]))[0].map((x) => x.subject_name).sort();
  check("student's Peer Learning subjects: only the current subjects of their section", names.length > 0 && JSON.stringify(names) === JSON.stringify(expected), names.join(", "));
  check("student's posts: only in those subjects", board.discussions.length > 0 && board.discussions.every((d) => names.includes(d.subject_name)));
  check("no archived or old subject in the student's filter", !names.some((n) => old.test(n)));

  // Announcements follow the class.
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.onadmin"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(4000);
  const cookie = (await ctx.cookies()).filter((c) => c.name.startsWith("traiski_")).map((c) => `${c.name}=${c.value}`).join("; ");
  const noteState = async () => (await db.query("SELECT archived_at IS NOT NULL a FROM announcements WHERE announcement_id = ?", [testNote.insertId]))[0][0].a;
  check("a class's announcement shows in the history", (await call("GET", "/announcements", null, cookie)).json.data.some((a) => a.title === "Audit note"));
  await call("POST", "/admin/archives/archive", { type: "Class", id: String(testClass.insertId) }, cookie);
  check("archiving the class archives its announcement (hidden, kept)", Number(await noteState()) === 1 && !(await call("GET", "/announcements", null, cookie)).json.data.some((a) => a.title === "Audit note"));
  await call("POST", "/admin/archives/restore", { type: "Class", id: String(testClass.insertId) }, cookie);
  check("restoring the class brings it back", Number(await noteState()) === 0 && (await call("GET", "/announcements", null, cookie)).json.data.some((a) => a.title === "Audit note"));

  // The pages.
  await p.locator("aside").getByRole("button", { name: "Announcements", exact: true }).click(); await p.waitForTimeout(1500);
  const text = await p.locator("main").first().innerText();
  check("Announcements page: no old sections or subjects", !old.test(text.replace(/Audit note/g, "")), (text.match(old) ?? [""])[0]);
  await p.locator("aside").getByRole("button", { name: "Peer Moderation", exact: true }).click(); await p.waitForTimeout(1800);
  const options = await p.getByRole("combobox", { name: /Subject/i }).locator("option").allInnerTexts().catch(() => []);
  check("Peer Moderation filter: current subjects only (and All subjects)", options.length > 1 && options[0] === "All subjects" && !options.some((o) => old.test(o)) && options.includes("Effective Communication"), options.join(", "));
  await p.screenshot({ path: "screenshots/old-names-peer-moderation.png" });
  await ctx.close();
} finally {
  await db.query("DELETE FROM announcements WHERE class_id = ?", [testClass.insertId]);
  await db.query("DELETE FROM classes WHERE class_id = ?", [testClass.insertId]);
  await db.query("DELETE FROM class_enrollments WHERE student_id = ?", [student]);
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const table of ["school_mail", "sign_in_challenges", "user_sessions", "login_events", "notifications", "user_profiles"]) await db.query(`DELETE FROM ${table} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.on%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%EDISON%Biology 1%')", [new Date(Date.now() - 600000), ids]);
  console.log(`${pass}/${total} passed; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
