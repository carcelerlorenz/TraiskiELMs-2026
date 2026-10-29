// Browser test: the new fields on "Add a student or teacher".
// Run from tests/e2e (see README).
//
// Name is first/middle on one row and last/suffix on the next, with "No
// middle name (N/A)" and a suffix that has to be chosen. Personal details
// (birthdate, with the age worked out from it, and sex) sit between Name and
// Login details, which also asks for the personal Gmail. N/A is stored as
// nothing, so a name with neither reads "Juan Dela Cruz".
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const jwt = require("jsonwebtoken"); const crypto = require("crypto");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };

const admin = "zz.audit.fields";
const made = ["zz.audit.student", "zz.audit.teacher"];
let adminId = null; let browser = null;
try {
  await db.query("DELETE FROM users WHERE username IN (?)", [[admin, ...made]]);
  const [row] = await db.query(
    "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Fields', ?, ?, 'x', 'admin', 'active')",
    [`${admin}@srtvhs.edu.ph`, admin]
  );
  adminId = row.insertId;
  const info = await fetch("http://localhost:4000/api/auth/privacy").then((r) => r.json());
  const jti = crypto.randomUUID();
  await db.query("INSERT INTO user_profiles (user_id, current_session_jti, privacy_version, privacy_accepted_at, must_change_password, is_owner) VALUES (?, ?, ?, NOW(), 0, 0)", [adminId, jti, info.data.version]);
  const token = jwt.sign({ user_id: adminId, username: admin, email: `${admin}@srtvhs.edu.ph`, role: "admin" }, process.env.JWT_SECRET, { expiresIn: "1d", jwtid: jti });

  browser = await chromium.launch();
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1400, height: 1100 } });
  await context.addCookies([
    { name: "traiski_token", value: token, domain: "localhost", path: "/" },
    { name: "traiski_session", value: "1", domain: "localhost", path: "/" },
  ]);
  await context.addInitScript(([n, id]) => {
    localStorage.setItem("user", JSON.stringify({ user_id: id, username: n, email: `${n}@srtvhs.edu.ph`, role: "admin", pendingStep: null }));
    localStorage.setItem("traiski-remember", "1");
  }, [admin, adminId]);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));

  const openModal = async () => {
    await page.goto("http://localhost:5173/user-management", { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    await page.locator('button:has-text("Add account")').first().click();
    await page.waitForTimeout(1500);
  };
  await openModal();

  // ------------------------------------------------- the fields are there
  check("Middle name field visible", await page.locator("#account-middleName").isVisible());
  check('"No middle name (N/A)" checkbox visible', await page.locator('text=No middle name (N/A)').first().isVisible());
  check("Suffix dropdown visible", await page.locator("#account-suffix").isVisible());
  check("Birthdate field visible", await page.locator("#account-birthdate").isVisible());
  const sexButton = (name) => page.getByRole("radio", { name, exact: true });
  check("Sex Male/Female visible", (await sexButton("Male").count()) === 1 && (await sexButton("Female").count()) === 1);
  check("Personal Gmail field visible", await page.locator("#account-gmail").isVisible());

  const suffixValues = await page.locator("#account-suffix option").evaluateAll((els) => els.map((e) => e.textContent.trim()));
  check("the suffix list is N/A, Jr., Sr., II, III, IV, V", JSON.stringify(suffixValues.filter((v) => v !== "Select suffix")) === JSON.stringify(["N/A", "Jr.", "Sr.", "II", "III", "IV", "V"]), JSON.stringify(suffixValues));

  // ------------------------------------------------- sections numbered 1-5
  const headings = await page.locator("p.uppercase").allInnerTexts();
  const numbered = headings.map((t) => t.trim()).filter((t) => /^\d\./.test(t));
  const want = ["1. Who is this?", "2. Name", "3. Personal details", "4. Login details", "5. Contact details"];
  check("sections numbered 1-5 in order", JSON.stringify(numbered.map((t) => t.toLowerCase())) === JSON.stringify(want.map((t) => t.toLowerCase())), JSON.stringify(numbered));

  // The birthdate is TraiSki's own date picker (components/DateField.jsx):
  // open it, choose the year and month, click the day.
  const pickDate = async (selector, iso) => {
    const [year, month, day] = iso.split("-").map(Number);
    await page.locator(selector).click();
    const picker = page.locator('[role="dialog"][aria-label="Choose a date"]');
    await picker.locator('select[aria-label="Year"]').selectOption(String(year));
    await picker.locator('select[aria-label="Month"]').selectOption(String(month - 1));
    const label = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }).format(new Date(year, month - 1, day));
    await picker.locator(`button[aria-label="${label}"]`).click();
    await page.waitForTimeout(200);
  };

  // ------------------------------------------------- nothing shouts yet
  const atOpen = await page.locator('[role="alert"]').allInnerTexts();
  check("no errors when the modal first opens", atOpen.length === 0, JSON.stringify(atOpen));

  // ------------------------------------------------- the age works itself out
  await pickDate("#account-birthdate", "2009-03-14");
  await page.locator("#account-firstName").click();
  await page.waitForTimeout(600);
  const ageBox = await page.locator("#account-birthdate").evaluate((el) => {
    const row = el.closest("div.grid");
    const box = row?.querySelector("div:last-child > p");
    return box ? box.textContent.trim() : "(not found)";
  });
  const born = new Date("2009-03-14"); const now = new Date();
  let expected = now.getFullYear() - born.getFullYear();
  if (now.getMonth() < born.getMonth() || (now.getMonth() === born.getMonth() && now.getDate() < born.getDate())) expected -= 1;
  check("Age calculates automatically from the birthdate", ageBox.trim() === `${expected} years old`, `${JSON.stringify(ageBox)} expected ${expected}`);

  // ------------------------------------------------- a student with everything
  const fill = async (fields) => {
    for (const [selector, value] of Object.entries(fields)) {
      await page.locator(selector).fill(value);
      await page.waitForTimeout(150);
    }
  };
  await fill({ "#account-firstName": "Jesler", "#account-middleName": "Manuel", "#account-lastName": "Guzman" });
  await page.locator("#account-suffix").selectOption("Jr.");
  await sexButton("Male").click();
  await fill({ "#account-lrn": "136512090777", "#account-gmail": "zz.audit.student@gmail.com", "#account-contactNumber": "9171234567", "#account-guardianName": "Maria Guzman", "#account-guardianContact": "9171234568", "#account-address": "123 Rizal St." });
  await page.locator("#account-username").fill("zz.audit.student");
  await page.locator("#account-emailName").fill("zz.audit.student");
  await page.waitForTimeout(1200);
  await page.locator('button:has-text("Create account")').first().click();
  await page.waitForTimeout(1000);
  // Making an account asks to confirm the role first.
  await page.locator('[role="alertdialog"] button:has-text("Create account")').click();
  await page.waitForTimeout(3500);

  const [[student]] = await db.query("SELECT first_name, middle_name, last_name, suffix, birthdate, sex, recovery_email FROM users WHERE username = 'zz.audit.student'");
  check("the student was created with every new field", Boolean(student), JSON.stringify(student));
  if (student) {
    check("middle name saved", student.middle_name === "Manuel", JSON.stringify(student.middle_name));
    check("suffix saved", student.suffix === "Jr.", JSON.stringify(student.suffix));
    // mysql2 hands back a Date; read it in local time, not as a UTC string.
    const d = new Date(student.birthdate);
    const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    check("birthdate saved, not the age", ymd === "2009-03-14", ymd);
    check("sex saved", student.sex === "male", JSON.stringify(student.sex));
    check("personal Gmail saved", student.recovery_email === "zz.audit.student@gmail.com", JSON.stringify(student.recovery_email));
  }

  // ------------------------------------------------- a teacher with N/A twice
  await page.locator('button:has-text("Close"), button[aria-label="Close"]').first().click().catch(() => {});
  await openModal();
  await page.getByRole("radio", { name: "Teacher", exact: true }).click();
  await page.waitForTimeout(500);
  await fill({ "#account-firstName": "Rosa", "#account-lastName": "Santos" });
  await page.locator('text=No middle name (N/A)').first().click();
  await page.waitForTimeout(300);
  check("ticking N/A shows N/A and locks the field", (await page.locator("#account-middleName").inputValue()) === "N/A" && await page.locator("#account-middleName").isDisabled());
  await page.locator("#account-suffix").selectOption("");
  await pickDate("#account-birthdate", "1990-07-02");
  await sexButton("Female").click();
  await fill({ "#account-employeeId": "4512999", "#account-gmail": "zz.audit.teacher@gmail.com", "#account-contactNumber": "9171234569" });
  await page.locator("#account-username").fill("zz.audit.teacher");
  await page.locator("#account-emailName").fill("zz.audit.teacher");
  await page.waitForTimeout(1200);
  await page.locator('button:has-text("Create account")').first().click();
  await page.waitForTimeout(1000);
  await page.locator('[role="alertdialog"] button:has-text("Create account")').click();
  await page.waitForTimeout(3500);

  const [[teacher]] = await db.query("SELECT first_name, middle_name, last_name, suffix, sex FROM users WHERE username = 'zz.audit.teacher'");
  check("the teacher was created", Boolean(teacher), JSON.stringify(teacher));
  if (teacher) {
    check("N/A middle name is stored as nothing, not the text", teacher.middle_name === null, JSON.stringify(teacher.middle_name));
    check("N/A suffix is stored as nothing", teacher.suffix === null, JSON.stringify(teacher.suffix));
  }

  // ------------------------------------------------- the list shows the names
  await page.goto("http://localhost:5173/user-management", { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  await page.locator('input[type="search"], input[placeholder*="Search" i]').first().fill("Guzman");
  await page.waitForTimeout(1500);
  const listed = await page.locator("body").innerText();
  check('the list shows "Jesler M. Guzman Jr."', listed.includes("Jesler M. Guzman Jr."), listed.split("\n").find((l) => /Guzman/.test(l)) ?? "(not found)");
  await page.locator('input[type="search"], input[placeholder*="Search" i]').first().fill("Santos");
  await page.waitForTimeout(1500);
  const listed2 = await page.locator("body").innerText();
  check('a name with no middle name or suffix reads "Rosa Santos"', listed2.includes("Rosa Santos"), listed2.split("\n").find((l) => /Santos/.test(l)) ?? "(not found)");

  // ------------------------------------------- the edit form carries them
  await page.locator('input[type="search"], input[placeholder*="Search" i]').first().fill("Guzman");
  await page.waitForTimeout(1500);
  await page.locator('button[aria-label*="Edit" i], button:has-text("Edit")').first().click();
  await page.waitForTimeout(1800);
  check("edit form: the middle name is filled in", (await page.locator("#account-middleName").inputValue()) === "Manuel");
  check("edit form: the suffix is selected", (await page.locator("#account-suffix").inputValue()) === "Jr.");
  check("edit form: the birthdate is filled in", /March 14, 2009/.test(await page.locator("#account-birthdate").innerText()));
  check("edit form: the personal Gmail is filled in", (await page.locator("#account-gmail").inputValue()) === "zz.audit.student@gmail.com");
  check("edit form: sex is selected", (await page.getByRole("radio", { name: "Male", exact: true }).getAttribute("aria-checked")) === "true");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);

  // An account saved without either opens with N/A chosen for both.
  await page.locator('input[type="search"], input[placeholder*="Search" i]').first().fill("Santos");
  await page.waitForTimeout(1500);
  await page.locator('button[aria-label*="Edit" i], button:has-text("Edit")').first().click();
  await page.waitForTimeout(1800);
  check("edit form: N/A is pre-selected for no middle name", (await page.locator("#account-middleName").inputValue()) === "N/A" && await page.locator("#account-middleName").isDisabled());
  check("edit form: N/A is pre-selected for no suffix", (await page.locator("#account-suffix").inputValue()) === "");

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  if (browser) await browser.close();
  const [rows] = await db.query("SELECT user_id FROM users WHERE username IN (?)", [[admin, ...made]]);
  for (const r of rows) {
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [r.user_id]);
    await db.query("DELETE FROM users WHERE user_id = ?", [r.user_id]);
  }
  console.log(`${pass}/${total} passed; removed the test accounts`);
  await db.end();
}
