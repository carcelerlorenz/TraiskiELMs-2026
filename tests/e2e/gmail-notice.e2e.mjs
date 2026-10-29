// API test: changing a person's personal Gmail tells them in School Mail.
// Run from tests/e2e (see README).
//
// The mobile number and the authenticator app already send a notice when they
// change; the personal Gmail now does too, because a code for getting back
// into the account can be sent to it. The address is masked in the notice, so
// a notice read over someone's shoulder does not give the whole address away.
import { createRequire } from "module";
import { fileURLToPath } from "url";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const bcrypt = require("bcrypt"); const jwt = require("jsonwebtoken"); const crypto = require("crypto");

const api = "http://127.0.0.1:4000/api";
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (name, ok, extra = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", name, extra); };

const admin = "zz.gmailnotice.admin";
const target = "zz.gmailnotice.student";

// An account that can be edited at once: the privacy agreement is already in.
const make = async (username, role) => {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [row] = await db.query(
    `INSERT INTO users (first_name, last_name, birthdate, sex, email, recovery_email, username, password, role, status)
     VALUES ('Ana', 'Reyes', '2008-05-05', 'male', ?, ?, ?, ?, ?, 'active')`,
    [`${username}@srtvhs.edu.ph`, `${username}.old@gmail.com`, username, await bcrypt.hash("Zz!placeholder123", 10), role]
  );
  const version = await fetch(`${api}/auth/privacy`).then((answer) => answer.json()).then((answer) => answer.data.version);
  await db.query(
    "INSERT INTO user_profiles (user_id, contact_number, privacy_version, privacy_accepted_at) VALUES (?, '09170000111', ?, NOW())",
    [row.insertId, version]
  );
  return row.insertId;
};

try {
  const adminId = await make(admin, "admin");
  const targetId = await make(target, "student");
  await db.query("UPDATE users SET lrn = ? WHERE user_id = ?", ["136512090999", targetId]).catch(() => {});

  const token = jwt.sign(
    { user_id: adminId, username: admin, email: `${admin}@srtvhs.edu.ph`, role: "admin" },
    process.env.JWT_SECRET, { expiresIn: "1d", jwtid: crypto.randomUUID() }
  );

  const [[before]] = await db.query("SELECT recovery_email FROM users WHERE user_id = ?", [targetId]);
  const newGmail = `${target}.new@gmail.com`;
  const answer = await fetch(`${api}/users/${targetId}`, {
    method: "PUT",
    headers: { Cookie: `traiski_token=${token}`, "X-Requested-With": "TraiSki", "Content-Type": "application/json" },
    body: JSON.stringify({
      first_name: "Ana", middle_name: "", last_name: "Reyes", suffix: "",
      birthdate: "2008-05-05", sex: "male",
      email: `${target}@srtvhs.edu.ph`, recovery_email: newGmail,
      username: target, role: "student", status: "active",
      lrn: "136512090999", contact_number: "09170000111",
      guardian_name: "Rosa Reyes", guardian_contact: "09170000112", address: "123 Rizal St.",
    }),
  });
  const payload = await answer.json().catch(() => ({}));
  check("the admin edit is accepted", answer.status === 200, `${answer.status} ${JSON.stringify(payload.message ?? payload)}`);

  const [[after]] = await db.query("SELECT recovery_email FROM users WHERE user_id = ?", [targetId]);
  check("the Gmail is saved", after.recovery_email === newGmail && before.recovery_email !== after.recovery_email, `${before.recovery_email} -> ${after.recovery_email}`);

  const [mail] = await db.query("SELECT subject, body, category FROM school_mail WHERE user_id = ? ORDER BY mail_id DESC LIMIT 3", [targetId]);
  const notice = mail.find((message) => message.subject === "Personal Gmail changed.");
  check("School Mail says the Gmail changed", Boolean(notice), JSON.stringify(mail.map((message) => message.subject)));
  check("it is filed under Account", notice?.category === "account", String(notice?.category));
  check("the address is masked, never written in full", Boolean(notice) && notice.body.includes("•") && !notice.body.includes(newGmail));

  // A save that does not touch the Gmail must not send a second notice.
  const again = await fetch(`${api}/users/${targetId}`, {
    method: "PUT",
    headers: { Cookie: `traiski_token=${token}`, "X-Requested-With": "TraiSki", "Content-Type": "application/json" },
    body: JSON.stringify({
      first_name: "Ana", middle_name: "", last_name: "Reyes", suffix: "",
      birthdate: "2008-05-05", sex: "male",
      email: `${target}@srtvhs.edu.ph`, recovery_email: newGmail,
      username: target, role: "student", status: "active",
      lrn: "136512090999", contact_number: "09170000111",
      guardian_name: "Rosa Reyes", guardian_contact: "09170000112", address: "123 Rizal St.",
    }),
  });
  const [[{ sent }]] = await db.query(
    "SELECT COUNT(*) AS sent FROM school_mail WHERE user_id = ? AND subject = 'Personal Gmail changed.'",
    [targetId]
  );
  check("an unchanged Gmail sends nothing", again.status === 200 && Number(sent) === 1, `${again.status}, ${sent} notice(s)`);
} catch (error) {
  console.error("ERROR", error.message);
} finally {
  await db.query("DELETE FROM users WHERE username IN (?, ?)", [admin, target]);
  await db.end();
  console.log(`${pass}/${total} passed`);
}
