// Browser test: link screen codes. Run from tests/e2e (see README).
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { agreeToPrivacy } from "./helpers.mjs";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const bcrypt = require("bcrypt");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };
const startedAt = new Date(Date.now() - 2000); const pw = "LinkAlt!Pass2026x";
const H = { "Content-Type": "application/json", "X-Requested-With": "TraiSki" };
const post = (path, body, cookie) => fetch("http://localhost:4000/api" + path, { method: "POST", headers: { ...H, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body ?? {}) }).then(async (r) => ({ status: r.status, cookie: r.headers.get("set-cookie")?.split(";")[0], json: await r.json() }));
const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'LinkAlt', 'zz.audit.linkalt@srtvhs.edu.ph', 'zz.audit.linkalt', ?, 'student', 'active')", [await bcrypt.hash(pw, 10)]);
const uid = r.insertId;
await db.query("INSERT INTO user_profiles (user_id, contact_number, must_change_password) VALUES (?, '09170000372', 0)", [uid]);
await agreeToPrivacy(db);
try {
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  const l = await post("/auth/login", { identifier: "zz.audit.linkalt", password: pw });
  check("link session", l.json.data?.user?.mustLinkAuthenticator === true);
  // demo channel stands in for a configured SMS gateway
  await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'demo') ON DUPLICATE KEY UPDATE setting_value = 'demo'");
  const s = await post("/auth/authenticator/alt/send", { method: "sms" }, l.cookie);
  check("link screen: text code sent", s.status === 200 && s.json.message === "Code sent." && s.json.data.sent_to === "+63 ••• ••• 0372", JSON.stringify(s.json).slice(0, 160));
  const again = await post("/auth/authenticator/alt/send", { method: "sms", challenge: s.json.data.challenge }, l.cookie);
  check("resend within 60 s refused", again.status === 429);
  const portalBefore = await fetch("http://localhost:4000/api/student/overview", { headers: { Cookie: l.cookie } }).then((x) => x.status);
  check("portal closed before the code", portalBefore === 401, String(portalBefore));
  const bad = await post("/auth/authenticator/alt/verify", { challenge: s.json.data.challenge, code: s.json.data.demo_code === "000000" ? "111111" : "000000" }, l.cookie);
  check("wrong code: Incorrect code.", bad.status === 401 && /^Incorrect code\./.test(bad.json.message));
  const ok = await post("/auth/authenticator/alt/verify", { challenge: s.json.data.challenge, code: s.json.data.demo_code }, l.cookie);
  check("right code: full session", ok.status === 200 && Boolean(ok.cookie));
  const portal = await fetch("http://localhost:4000/api/student/overview", { headers: { Cookie: ok.cookie } }).then((x) => x.status);
  check("portal opens", portal === 200, String(portal));
  const other = await post("/auth/login/verify", { challenge: s.json.data.challenge, code: s.json.data.demo_code });
  check("code is used up", other.status !== 200);
} finally {
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const t of ["school_mail", "sign_in_challenges", "trusted_devices", "notifications", "authenticator_backup_codes", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id = ?`, [uid]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id = ?", [uid]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id = ? OR target LIKE '%zz.audit.linkalt%')", [startedAt, uid]);
  console.log(`${pass}/${total} passed; removed the test account and ${dl.affectedRows} log rows`);
  await db.end();
}
