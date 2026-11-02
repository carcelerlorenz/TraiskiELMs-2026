// Browser test: admin password only. Run from tests/e2e (see README).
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
const startedAt = new Date(Date.now() - 2000);
const strong = "Exempt!Pass2026xy"; const short = "Ex!mpt2026"; // 10 characters
const UA1 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const UA2 = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const post = (path, body, { cookie, ua = UA1 } = {}) => fetch("http://localhost:4000/api" + path, { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", "User-Agent": ua, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body ?? {}) }).then(async (r) => ({ status: r.status, cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop(), json: await r.json() }));
const make = async (username, role, password) => {
  const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Exempt', ?, ?, ?, ?, 'active')", [`${username}@srtvhs.edu.ph`, username, await bcrypt.hash(password, 10), role]);
  await db.query("INSERT INTO user_profiles (user_id, contact_number, must_change_password) VALUES (?, '09170000372', 0)", [r.insertId]);
  return r.insertId;
};
const admin = await make("zz.audit.exadmin", "admin", strong);
const student = await make("zz.audit.exstudent", "student", strong);
const ids = [admin, student];
const mail = async (uid) => (await db.query("SELECT subject FROM school_mail WHERE user_id = ? ", [uid]))[0].map((m) => m.subject);
await db.query("DELETE FROM login_failures WHERE bucket LIKE ?", ["%zz.audit.ex%"]);
await agreeToPrivacy(db);
try {
  for (const channel of [null, "demo", "sms"]) {
    if (channel) await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)", [channel]);
    else await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
    const l = await post("/auth/login", { identifier: "zz.audit.exadmin", password: strong });
    check(`admin (${channel ?? "authenticator"}): password only, no link screen, no code`, l.status === 200 && l.json.data?.user?.role === "admin" && !l.json.data.two_step && l.json.data.user.mustLinkAuthenticator === false, JSON.stringify(l.json.data).slice(0, 120));
  }
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  const s = await post("/auth/login", { identifier: "zz.audit.exstudent", password: strong });
  check("student (authenticator): still must link the app", s.json.data?.user?.mustLinkAuthenticator === true);
  const a = await post("/auth/login", { identifier: "zz.audit.exadmin", password: strong, owner_only: false, skip_code: true, role: "student" });
  const portal = await fetch("http://localhost:4000/api/auth/me", { headers: { Cookie: a.cookie } }).then((x) => x.status);
  check("admin session is a full session (not setup-only)", portal === 200);
  const skip = await post("/auth/authenticator/skip", {}, { cookie: a.cookie });
  check("admin: no 'Set up later' (refused, no reminder)", skip.status !== 200 && !(await mail(admin)).includes("Authenticator setup pending."), String(skip.status));
  // new-device notice
  const before = (await mail(admin)).filter((x) => x.startsWith("New login")).length;
  await post("/auth/login", { identifier: "zz.audit.exadmin", password: strong });
  const same = (await mail(admin)).filter((x) => x.startsWith("New login")).length;
  check("same device again: no new notice", same === before, `${before} -> ${same}`);
  await post("/auth/login", { identifier: "zz.audit.exadmin", password: strong }, { ua: UA2 });
  const other = (await mail(admin)).filter((x) => x.startsWith("New login")).length;
  check("new device (iPhone): School Mail 'New login' notice", other === same + 1, `${same} -> ${other}`);
  // single session: the older session ended
  const olderRes = await fetch("http://localhost:4000/api/auth/me", { headers: { Cookie: a.cookie } }); const older = olderRes.status; console.log("  older session:", (await olderRes.json()).message);
  check("SINGLE_SESSION: the older admin session ended", older === 401 || older === 403, String(older));
  // audit of success and failure, with IP and device
  const bad = await post("/auth/login", { identifier: "zz.audit.exadmin", password: "Wrong!Pass2026xy" });
  check("wrong password refused", bad.status === 401);
  const [logs] = await db.query("SELECT action, ip_address, device, created_at FROM activity_logs WHERE created_at >= ? AND target LIKE '%zz.audit.exadmin%'", [startedAt]);
  const ok = logs.find((x) => x.action === "Admin logged in"); const fail = logs.find((x) => x.action === "Admin login failed");
  check("audit: 'Admin logged in' with IP, device, time", Boolean(ok?.ip_address && ok.device && ok.created_at), JSON.stringify(ok));
  check("audit: 'Admin login failed' with IP, device, time", Boolean(fail?.ip_address && fail.device && fail.created_at), JSON.stringify(fail));
  // lockout after 5 wrong passwords
  let last; for (let i = 0; i < 4; i++) last = await post("/auth/login", { identifier: "zz.audit.exadmin", password: "Wrong!Pass2026xy" });
  check("5 wrong passwords lock the admin", /Too many attempts\. Try again in \d+ minutes\./.test(last.json.message), last.json.message);
  const locked = await post("/auth/login", { identifier: "zz.audit.exadmin", password: strong });
  check("even the right password while locked", locked.status !== 200, String(locked.status));

} finally {
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  for (const t of ["school_mail", "sign_in_challenges", "trusted_devices", "notifications", "authenticator_backup_codes", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id IN (?)`, [ids]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id IN (?)", [ids]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE ? OR bucket IN (?)", ["%zz.audit.ex%", ids.map((id) => `login-user:${id}`)]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id IN (?) OR target LIKE '%zz.audit.ex%')", [startedAt, ids]);
  console.log(`${pass}/${total} passed; removed the test accounts and ${dl.affectedRows} log rows`);
  await db.end();
}
