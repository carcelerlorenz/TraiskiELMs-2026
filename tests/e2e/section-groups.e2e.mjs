// Browser test: a new section takes a whole subject group. Run from tests/e2e
// (see README).
//
// "Create a section" no longer ticks subjects one by one: the admin picks a
// group such as "Grade 11 STEM subjects" (the subjects whose grade level reads
// the same) and the section gets every active subject in it. A subject added
// to the group later is added with the section's "Add subject".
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
const pw = "Section!Groups2026";
const group = "Grade 11 ZZAUDIT";
const section = "ZZ GROUPAUDIT";
const codes = ["ZZGRPA", "ZZGRPB", "ZZGRPC", "ZZGRPX", "ZZGRPN"];
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => ({})) }));
const make = async (username, role) => {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Groups', ?, ?, ?, ?, 'active')", [`${username}@srtvhs.edu.ph`, username, await bcrypt.hash(pw, 10), role]);
  await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, 0, 0)", [r.insertId]);
  return r.insertId;
};
const cleanUp = async () => {
  const [subjects] = await db.query("SELECT subject_id FROM subjects WHERE subject_code IN (?)", [codes]);
  if (subjects.length) await db.query("DELETE FROM classes WHERE subject_id IN (?)", [subjects.map((s) => s.subject_id)]);
  await db.query("DELETE FROM sections WHERE name = ?", [section]);
  await db.query("DELETE FROM subjects WHERE subject_code IN (?)", [codes]);
};
await cleanUp();
const admin = await make("zz.audit.grpadmin", "admin");
const teacher = await make("zz.audit.grpteacher", "teacher");
// Two in the group, one archived in it, one in another group.
for (const [code, name, level, status] of [
  ["ZZGRPA", "Audit Group Alpha", group, "active"],
  ["ZZGRPB", "Audit Group Beta", group, "active"],
  ["ZZGRPC", "Audit Group Archived", group, "inactive"],
  ["ZZGRPX", "Audit Other Strand", "Grade 11 ZZOTHER", "active"],
]) await db.query("INSERT INTO subjects (subject_code, subject_name, grade_level, status) VALUES (?, ?, ?, ?)", [code, name, level, status]);
await agreeToPrivacy(db);
const b = await chromium.launch(); const errors = [];
try {
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.grpadmin"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  const cookie = (await ctx.cookies()).filter((c) => c.name.startsWith("traiski_")).map((c) => `${c.name}=${c.value}`).join("; ");
  await p.locator("aside").getByRole("button", { name: "Classes & Subjects", exact: true }).click(); await p.waitForTimeout(1500);

  // --- Create a section: a group, not single subjects ---
  await p.getByRole("button", { name: "Create section" }).click(); await p.waitForTimeout(600);
  const dialog = p.getByRole("dialog");
  let text = await dialog.innerText();
  check("the groups are offered as '<group> subjects'", /Grade 11 ZZAUDIT subjects/.test(text) && /Grade 11 ZZOTHER subjects/.test(text), text.split("\n").slice(0, 14).join(" | "));
  check("the group counts its active subjects only (2)", /Grade 11 ZZAUDIT subjects\s*2 subjects/.test(text));
  check("no checkbox to tick a single subject", (await dialog.locator("input[type=checkbox]").count()) === 0);
  check("the button asks for the subjects first", (await dialog.getByRole("button", { name: "Choose the subjects" }).count()) === 1);
  await dialog.getByPlaceholder("e.g. EDISON").fill(section);
  await dialog.getByText("Grade 11 ZZAUDIT subjects").click(); await p.waitForTimeout(300);
  text = await dialog.innerText();
  check("choosing the group lists its subjects", /Audit Group Alpha/.test(text) && /Audit Group Beta/.test(text));
  check("the archived subject and the other strand are not in it", !/Audit Group Archived/.test(text) && !/Audit Other Strand/.test(text));
  await dialog.getByLabel("Teacher for Audit Group Alpha").selectOption({ label: "Audit Groups" });
  await dialog.getByRole("button", { name: "Create 2 classes" }).click(); await p.waitForTimeout(2500);
  const [made] = await db.query("SELECT s.subject_code, c.teacher_id FROM classes c JOIN subjects s USING (subject_id) WHERE c.name = ? AND c.status = 'active' ORDER BY s.subject_code", [section]);
  check("both subjects became classes", made.map((r) => r.subject_code).join(",") === "ZZGRPA,ZZGRPB", made.map((r) => r.subject_code).join(","));
  check("the teacher chosen is on its class, the other waits for one", made[0]?.teacher_id === teacher && made[1]?.teacher_id === null);
  const [[label]] = await db.query("SELECT grade_level FROM sections WHERE name = ?", [section]);
  check("the section is saved with its group (label 'Grade 11 ZZAUDIT · ...')", label?.grade_level === group, label?.grade_level);
  text = await p.locator("body").innerText();
  check("the page goes on to Manage students", /now add its students/i.test(text) || /Manage students|Enroll/i.test(text));

  // --- the server decides the subjects, not the page ---
  const again = await call("POST", "/classes/sections", { name: section, grade_level: group, classes: [] }, cookie);
  check("nothing left to add: 409 'already has every ... subject'", again.status === 409 && /already has every Grade 11 ZZAUDIT subject/.test(again.json.message), again.json.message);
  const wrong = await call("POST", "/classes/sections", { name: section, grade_level: "Grade 11 ZZOTHER", classes: [] }, cookie);
  check("another group for the same section is refused", wrong.status === 409 && /is a Grade 11 ZZAUDIT section/.test(wrong.json.message), wrong.json.message);
  const none = await call("POST", "/classes/sections", { name: "ZZ NOPE", grade_level: "Grade 99 NONE", classes: [] }, cookie);
  check("a group with no subjects is refused", none.status === 400 && /No active Grade 99 NONE subjects/.test(none.json.message), none.json.message);
  const noGroup = await call("POST", "/classes/sections", { name: "ZZ NOPE", classes: [{ subject_id: 1 }] }, cookie);
  check("a single subject without a group is refused", noGroup.status === 400 && noGroup.json.message === "Subject group is required.", noGroup.json.message);

  // --- nothing missing: "Add subject" offers to create a new subject of the group ---
  await p.getByPlaceholder("Search sections or subjects").fill(section); await p.waitForTimeout(400);
  // Creating the section opened Manage students; close it first.
  await p.keyboard.press("Escape"); await p.waitForTimeout(400);
  await p.getByRole("button", { name: "Add subject" }).first().click(); await p.waitForTimeout(600);
  text = await p.getByRole("dialog").innerText();
  check("a full section says so and offers to create one", /already has all 2 Grade 11 ZZAUDIT subjects/.test(text) && (await p.getByRole("dialog").getByRole("button", { name: "Create a new Grade 11 ZZAUDIT subject" }).count()) === 1, text.split("\n").slice(0, 6).join(" | "));
  await p.getByRole("dialog").getByRole("button", { name: "Create a new Grade 11 ZZAUDIT subject" }).click(); await p.waitForTimeout(500);
  const form = p.getByRole("dialog");
  check("Create subject opens with the group filled in", (await form.getByLabel("Grade level and strand").inputValue()) === group);
  await form.getByLabel("Subject code").fill("ZZGRPN");
  await form.getByLabel("Subject name").fill("Audit Group New");
  await form.getByRole("button", { name: "Save subject" }).click(); await p.waitForTimeout(2500);
  text = await p.getByRole("dialog").innerText();
  check("after saving it comes back to 'Add subjects to' the section", new RegExp(`Add subjects to ${section}`).test(text), text.split("\n").slice(0, 4).join(" | "));
  check("Add subject names the section's group", /takes the Grade 11 ZZAUDIT subjects/.test(text), text.split("\n").slice(0, 8).join(" | "));
  check("only the new subject is to be added", /already in this section/.test(text) && (await p.getByRole("dialog").getByRole("button", { name: "Create 1 class" }).count()) === 1);
  await p.getByRole("dialog").getByRole("button", { name: "Create 1 class" }).click(); await p.waitForTimeout(2500);
  const [[count]] = await db.query("SELECT COUNT(*) AS n FROM classes WHERE name = ? AND status = 'active'", [section]);
  check("the section now has 3 classes", Number(count.n) === 3, count.n);
  // Adding opens the section's Manage students; close it.
  await p.keyboard.press("Escape"); await p.waitForTimeout(400);
  if (await p.getByRole("dialog").count()) await p.getByRole("dialog").getByRole("button", { name: /Close|Cancel|Done/ }).first().click().catch(() => {});
  await p.waitForTimeout(400);

  // --- the Subjects tab: the grade level is the group ---
  await p.getByRole("button", { name: "Subjects", exact: true }).click(); await p.waitForTimeout(500);
  await p.getByRole("button", { name: "Create subject" }).click(); await p.waitForTimeout(400);
  text = await p.getByRole("dialog").innerText();
  check("the subject form explains the group", /Grade level and strand/.test(text) && /Grade 11 ABM/.test(text));
  check("existing groups are suggested", (await p.locator("datalist#subject-groups option[value='Grade 11 ZZAUDIT']").count()) === 1);

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  await b.close();
  await cleanUp();
  for (const id of [admin, teacher]) {
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [id]);
    await db.query("DELETE FROM users WHERE user_id = ?", [id]);
  }
  console.log(`${pass}/${total} passed; removed the test section, subjects and accounts`);
  await db.end();
}
