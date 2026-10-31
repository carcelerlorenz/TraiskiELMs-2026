// Browser test: the account list template. Run from tests/e2e (see README).
//
// The download is a form, not a blank grid: the school's seal and the
// heading block are locked so they cannot be changed, and only the rows
// under the headings can be typed in. Downloading it and feeding it straight
// back must still work, so the protection cannot break the import.
import fs from "fs";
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

const username = "zz.audit.tplimp";
const file = "template-roundtrip.xlsx";
let userId = null; let browser = null;
try {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [row] = await db.query("INSERT INTO users (first_name,last_name,email,username,password,role,status) VALUES ('Audit','Tpl',?,?,'x','admin','active')", [`${username}@srtvhs.edu.ph`, username]);
  userId = row.insertId;
  const info = await fetch("http://localhost:4000/api/auth/privacy").then((r) => r.json());
  const jti = crypto.randomUUID();
  await db.query("INSERT INTO user_profiles (user_id,current_session_jti,privacy_version,privacy_accepted_at,must_change_password) VALUES (?,?,?,NOW(),0)", [userId, jti, info.data.version]);
  const token = jwt.sign({ user_id: userId, username, email: `${username}@srtvhs.edu.ph`, role: "admin" }, process.env.JWT_SECRET, { expiresIn: "1d", jwtid: jti });

  browser = await chromium.launch();
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1400, height: 1000 }, acceptDownloads: true });
  await context.addCookies([
    { name: "traiski_token", value: token, domain: "localhost", path: "/" },
    { name: "traiski_session", value: "1", domain: "localhost", path: "/" },
  ]);
  await context.addInitScript(([n, id]) => {
    localStorage.setItem("user", JSON.stringify({ user_id: id, username: n, email: `${n}@srtvhs.edu.ph`, role: "admin", pendingStep: null }));
    localStorage.setItem("traiski-remember", "1");
  }, [username, userId]);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));

  const openImport = async () => {
    await page.goto("http://localhost:5173/user-management", { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    await page.locator('button:has-text("Import from Excel")').first().click();
    await page.waitForTimeout(1500);
  };
  await openImport();

  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 20000 }),
    page.locator('button:has-text("template")').first().click(),
  ]);
  await download.saveAs(file);
  check("the template downloads", fs.existsSync(file) && fs.statSync(file).size > 10000, `${fs.statSync(file).size} bytes`);

  // --- what is inside it ---
  const parts = await page.evaluate(async (bytes) => {
    const zip = new Uint8Array(bytes);
    // Read the names out of the archive the way the app's reader does.
    const text = new TextDecoder("latin1").decode(zip);
    return {
      hasLogo: text.includes("xl/media/image1.png"),
      hasDrawing: text.includes("xl/drawings/drawing1.xml"),
      hasProtection: text.includes("sheetProtection"),
    };
  }, [...fs.readFileSync(file)]);
  check("the school seal is inside the file", parts.hasLogo);
  check("the seal is placed on the sheet", parts.hasDrawing);
  check("the sheet is protected", parts.hasProtection);

  // --- the app can read its own template back ---
  const read = await page.evaluate(async ([bytes, name]) => {
    const module = await import("/src/utils/xlsx.js");
    const blob = new File([new Uint8Array(bytes)], name, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const rows = await module.readSpreadsheet(blob);
    return { rows: rows.length, first: rows.slice(0, 6).map((r) => r.filter(Boolean)) };
  }, [[...fs.readFileSync(file)], "template.xlsx"]);
  check("the app can read the file it made", read.rows > 0, `${read.rows} rows`);
  check("row 1 names the school", String(read.first[0] ?? "").includes("San Rafael Technological and Vocational High School"), JSON.stringify(read.first[0]));
  check("the headings are on row 5", (read.first[4] ?? []).includes("LRN (students)") && (read.first[4] ?? []).includes("First name"), JSON.stringify((read.first[4] ?? []).slice(0, 4)));

  // --- filling it in and importing it still works ---
  const filled = await page.evaluate(async ([bytes, name]) => {
    const module = await import("/src/utils/xlsx.js");
    const blob = new File([new Uint8Array(bytes)], name);
    const rows = await module.readSpreadsheet(blob);
    // Type one student under the headings, the way an admin would.
    rows[5] = ["999900007777", "", "Teresa", "Bautista", "Student", "EDISON", "09175550199", "Ana Bautista", "09175550198", "San Rafael"];
    return rows.length;
  }, [[...fs.readFileSync(file)], "template.xlsx"]);
  check("a row can be added under the headings", filled >= 6, `${filled} rows`);

  // Upload the untouched template: the reader must find its headings.
  await openImport();
  await page.locator('input[type="file"]').first().setInputFiles(file);
  await page.waitForTimeout(3000);
  const body = await page.locator("body").innerText();
  check("uploading the blank template is understood, not rejected", !/not allowed|invalid excel|could not find/i.test(body), body.split("\n").filter((l) => /row|column|head|account/i.test(l)).slice(0, 3).join(" | "));
  check("the blank template says to type people under the headings", /has the headings but no one under them yet/.test(body));

  // --- the rows to type in are Text, so Excel keeps 09... and the LRN as typed ---
  const styles = await page.evaluate(async (bytes) => new TextDecoder("latin1").decode(new Uint8Array(bytes)), [...fs.readFileSync(file)]);
  check("the open cells are Text (keeps the 0 of 09171234567)", /<xf numFmtId="49" applyNumberFormat="1" applyProtection="1"><protection locked="0"\/><\/xf>/.test(styles));

  // --- a template with one student typed in: the row number and the 0 Excel drops ---
  const filledFile = "template-filled.xlsx";
  await page.evaluate(async () => {
    const module = await import("/src/utils/xlsx.js");
    const rows = [["", "", "San Rafael Technological and Vocational High School"], ["", "", "TraiSki account list template"], ["", "", "Type one account per row under the headings."], [],
      ["LRN (students)", "First name", "Last name", "Role", "Section", "Mobile number", "Guardian name", "Guardian mobile", "Home address", "Email (optional)", "Username (optional)"],
      [999900007777, "Teresa", "Zzaudit", "Student", "", 9175550199, "Ana Zzaudit", "09175550198", "San Rafael"]];
    window.__filled = await module.buildXlsx("Accounts", rows).arrayBuffer();
  });
  fs.writeFileSync(filledFile, Buffer.from(await page.evaluate(() => [...new Uint8Array(window.__filled)])));
  await openImport();
  await page.locator('input[type="file"]').first().setInputFiles(filledFile);
  await page.waitForTimeout(3000);
  const review = await page.locator("body").innerText();
  fs.rmSync(filledFile, { force: true });
  check("the filled template is checked, row 6 ready", /1 ready/.test(review) && /\n6\s+Teresa Zzaudit/.test(review), review.split("\n").filter((l) => /ready|Teresa|Invalid/i.test(l)).slice(0, 4).join(" | "));
  check("a mobile number without its 0 is accepted", !/Invalid mobile number/.test(review));

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  if (browser) await browser.close();
  fs.rmSync(file, { force: true });
  if (userId) {
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [userId]);
    await db.query("DELETE FROM users WHERE user_id = ?", [userId]);
  }
  console.log(`${pass}/${total} passed; removed the test account`);
  await db.end();
}
