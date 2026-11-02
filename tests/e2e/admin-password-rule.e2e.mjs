// Browser test: admin password rule. Run from tests/e2e (see README).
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
const post = (path, body, cookie) => fetch("http://localhost:4000/api" + path, { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "TraiSki", ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body ?? {}) }).then(async (r) => ({ status: r.status, cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => /^traiski_(token|pending)=./.test(c)).pop(), json: await r.json() }));
const short = "Ex!mpt2026"; // 10 characters, passes the 8-character rule
const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Pw', 'zz.audit.expw@srtvhs.edu.ph', 'zz.audit.expw', ?, 'admin', 'active')", [await bcrypt.hash(short, 10)]);
const uid = r.insertId;
await db.query("INSERT INTO user_profiles (user_id, must_change_password) VALUES (?, 0)", [uid]);
await agreeToPrivacy(db);
try {
  const l = await post("/auth/login", { identifier: "zz.audit.expw", password: short });
  check("admin with a 10-character password: logs in, must change it", l.status === 200 && l.json.data.user.mustChangePassword === true);
  const weak = await post("/auth/change-password", { new_password: "Weak!Pass26" }, l.cookie);
  check("new 11-character password refused (12 required)", weak.status === 400 && /at least 12 characters/.test(weak.json.message), weak.json.message);
  const good = await post("/auth/change-password", { new_password: "Strong!Pass2026x" }, l.cookie);
  check("12+ characters with upper, lower, number, symbol accepted", good.status === 200, good.json.message);
} finally {
  for (const t of ["school_mail", "sign_in_challenges", "user_profiles"]) await db.query(`DELETE FROM ${t} WHERE user_id = ?`, [uid]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id = ?", [uid]);
  const [dl] = await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND (actor_id = ? OR target LIKE '%zz.audit.expw%')", [startedAt, uid]);
  console.log(`${pass}/${total} passed; removed the test account and ${dl.affectedRows} log rows`);
  await db.end();
}
