// API test: what a chat message puts in the other person's bell.
// Run from tests/e2e (see README).
//
// The notification used to carry the message itself, so anyone glancing at a
// phone read the conversation without opening it, and every line sent left
// its own entry: five lines in a row buried everything else in the bell. It
// now names only who wrote, and a sender keeps one unread entry until the
// person has read it.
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

const sender = "zz.msg.sender";
const reader = "zz.msg.reader";
const secret = "Meet me behind the canteen at 3";

const make = async (username, first, last) => {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [row] = await db.query(
    "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, 'student', 'active')",
    [first, last, `${username}@srtvhs.edu.ph`, username, await bcrypt.hash("Zz!placeholder123", 10)]
  );
  const version = await fetch(`${api}/auth/privacy`).then((answer) => answer.json()).then((answer) => answer.data.version);
  await db.query(
    "INSERT INTO user_profiles (user_id, privacy_version, privacy_accepted_at, class_name) VALUES (?, ?, NOW(), 'EDISON')",
    [row.insertId, version]
  );
  // Classmates, so they are allowed to message each other at all.
  const [classes] = await db.query("SELECT class_id FROM classes WHERE name = 'EDISON' AND status = 'active'");
  for (const klass of classes) {
    await db.query("INSERT INTO class_enrollments (class_id, student_id, enrolled_at) VALUES (?, ?, '2026-06-01 08:00:00')", [klass.class_id, row.insertId]);
  }
  return row.insertId;
};
const tokenFor = (id, username) =>
  jwt.sign({ user_id: id, username, email: `${username}@srtvhs.edu.ph`, role: "student" }, process.env.JWT_SECRET, { expiresIn: "1d", jwtid: crypto.randomUUID() });

let conversationId = null;
try {
  const senderId = await make(sender, "Juan", "Dela Cruz");
  const readerId = await make(reader, "Maria", "Santos");
  const senderToken = tokenFor(senderId, sender);

  const post = (path, body, token) =>
    fetch(api + path, {
      method: "POST",
      headers: { Cookie: `traiski_token=${token}`, "X-Requested-With": "TraiSki", "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

  const started = await post("/messages/conversations/direct", { user_id: readerId }, senderToken);
  const startedBody = await started.json().catch(() => ({}));
  conversationId = startedBody?.data?.conversation_id ?? startedBody?.data;
  check("a direct conversation opens", started.status < 400 && Boolean(conversationId), `${started.status} ${JSON.stringify(startedBody).slice(0, 120)}`);
  if (!conversationId) throw new Error("no conversation");

  const sent = await post(`/messages/conversations/${conversationId}/messages`, { body: secret }, senderToken);
  check("the message is sent", sent.status === 201, String(sent.status));
  // The bell is filled in after the answer, so give it a moment to land.
  await new Promise((wait) => setTimeout(wait, 1200));

  const [[notice]] = await db.query(
    `SELECT title, message, category, link_page FROM notifications
     WHERE user_id = ? ORDER BY notification_id DESC LIMIT 1`,
    [readerId]
  );
  check("the reader is told", Boolean(notice), JSON.stringify(notice ?? null));
  check("it names who wrote", notice?.title === "Juan Dela Cruz", String(notice?.title));
  check("it does NOT carry the message", Boolean(notice) && !notice.message.includes(secret) && !notice.message.includes("canteen"), JSON.stringify(notice?.message));
  check("it says only that there is one", notice?.message === "Sent you a message", JSON.stringify(notice?.message));
  check("it opens Messages", notice?.link_page === "Messages" && notice?.category === "Message", `${notice?.link_page} / ${notice?.category}`);

  // --------------------------------------------- three more lines in a row
  for (const line of ["second", "third", "fourth"]) {
    await post(`/messages/conversations/${conversationId}/messages`, { body: line }, senderToken);
    await new Promise((wait) => setTimeout(wait, 400));
  }
  await new Promise((wait) => setTimeout(wait, 1000));
  const [[{ unread }]] = await db.query(
    "SELECT COUNT(*) AS unread FROM notifications WHERE user_id = ? AND category = 'Message' AND is_read = 0",
    [readerId]
  );
  check("four messages leave one unread entry, not four", Number(unread) === 1, `${unread} entries`);

  // ------------------------------------- once read, the next one is its own
  await db.query("UPDATE notifications SET is_read = 1 WHERE user_id = ?", [readerId]);
  await post(`/messages/conversations/${conversationId}/messages`, { body: "after reading" }, senderToken);
  await new Promise((wait) => setTimeout(wait, 1200));
  const [[{ again }]] = await db.query(
    "SELECT COUNT(*) AS again FROM notifications WHERE user_id = ? AND category = 'Message' AND is_read = 0",
    [readerId]
  );
  check("a message after reading starts a new entry", Number(again) === 1, `${again} entries`);
} catch (error) {
  console.error("ERROR", error.message);
} finally {
  const [rows] = await db.query("SELECT user_id FROM users WHERE username IN (?, ?)", [sender, reader]);
  const ids = rows.map((row) => row.user_id);
  if (conversationId) {
    await db.query("DELETE FROM chat_messages WHERE conversation_id = ?", [conversationId]);
    await db.query("DELETE FROM conversation_members WHERE conversation_id = ?", [conversationId]);
    await db.query("DELETE FROM conversations WHERE conversation_id = ?", [conversationId]);
  }
  if (ids.length) {
    await db.query("DELETE FROM notifications WHERE user_id IN (?)", [ids]);
    await db.query("DELETE FROM class_enrollments WHERE student_id IN (?)", [ids]);
  }
  await db.query("DELETE FROM users WHERE username IN (?, ?)", [sender, reader]);
  await db.end();
  console.log(`${pass}/${total} passed; removed the test accounts`);
}
