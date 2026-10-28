// Browser test: sessions from the older setup-only scheme. Run from tests/e2e
// (see README).
//
// The authenticator setup used to run on the session cookie itself, with a
// "link" claim the server merely asked the pages to respect. A refresh on the
// QR screen then opened the dashboard. Setup now runs on a short-lived
// pending token in its own cookie (backend utils/pendingLogin.js), so any
// token still carrying "link" is from the old scheme and is refused: those
// people log in again. Checked here for both an admin and a student, since
// the student's used to be honoured.
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { agreeToPrivacy } from "./helpers.mjs";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const jwt = require("jsonwebtoken"); const crypto = require("crypto");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };
const ids = [];
const make = async (username, role) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Stale', ?, ?, 'x', ?, 'active')", [`${username}@srtvhs.edu.ph`, username, role]);
  ids.push(r.insertId);
  const jti = crypto.randomUUID();
  await db.query("INSERT INTO user_profiles (user_id, current_session_jti) VALUES (?, ?)", [r.insertId, jti]);
  return jwt.sign({ user_id: r.insertId, username, email: `${username}@srtvhs.edu.ph`, role, link: true, rm: false }, process.env.JWT_SECRET, { expiresIn: "1d", jwtid: jti });
};
await agreeToPrivacy(db);
try {
  const adminToken = await make("zz.audit.staleadmin", "admin");
  const studentToken = await make("zz.audit.stalestudent", "student");
  const me = (token) => fetch("http://localhost:4000/api/auth/me", { headers: { Cookie: `traiski_token=${token}` } }).then(async (r) => ({ status: r.status, json: await r.json() }));
  const a = await me(adminToken);
  check("old setup-only admin session: ended (back to login)", a.status === 403 && a.json.code === "SESSION_ENDED", JSON.stringify(a.json));
  const s = await me(studentToken);
  check("old setup-only student session: ended (back to login)", s.status === 403 && s.json.code === "SESSION_ENDED", JSON.stringify(s.json));
  // Nor can an old setup-only token still reach the setup it was made for.
  const setup = await fetch("http://localhost:4000/api/auth/authenticator/setup", {
    method: "POST",
    headers: { Cookie: `traiski_token=${studentToken}`, "X-Requested-With": "TraiSki" },
  }).then(async (r) => ({ status: r.status, json: await r.json() }));
  check("old setup-only session cannot link an app either", setup.status === 403 && setup.json.code === "SESSION_ENDED", JSON.stringify(setup.json));
} finally {
  await db.query("DELETE FROM user_profiles WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  console.log(`${pass}/${total} passed; removed the test accounts`);
  await db.end();
}
