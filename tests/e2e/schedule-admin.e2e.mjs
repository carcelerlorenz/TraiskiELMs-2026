// Browser test: Classes & Subjects > Schedule (add, edit, delete slots; conflicts
// refused on the server; Admin only; live for students; Audit Logs).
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
const startedAt = new Date(Date.now() - 2000);
const pw = "Timetable!Check2026";
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null), cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop() }));
const make = async (username, first, last, role) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, ?, 'active')", [first, last, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, 0, 0)", [r.insertId]);
  return r.insertId;
};
const admin = await make("zz.audit.sladmin", "Audit", "Scheduleadmin", "admin");
const student = await make("zz.audit.slstudent", "Audit", "Schedulestudent", "student");
const teacherOne = await make("zz.audit.slteacher1", "Audit", "Slotteacherone", "teacher");
const teacherTwo = await make("zz.audit.slteacher2", "Audit", "Slotteachertwo", "teacher");
const ids = [admin, student, teacherOne, teacherTwo];
const [[subject]] = await db.query("SELECT subject_id FROM subjects WHERE subject_name = 'Biology 1'");
await db.query("INSERT INTO sections (name, grade_level, room) VALUES ('ZZ-ONE', 'Grade 11 STEM', 'Room ZZ1'), ('ZZ-TWO', 'Grade 11 STEM', 'Room ZZ2')");
const newClass = async (name, teacher) => (await db.query("INSERT INTO classes (name, subject_id, teacher_id, status) VALUES (?, ?, ?, 'active')", [name, subject.subject_id, teacher]))[0].insertId;
const classA = await newClass("ZZ-ONE", teacherOne);
const classB = await newClass("ZZ-TWO", teacherOne);
const classC = await newClass("ZZ-TWO", teacherTwo);
await db.query("INSERT INTO class_enrollments (class_id, student_id) VALUES (?, ?)", [classA, student]);
await agreeToPrivacy(db);
await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'off') ON DUPLICATE KEY UPDATE setting_value = 'off'");
const b = await chromium.launch(); const errors = [];
try {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.sladmin"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  // One session per account: the admin's API calls use the browser's session.
  const cookie = (await ctx.cookies()).filter((c) => c.name.startsWith("traiski_")).map((c) => `${c.name}=${c.value}`).join("; ");
  const s = await call("POST", "/auth/login", { username: "zz.audit.slstudent", password: pw });
  const slot = (over = {}) => ({ section: "ZZ-ONE", weekday: 1, start: "08:00", end: "09:00", kind: "class", class_id: classA, room: "Room ZZ1", ...over });
  const add = (body, who = cookie) => call("POST", "/admin/schedule", body, who);

  check("a student can't change the schedule", (await add(slot(), s.cookie)).status === 403);
  check("'End time must be after start time.'", (await add(slot({ start: "09:00", end: "08:00" }))).json?.message === "End time must be after start time.");
  const first = await add(slot());
  check("slot added", first.status === 201 && first.json.message === "Slot added.");
  const [[saved]] = await db.query("SELECT slot_id FROM schedule_slots WHERE class_id = ?", [classA]);
  const [[cls]] = await db.query("SELECT schedule FROM classes WHERE class_id = ?", [classA]);
  check("the subject card text follows: 'Mon • 8:00 AM to 9:00 AM'", cls.schedule === "Mon • 8:00 AM to 9:00 AM", cls.schedule);
  check("'Section already has a class at this time.'", (await add(slot({ start: "08:30", end: "08:45" }))).json?.message === "Section already has a class at this time.");
  check("'Teacher already has a class at this time.'", (await add(slot({ section: "ZZ-TWO", class_id: classB, start: "08:30", end: "09:30", room: "Room ZZ2" }))).json?.message === "Teacher already has a class at this time.");
  check("'Room is already in use at this time.'", (await add(slot({ section: "ZZ-TWO", class_id: classC, start: "08:30", end: "09:30" }))).json?.message === "Room is already in use at this time.");
  check("touching times are fine (09:00 start)", (await add(slot({ section: "ZZ-TWO", class_id: classC, start: "09:00", end: "10:00", room: "Room ZZ2" }))).status === 201);

  const mine = (await call("GET", "/schedule", null, s.cookie)).json.data.slots.filter((x) => x.section === "ZZ-ONE");
  check("student sees it right away", mine.length === 1 && mine[0].start === "08:00");
  const edit = await call("PUT", `/admin/schedule/${saved.slot_id}`, slot({ start: "10:00", end: "11:00" }), cookie);
  const after = (await call("GET", "/schedule", null, s.cookie)).json.data.slots.filter((x) => x.section === "ZZ-ONE");
  check("edit: 'Slot saved.', the student sees the new time, card text updated", edit.json?.message === "Slot saved." && after[0].start === "10:00" && (await db.query("SELECT schedule FROM classes WHERE class_id = ?", [classA]))[0][0].schedule === "Mon • 10:00 AM to 11:00 AM");


  // The page.
  await p.locator("aside").getByRole("button", { name: "Classes & Subjects", exact: true }).click(); await p.waitForTimeout(1500);
  await p.getByRole("button", { name: "Schedule", exact: true }).click(); await p.waitForTimeout(1000);
  await p.getByLabel("Section").selectOption("ZZ-ONE"); await p.waitForTimeout(800);
  const main = p.locator("main").first();
  check("Schedule tab: the section's Monday to Friday timetable with the slot", /Monday/.test(await main.innerText()) && /10:00 AM – 11:00 AM/.test(await main.innerText()));
  await p.getByRole("button", { name: /^Edit Biology 1 Monday/ }).click(); await p.waitForTimeout(400);
  const dialog = p.getByRole("dialog");
  // Start and End are TraiSki's own time picker (components/TimeField.jsx):
  // click the hour, the minute and AM or PM, then click away to close it.
  const pickTime = async (label, hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    await dialog.getByLabel(label).click();
    const picker = p.locator('[role="dialog"][aria-label="Choose a time"]');
    await picker.getByRole("button", { name: String(h % 12 || 12), exact: true }).first().click();
    await picker.getByRole("button", { name: String(m).padStart(2, "0"), exact: true }).last().click();
    await picker.getByRole("button", { name: h < 12 ? "AM" : "PM", exact: true }).click();
    await dialog.first().locator("p").first().click(); await p.waitForTimeout(150);
  };
  await pickTime("Start", "13:00"); await pickTime("End", "12:00");
  await dialog.getByRole("button", { name: "Save slot" }).click(); await p.waitForTimeout(700);
  check("page shows the server's message", /End time must be after start time\./.test(await dialog.innerText()));
  await p.screenshot({ path: "screenshots/schedule-admin.png" });
  await pickTime("End", "14:00"); await dialog.getByRole("button", { name: "Save slot" }).click(); await p.waitForTimeout(1200);
  check("saved from the page: 'Slot saved.' and the new time", /Slot saved\./.test(await main.innerText()) && /1:00 PM – 2:00 PM/.test(await main.innerText()));
  await p.getByRole("button", { name: /^Edit Biology 1 Monday/ }).click(); await p.waitForTimeout(400);
  await p.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click(); await p.waitForTimeout(400);
  check("delete asks: 'Delete this slot?'", (await p.getByRole("alertdialog").innerText()).includes("Delete this slot?"));
  await p.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click(); await p.waitForTimeout(1200);
  const [[left]] = await db.query("SELECT COUNT(*) n FROM schedule_slots WHERE class_id = ?", [classA]);
  check("deleted: 'Slot deleted.' and gone for the student", Number(left.n) === 0 && (await call("GET", "/schedule", null, s.cookie)).json.data.slots.every((x) => x.section !== "ZZ-ONE"));

  const [logs] = await db.query("SELECT action, target FROM activity_logs WHERE created_at >= ? AND actor_id = ? AND action LIKE 'Schedule slot%'", [startedAt, admin]);
  const actions = new Set(logs.map((l) => l.action));
  check("Audit Logs: added, edited and deleted", ["Schedule slot added", "Schedule slot edited", "Schedule slot deleted"].every((a) => actions.has(a)), [...actions].join(", "));
  await ctx.close();
} finally {
  await db.query("DELETE FROM schedule_slots WHERE section IN ('ZZ-ONE', 'ZZ-TWO')");
  await db.query("DELETE FROM class_enrollments WHERE student_id = ?", [student]);
  await db.query("DELETE FROM classes WHERE name IN ('ZZ-ONE', 'ZZ-TWO')");
  await db.query("DELETE FROM sections WHERE name IN ('ZZ-ONE', 'ZZ-TWO')");
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const table of ["school_mail", "sign_in_challenges", "user_sessions", "login_events", "notifications", "user_profiles"]) await db.query(`DELETE FROM ${table} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.sl%' OR bucket IN (?)", [ids.map((id) => `login-user:${id}`)]);
  await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%ZZ-ONE%' OR target LIKE '%ZZ-TWO%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
