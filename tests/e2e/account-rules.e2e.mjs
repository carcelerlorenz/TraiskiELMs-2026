// Browser test: account rules (names, temporary passwords, role lock, archived). Run from tests/e2e (see README).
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
const pw = "Accounts!Rules2026";
const call = (method, path, body, cookie) => fetch("http://localhost:4000/api" + path, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }).then(async (r) => ({ status: r.status, cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop(), json: await r.json().catch(() => null) }));
const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Rules', 'zz.audit.rulesadmin@srtvhs.edu.ph', 'zz.audit.rulesadmin', ?, 'admin', 'active')", [await bcrypt.hash(pw, 10)]);
const admin = r.insertId;
await db.query("INSERT INTO user_profiles (user_id, must_change_password) VALUES (?, 0)", [admin]);
await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.rules%'");
const made = [admin];
const lrn = "99990000" + String(Date.now()).slice(-4);
const student = (overrides = {}) => ({ first_name: "Juan", last_name: "Dela Cruz", email: "zz.audit.rulesstudent@srtvhs.edu.ph", username: "zz.audit.rulesstudent", role: "student", status: "active", lrn, birthdate: "2009-05-20", sex: "male", recovery_email: "zz.audit.rulesstudent@gmail.com", contact_number: "09175550101", guardian_name: "Maria Dela Cruz", guardian_contact: "09175550102", address: "San Rafael", ...overrides });
await agreeToPrivacy(db);
const b = await chromium.launch(); const errors = [];
try {
  const a = await call("POST", "/auth/login", { username: "zz.audit.rulesadmin", password: pw });
  // A1: names
  for (const [label, name] of [["number", "Juan2"], ["period", "Ma. Clara"], ["hyphen", "Santo-Tomas"], ["apostrophe", "O'Neil"], ["symbol", "Juan!"]]) {
    const x = await call("POST", "/users", student({ first_name: name }), a.cookie);
    check(`name with a ${label} refused: "Letters only."`, x.status === 400 && x.json.message === "Letters only.", `${x.status} ${x.json?.message}`);
  }
  const guardianBad = await call("POST", "/users", student({ guardian_name: "Maria 2" }), a.cookie);
  check("guardian's name with a number refused", guardianBad.status === 400 && guardianBad.json.message === "Letters only.");
  // A2: LRN required, password from last name + LRN
  const noLrn = await call("POST", "/users", student({ lrn: "" }), a.cookie);
  check("student without LRN: 'LRN is required.'", noLrn.status === 400 && noLrn.json.message === "LRN is required.");
  const created = await call("POST", "/users", student({ first_name: "  Juan   Carlo ", last_name: " dela   Cruz " }), a.cookie);
  check("student created; spaces tidied", created.status === 201 && created.json.data.first_name === "Juan Carlo" && created.json.data.last_name === "dela Cruz", JSON.stringify(created.json?.data?.first_name));
  if (created.json?.data?.user_id) made.push(created.json.data.user_id);
  check("temporary password = last name + LRN", created.json.temporary_password === `Delacruz${lrn}`, created.json.temporary_password);
  const noPw = await call("POST", "/users", { first_name: "Rosa", last_name: "Lim", email: "zz.audit.rulesteacher@srtvhs.edu.ph", username: "zz.audit.rulesteacher", role: "teacher", status: "active", birthdate: "1990-04-11", sex: "female", recovery_email: "zz.audit.rulesteacher@gmail.com", contact_number: "09175550103" }, a.cookie);
  check("teacher without a temporary password: refused", noPw.status === 400, noPw.json?.message);
  const teacher = await call("POST", "/users", { first_name: "Rosa", last_name: "Lim", email: "zz.audit.rulesteacher@srtvhs.edu.ph", username: "zz.audit.rulesteacher", role: "teacher", status: "active", birthdate: "1990-04-11", sex: "female", recovery_email: "zz.audit.rulesteacher@gmail.com", contact_number: "09175550103", password: "Rosa!Lim2026xy" }, a.cookie);
  if (teacher.json?.data?.user_id) made.push(teacher.json.data.user_id);
  check("teacher: no Employee ID; the temporary password is the random one", teacher.status === 201 && teacher.json.temporary_password === "Rosa!Lim2026xy", teacher.json?.temporary_password);
  const sLogin = await call("POST", "/auth/login", { username: "zz.audit.rulesstudent", password: `Delacruz${lrn}` });
  check("the temporary password works and must be changed", sLogin.status === 200 && sLogin.json.data.user.mustChangePassword === true);
  await db.query("UPDATE user_profiles SET password_updated_at = NOW() - INTERVAL 8 DAY WHERE user_id = ?", [created.json.data.user_id]);
  const expired = await call("POST", "/auth/login", { username: "zz.audit.rulesstudent", password: `Delacruz${lrn}` });
  check("after 7 days unused: 'Temporary password expired. Contact your school administrator.'", expired.status === 403 && expired.json.message === "Temporary password expired. Contact your school administrator.", expired.json?.message);
  // A4: role can't change
  const s = created.json.data;
  const roleChange = await call("PUT", `/users/${s.user_id}`, { ...student({ first_name: "Juan Carlo", last_name: "Dela Cruz" }), role: "teacher" }, a.cookie);
  check("changing the role refused: 'Role can't be changed.'", roleChange.status === 400 && roleChange.json.message === "Role can't be changed.", roleChange.json?.message);
  // A5: archived
  await db.query("UPDATE users SET status = 'inactive' WHERE user_id = ?", [s.user_id]);
  await db.query("UPDATE user_profiles SET password_updated_at = NOW() WHERE user_id = ?", [s.user_id]);
  const off = await call("POST", "/auth/login", { username: "zz.audit.rulesstudent", password: `Delacruz${lrn}` });
  check("archived, right password: 'Account archived. Contact your school administrator.'", off.status === 403 && off.json.message === "Account archived. Contact your school administrator.");
  const offWrong = await call("POST", "/auth/login", { username: "zz.audit.rulesstudent", password: "Wrong!Pass2026" });
  check("archived, wrong password: the normal message", offWrong.status === 401 && offWrong.json.message === "Incorrect username or password.");
  // A1 import: invalid names listed
  const imp = await call("POST", "/users/import", { preview: true, rows: [
    { line: 2, first_name: "Ana", last_name: "Reyes", role: "student", lrn: "999911112222" },
    { line: 3, first_name: "Ma. Clara", last_name: "Santos", role: "student", lrn: "999911113333" },
    { line: 4, first_name: "Leo", last_name: "Cruz", role: "student" },
    { line: 5, first_name: "Ramil", last_name: "Diaz", role: "teacher" },
  ] }, a.cookie);
  const rows = imp.json.data;
  check("import: name with a period rejected and listed", rows[1].status === "problem" && rows[1].message === "First name: Letters only.", rows[1].message);
  check("import: student without LRN rejected", rows[2].status === "problem" && rows[2].message === "LRN is required.");
  check("import: a teacher needs no Employee ID", rows[3].status === "ready", rows[3].message);
  check("import: a good row is ready", rows[0].status === "ready");

  // the page: typing, confirmation, created pop-up, role label
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.rules%' OR bucket IN (?)", [made.map((id) => `login-user:${id}`)]);
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1200);
  await p.getByLabel(/Email or username/i).fill("zz.audit.rulesadmin"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  await p.locator("aside").getByRole("button", { name: "User Management", exact: true }).click(); await p.waitForTimeout(1500);
  await p.getByRole("button", { name: /Add account/ }).click(); await p.waitForTimeout(800);
  await p.locator("#account-firstName").pressSequentially("Pe.dro2  Jose-");
  check("typing: symbols, numbers and double spaces don't appear", await p.locator("#account-firstName").inputValue() === "Pedro Jose", await p.locator("#account-firstName").inputValue());
  await p.locator("#account-lastName").fill("Bautista");
  await p.getByLabel("No middle name (N/A)").check();
  await p.locator("#account-suffix").selectOption("");
  await p.locator("#account-birthdate").click();
  const picker = p.locator('[role="dialog"][aria-label="Choose a date"]');
  await picker.locator('select[aria-label="Year"]').selectOption("2009");
  await picker.locator('select[aria-label="Month"]').selectOption("2");
  await picker.locator('button[aria-label="March 14, 2009"]').click();
  await p.getByRole("radiogroup", { name: "Sex" }).getByRole("radio", { name: "Male", exact: true }).click();
  await p.locator("#account-username").fill("zz.audit.rulesui"); await p.locator("#account-emailName").fill("zz.audit.rulesui");
  const uiLrn = "99992222" + String(Date.now()).slice(-4);
  await p.locator("#account-lrn").fill(uiLrn);
  check("temporary password preview: last name + LRN", (await p.locator("main, [role=dialog]").last().innerText()).includes(`Bautista${uiLrn}`));
  await p.locator("#account-contactNumber").fill("9175550201"); await p.locator("#account-guardianName").fill("Rosa Bautista");
  await p.locator("#account-guardianContact").fill("9175550202"); await p.locator("#account-address").fill("San Rafael");
  await p.getByRole("button", { name: "Create account" }).click(); await p.waitForTimeout(600);
  const confirm = p.getByRole("alertdialog");
  check("confirmation: 'Create student account?' and the role sentence", /Create student account\?/.test(await confirm.innerText()) && /Pedro Jose Bautista will be added as a Student\. The role can't be changed later\./.test(await confirm.innerText()));
  await confirm.getByRole("button", { name: "Create account" }).click(); await p.waitForTimeout(2500);
  const createdText = await p.locator("body").innerText();
  check("'Account created' pop-up shows the temporary password", createdText.includes(`Bautista${uiLrn}`));
  const [[ui]] = await db.query("SELECT user_id FROM users WHERE username = 'zz.audit.rulesui'"); if (ui) made.push(ui.user_id);
  await p.getByRole("button", { name: "Done" }).click(); await p.waitForTimeout(500);
  await p.getByLabel(/Search name/).fill("rulesui"); await p.waitForTimeout(600);
  await p.getByRole("button", { name: "Edit Pedro Jose Bautista" }).click(); await p.waitForTimeout(800);
  const editText = await p.locator("[role=dialog]").last().innerText();
  check("edit: 'Account type: Student' and no role choice", /Account type:\s*Student/.test(editText) && await p.getByRole("radiogroup", { name: "Role" }).count() === 0);
  await p.screenshot({ path: "account-edit.png" });
  await ctx.close();
} finally {
  for (const t of ["school_mail", "sign_in_challenges", "user_sessions", "login_events", "notifications", "class_enrollments", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE ${t === "class_enrollments" ? "student_id" : "user_id"} IN (?)`, [made]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [made]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.rules%' OR bucket IN (?)", [made.map((id) => `login-user:${id}`)]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%zz.audit.rules%' OR target LIKE '%Bautista%' OR target LIKE '%Dela Cruz%' OR target LIKE '%Rosa Lim%')", [startedAt, made]);
  console.log(`${pass}/${total} passed; removed the test accounts and ${dl.affectedRows} log rows; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
