// API test: "Finish module" no longer refuses.
// Run from tests/e2e (see README).
//
// It used to answer 400 with "Incomplete: 4.1 Lesson Guide." and stop there,
// so a student who had read the page but never pressed the tick at the bottom
// was stuck: the only way out was to walk back through every reading. Pressing
// Finish now means "I have been through this" and the readings tick
// themselves. Work that has to be handed in is never ticked for them — a
// made-up quiz attempt or submission would show in the Gradebook and Mastery
// as work nobody did — so the answer names what is still outstanding instead.
import { createRequire } from "module";
import { fileURLToPath } from "url";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const jwt = require("jsonwebtoken"); const crypto = require("crypto");

const api = "http://127.0.0.1:4000/api";
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (name, ok, extra = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", name, extra); };

const username = "zz.finish.student";
let userId = null;
try {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [made] = await db.query(
    "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Finish', ?, ?, 'x', 'student', 'active')",
    [`${username}@srtvhs.edu.ph`, username]
  );
  userId = made.insertId;
  const version = await fetch(`${api}/auth/privacy`).then((answer) => answer.json()).then((answer) => answer.data.version);
  const jti = crypto.randomUUID();
  await db.query(
    "INSERT INTO user_profiles (user_id, current_session_jti, privacy_version, privacy_accepted_at, class_name) VALUES (?, ?, ?, NOW(), 'EDISON')",
    [userId, jti, version]
  );
  const [classes] = await db.query("SELECT class_id FROM classes WHERE name = 'EDISON' AND status = 'active'");
  for (const row of classes) {
    await db.query("INSERT INTO class_enrollments (class_id, student_id, enrolled_at) VALUES (?, ?, '2026-06-01 08:00:00')", [row.class_id, userId]);
  }
  const token = jwt.sign({ user_id: userId, username, email: `${username}@srtvhs.edu.ph`, role: "student" }, process.env.JWT_SECRET, { expiresIn: "1d", jwtid: jti });

  // A published module this student can see, with at least one reading they
  // have not ticked — the situation that used to be a dead end.
  const [[module]] = await db.query(
    `SELECT m.module_id, m.title, COUNT(l.lesson_id) AS lessons
     FROM modules m
     JOIN class_enrollments e ON e.class_id = m.class_id AND e.student_id = ?
     JOIN module_lessons l ON l.module_id = m.module_id
     WHERE m.published = 1 AND m.status = 'visible'
     GROUP BY m.module_id HAVING lessons > 0 LIMIT 1`,
    [userId]
  );
  check("a module to finish", Boolean(module), JSON.stringify(module ?? null));
  if (!module) throw new Error("no module");

  const [[before]] = await db.query(
    `SELECT COUNT(*) AS ticked FROM lesson_progress p
     JOIN module_lessons l ON l.lesson_id = p.lesson_id
     WHERE l.module_id = ? AND p.student_id = ? AND p.completed_at IS NOT NULL`,
    [module.module_id, userId]
  );
  check("nothing is ticked to start with", Number(before.ticked) === 0, `${before.ticked} ticked`);

  const answer = await fetch(`${api}/student/modules/${module.module_id}/finish`, {
    method: "POST",
    headers: { Cookie: `traiski_token=${token}`, "X-Requested-With": "TraiSki", "Content-Type": "application/json" },
  });
  const payload = await answer.json().catch(() => ({}));
  check("Finish module is accepted, not refused", answer.status === 200, `${answer.status} ${JSON.stringify(payload.message ?? payload)}`);
  check("it never says Incomplete", !String(payload.message ?? "").startsWith("Incomplete:"), JSON.stringify(payload.message));

  const [[after]] = await db.query(
    `SELECT COUNT(*) AS ticked FROM lesson_progress p
     JOIN module_lessons l ON l.lesson_id = p.lesson_id
     WHERE l.module_id = ? AND p.student_id = ? AND p.completed_at IS NOT NULL`,
    [module.module_id, userId]
  );
  check("the readings ticked themselves", Number(after.ticked) > 0, `${after.ticked} ticked`);

  const [[{ finished }]] = await db.query(
    "SELECT COUNT(*) AS finished FROM module_completions WHERE module_id = ? AND student_id = ?",
    [module.module_id, userId]
  );
  check("the module is recorded as finished", Number(finished) === 1);

  // Nothing was invented: no quiz attempt and no submission appeared.
  const [[{ attempts }]] = await db.query(
    `SELECT COALESCE(SUM(p.attempts), 0) AS attempts FROM lesson_progress p
     JOIN module_lessons l ON l.lesson_id = p.lesson_id
     WHERE l.module_id = ? AND p.student_id = ?`,
    [module.module_id, userId]
  );
  check("no quiz attempt was invented", Number(attempts) === 0, `${attempts} attempts`);
  const [[{ submissions }]] = await db.query(
    "SELECT COUNT(*) AS submissions FROM submissions WHERE student_id = ?",
    [userId]
  );
  check("no submission was invented", Number(submissions) === 0, `${submissions} submissions`);

  // Pressing it twice is harmless.
  const again = await fetch(`${api}/student/modules/${module.module_id}/finish`, {
    method: "POST",
    headers: { Cookie: `traiski_token=${token}`, "X-Requested-With": "TraiSki", "Content-Type": "application/json" },
  });
  check("pressing Finish again is still fine", again.status === 200, String(again.status));
} catch (error) {
  console.error("ERROR", error.message);
} finally {
  if (userId) {
    await db.query("DELETE FROM module_completions WHERE student_id = ?", [userId]);
    await db.query("DELETE FROM lesson_progress WHERE student_id = ?", [userId]);
    await db.query("DELETE FROM class_enrollments WHERE student_id = ?", [userId]);
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [userId]);
    await db.query("DELETE FROM users WHERE user_id = ?", [userId]);
  }
  await db.end();
  console.log(`${pass}/${total} passed; removed the test account`);
}
