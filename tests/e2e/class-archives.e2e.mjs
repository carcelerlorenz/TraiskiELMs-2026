// Browser test: ⋮ → Archive in Classes & Subjects (sections, classes,
// subjects), Records > Archived Classes & Subjects with Restore, and the
// server keeping archived classes closed to teachers and students. Run from
// tests/e2e (see README).
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { agreeToPrivacy, giveRestorePins, restoreWithPin, testRestorePin } from "./helpers.mjs";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const bcrypt = require("bcrypt");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };
const startedAt = new Date(Date.now() - 2000);
const pw = "Archive!Classes2026";
const section = "ZZ 11-Audit";
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null), cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop() }));
const make = async (username, first, last, role) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, ?, 'active')", [first, last, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, 0, 0)", [r.insertId]);
  return r.insertId;
};
const admin = await make("zz.audit.carcadmin", "Audit", "Classarchivist", "admin");
const teacher = await make("zz.audit.carcteacher", "Audit", "Carcteacher", "teacher");
const student = await make("zz.audit.carcstudent", "Audit", "Carcstudent", "student");
const ids = [admin, teacher, student];
const subjectIds = [];
for (const [code, name] of [["ZZARCA", "Audit Archive Alpha"], ["ZZARCB", "Audit Archive Beta"]]) {
  const [r] = await db.query("INSERT INTO subjects (subject_code, subject_name, grade_level, status) VALUES (?, ?, 'Grade 11', 'active')", [code, name]);
  subjectIds.push(r.insertId);
}
const classIds = [];
for (const subjectId of subjectIds) {
  const [r] = await db.query("INSERT INTO classes (name, subject_id, teacher_id, status) VALUES (?, ?, ?, 'active')", [section, subjectId, teacher]);
  classIds.push(r.insertId);
  await db.query("INSERT INTO class_enrollments (class_id, student_id) VALUES (?, ?)", [r.insertId, student]);
}
const [mod] = await db.query("INSERT INTO modules (class_id, title, description, lessons, position, grading_period, published, created_by) VALUES (?, 'Audit Module', '', '[]', 1, '1st Term', 1, ?)", [classIds[0], teacher]);
await agreeToPrivacy(db);
await giveRestorePins(db, bcrypt);
await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'off') ON DUPLICATE KEY UPDATE setting_value = 'off'");
const statusOf = async () => (await db.query("SELECT class_id, status, archived_via FROM classes WHERE class_id IN (?) ORDER BY class_id", [classIds]))[0].map((row) => `${row.status}:${row.archived_via ?? "-"}`).join(",");
const b = await chromium.launch(); const errors = [];
try {
  const t = await call("POST", "/auth/login", { username: "zz.audit.carcteacher", password: pw });
  const s = await call("POST", "/auth/login", { username: "zz.audit.carcstudent", password: pw });

  // The page: Sections tab, ⋮ → Archive section.
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.carcadmin"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  // One session per account: the admin's API calls use the browser's session.
  const adminCookie = (await ctx.cookies()).filter((c) => c.name.startsWith("traiski_")).map((c) => `${c.name}=${c.value}`).join("; ");
  await p.locator("aside").getByRole("button", { name: "Classes & Subjects", exact: true }).click(); await p.waitForTimeout(1500);
  await p.getByPlaceholder("Search sections or subjects").fill(section); await p.waitForTimeout(300);
  await p.getByRole("button", { name: `More for ${section}` }).click(); await p.waitForTimeout(200);
  await p.getByRole("menuitem", { name: "Archive section" }).click(); await p.waitForTimeout(300);
  const dialog = await p.getByRole("alertdialog").innerText();
  check("confirmation: 'Archive ZZ 11-Audit?' with the body text", dialog.includes(`Archive ${section}?`) && dialog.includes("It will be hidden from teachers and students. Records, grades, and submissions are kept. You can restore it from Archived Classes & Subjects.") && /Cancel/.test(dialog));
  await p.screenshot({ path: "screenshots/archive-section-confirm.png" });
  await p.getByRole("alertdialog").getByRole("button", { name: "Archive", exact: true }).click(); await p.waitForTimeout(1500);
  const after = await p.locator("main").first().innerText();
  check("'Section archived.' and the section is gone", /Section archived\./.test(after) && !after.includes(section));
  check("both classes archived with the section", await statusOf() === "inactive:section,inactive:section", await statusOf());

  // The server keeps it closed.
  const sc = await call("GET", "/classes", null, s.cookie);
  check("student: archived classes not listed", !sc.json.data.some((row) => classIds.includes(row.class_id)));
  const so = await call("GET", "/student/overview", null, s.cookie);
  check("student overview: no archived classes (sidebar, subjects, calendar)", !so.json.data.classes.some((row) => classIds.includes(row.class_id)));
  const to = await call("GET", "/teacher/overview", null, t.cookie);
  check("teacher overview: no archived classes", !JSON.stringify(to.json.data.classes ?? []).includes(section));
  const tm = await call("POST", `/teacher/classes/${classIds[0]}/modules`, { title: "New", lessons: [] }, t.cookie);
  check("teacher can't add a module to an archived class", tm.status === 404, tm.json?.message);
  const finish = await call("POST", `/student/modules/${mod.insertId}/finish`, null, s.cookie);
  check("student can't open its modules: 'Module not found.'", finish.status === 404 && finish.json?.message === "Module not found.", finish.json?.message);
  const edit = await call("PUT", `/classes/${classIds[0]}`, { name: section, subject_id: subjectIds[0], teacher_id: teacher, student_ids: [student] }, adminCookie);
  check("admin can't edit or enroll in it: 'Class is archived. Restore it first.'", edit.json?.message === "Class is archived. Restore it first.");
  const enroll = await call("POST", "/classes/sections/enroll", { section, student_ids: [student] }, adminCookie);
  check("section enrollment refused", enroll.status === 404);
  const [[grades]] = await db.query("SELECT COUNT(*) n FROM class_enrollments WHERE class_id IN (?)", [classIds]);
  check("enrollments kept", grades.n === 2);

  // Records page: filter, details, restore.
  await p.locator("aside").getByRole("button", { name: "Archived Classes & Subjects", exact: true }).click(); await p.waitForTimeout(1500);
  await p.locator("#archived-type").selectOption("Section"); await p.waitForTimeout(200);
  const list = await p.locator("main").first().innerText();
  check("Archived Classes & Subjects: section with type, date and who", list.includes(section) && /Section/.test(list) && /2 classes/.test(list) && /by Audit Classarchivist/.test(list));
  await p.locator("main").first().locator("div.flex", { hasText: section }).getByRole("button", { name: "Restore" }).first().click(); await p.waitForTimeout(300);
  check("restore asks for the PIN first: 'Restore ZZ 11-Audit?'", (await p.getByRole("dialog").innerText()).includes(`Restore ${section}?`) && (await p.locator("#restore-pin").count()) === 1);
  await restoreWithPin(p); await p.waitForTimeout(1500);
  check("restored: 'Section restored.' and both classes active", /Section restored\./.test(await p.locator("main").first().innerText()) && await statusOf() === "active:-,active:-");

  // Classes tab: one class.
  await p.locator("aside").getByRole("button", { name: "Classes & Subjects", exact: true }).click(); await p.waitForTimeout(1500);
  await p.getByRole("button", { name: "Classes", exact: true }).click(); await p.waitForTimeout(300);
  await p.getByPlaceholder(/Search classes/).fill("Audit Archive Beta"); await p.waitForTimeout(300);
  await p.getByRole("button", { name: `More for ${section} Audit Archive Beta` }).click(); await p.waitForTimeout(200);
  await p.getByRole("menuitem", { name: "Archive class" }).click(); await p.waitForTimeout(300);
  check("class confirmation names the class", (await p.getByRole("alertdialog").innerText()).includes(`Archive ${section} • Audit Archive Beta?`));
  await p.getByRole("alertdialog").getByRole("button", { name: "Archive", exact: true }).click(); await p.waitForTimeout(1500);
  check("'Class archived.'", /Class archived\./.test(await p.locator("main").first().innerText()) && await statusOf() === "active:-,inactive:class");

  // Subjects tab: the subject takes its active class with it.
  await p.getByRole("button", { name: "Subjects", exact: true }).click(); await p.waitForTimeout(300);
  await p.getByPlaceholder(/Search subjects/).fill("Audit Archive Alpha"); await p.waitForTimeout(300);
  await p.getByRole("button", { name: "More for Audit Archive Alpha" }).click(); await p.waitForTimeout(200);
  await p.getByRole("menuitem", { name: "Archive subject" }).click(); await p.waitForTimeout(300);
  await p.getByRole("alertdialog").getByRole("button", { name: "Archive", exact: true }).click(); await p.waitForTimeout(1500);
  check("'Subject archived.' and its class goes with it", /Subject archived\./.test(await p.locator("main").first().innerText()) && await statusOf() === "inactive:subject,inactive:class");
  const newClass = await call("POST", "/classes", { name: "ZZ 11-Other", subject_id: subjectIds[0] }, adminCookie);
  check("no new class with an archived subject", newClass.json?.message === "Audit Archive Alpha is archived. Restore it first.", newClass.json?.message);
  const restoreClass = await call("POST", "/admin/archives/restore", { type: "Class", id: classIds[1], restore_pin: testRestorePin }, adminCookie);
  check("the other class restores on its own", restoreClass.json?.message === "Class restored." && await statusOf() === "inactive:subject,active:-");
  const restoreSubject = await call("POST", "/admin/archives/restore", { type: "Subject", id: subjectIds[0], restore_pin: testRestorePin }, adminCookie);
  check("subject restored with its class, as before", restoreSubject.json?.message === "Subject restored." && await statusOf() === "active:-,active:-");

  // Audit Logs.
  const [logs] = await db.query("SELECT action FROM activity_logs WHERE created_at >= ? AND actor_id = ? ORDER BY log_id", [startedAt, admin]);
  const actions = logs.map((row) => row.action);
  check("every archive and restore is in the Audit Logs", ["Section archived", "Section restored", "Class archived", "Subject archived", "Class restored", "Subject restored"].every((action) => actions.includes(action)), actions.join(", "));
  await p.locator("aside").getByRole("button", { name: "Archived Classes & Subjects", exact: true }).click(); await p.waitForTimeout(1500);
  await p.getByPlaceholder("Search name or subject").fill("zz-nothing-matches"); await p.waitForTimeout(200);
  check("empty state when nothing matches", /No archived items match/.test(await p.locator("main").first().innerText()));
  await ctx.close();
} finally {
  await db.query("DELETE FROM modules WHERE class_id IN (?)", [classIds]);
  await db.query("DELETE FROM class_enrollments WHERE class_id IN (?)", [classIds]);
  await db.query("DELETE FROM classes WHERE class_id IN (?) OR name = 'ZZ 11-Other'", [classIds]);
  await db.query("DELETE FROM subjects WHERE subject_id IN (?)", [subjectIds]);
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const table of ["school_mail", "sign_in_challenges", "user_sessions", "login_events", "notifications", "user_profiles"]) await db.query(`DELETE FROM ${table} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.carc%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%Audit Archive%' OR target LIKE '%ZZ 11-%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
