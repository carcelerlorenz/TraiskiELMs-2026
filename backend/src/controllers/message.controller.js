import pool from '../config/database.js';
import { dbErrorResponse } from '../utils/dbErrors.js';
import { notifyNewMessage, notifyUsers } from '../utils/notify.js';
import { taughtBy } from '../utils/classAccess.js';
import { maskRows, rejectInappropriate } from '../utils/profanity.js';
import { logActivity } from '../utils/activityLog.js';
import { messages } from '../utils/messages.js';

// Conversations (direct and group) between people who share a class.

const fullName = "CONCAT_WS(' ', u.first_name, u.middle_name, u.last_name, u.suffix)";

// People this user may start a chat with: for students, the teachers and
// classmates in their active classes; for teachers, their students and the
// other teachers.
async function getContacts(user) {
  if (user.role === 'student') {
    const [rows] = await pool.query(
      `SELECT DISTINCT u.user_id, ${fullName} AS name, u.role,
              IF(u.role = 'teacher', CONCAT(s.subject_name, ' Teacher'), CONCAT('Classmate • ', c.name)) AS detail
       FROM class_enrollments mine
       JOIN classes c ON c.class_id = mine.class_id AND c.status = 'active'
       JOIN subjects s ON s.subject_id = c.subject_id
       LEFT JOIN class_enrollments other ON other.class_id = c.class_id
       JOIN users u ON (u.user_id = c.teacher_id OR u.user_id = other.student_id
                        OR u.user_id IN (SELECT teacher_id FROM class_co_teachers WHERE class_id = c.class_id))
       WHERE mine.student_id = ? AND u.user_id <> ? AND u.status = 'active'
       ORDER BY u.role DESC, name`,
      [user.user_id, user.user_id]
    );
    return dedupe(rows);
  }

  if (user.role === 'teacher') {
    const [rows] = await pool.query(
      `SELECT DISTINCT u.user_id, ${fullName} AS name, u.role, CONCAT('Student • ', c.name) AS detail
       FROM classes c
       JOIN class_enrollments e ON e.class_id = c.class_id
       JOIN users u ON u.user_id = e.student_id
       WHERE ${taughtBy} AND c.status = 'active' AND u.status = 'active'
       UNION
       SELECT u.user_id, ${fullName}, u.role, 'Teacher'
       FROM users u
       WHERE u.role = 'teacher' AND u.status = 'active' AND u.user_id <> ?
       ORDER BY role, name`,
      [user.user_id, user.user_id, user.user_id]
    );
    return dedupe(rows);
  }

  return [];
}

// A person can appear once per shared class; keep the first description.
function dedupe(rows) {
  const seen = new Map();
  for (const row of rows) if (!seen.has(row.user_id)) seen.set(row.user_id, row);
  return [...seen.values()];
}

async function findMembership(conversationId, userId) {
  const [[row]] = await pool.query(
    `SELECT cm.*, cv.type, cv.name
     FROM conversation_members cm
     JOIN conversations cv ON cv.conversation_id = cm.conversation_id
     WHERE cm.conversation_id = ? AND cm.user_id = ?`,
    [conversationId, userId]
  );
  return row ?? null;
}

export const listContacts = async (req, res) => {
  try {
    res.json({ success: true, data: await getContacts(req.user) });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('List contacts error:', error);
    res.status(500).json({ success: false, message: 'Failed to load contacts.' });
  }
};

export const listConversations = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const [rows] = await pool.query(
      `SELECT
         cv.conversation_id, cv.type, cv.name, cv.created_at,
         me.muted, me.priority, me.blocked, me.cleared_at,
         (SELECT COUNT(*) FROM conversation_members m WHERE m.conversation_id = cv.conversation_id) AS member_count,
         other.user_id AS other_user_id,
         CONCAT_WS(' ', ou.first_name, ou.middle_name, ou.last_name, ou.suffix) AS other_name,
         ou.role AS other_role,
         op.last_seen_at AS other_last_seen_at,
         last.body AS last_body, last.deleted_at AS last_deleted_at, last.created_at AS last_at, last.sender_id AS last_sender_id,
         CONCAT_WS(' ', ls.first_name, ls.middle_name, ls.last_name, ls.suffix) AS last_sender_name,
         (SELECT COUNT(*) FROM chat_messages m
           WHERE m.conversation_id = cv.conversation_id
             AND (m.sender_id IS NULL OR m.sender_id <> ?)
             AND m.created_at > COALESCE(me.last_read_at, '1970-01-01')
             AND m.created_at > COALESCE(me.cleared_at, '1970-01-01')) AS unread
       FROM conversation_members me
       JOIN conversations cv ON cv.conversation_id = me.conversation_id
       LEFT JOIN conversation_members other
         ON cv.type = 'direct' AND other.conversation_id = cv.conversation_id AND other.user_id <> me.user_id
       LEFT JOIN users ou ON ou.user_id = other.user_id
       LEFT JOIN user_profiles op ON op.user_id = other.user_id
       LEFT JOIN chat_messages last ON last.message_id = (
         SELECT m.message_id FROM chat_messages m
         WHERE m.conversation_id = cv.conversation_id
         ORDER BY m.created_at DESC, m.message_id DESC LIMIT 1)
       LEFT JOIN users ls ON ls.user_id = last.sender_id
       WHERE me.user_id = ?
         AND (me.cleared_at IS NULL OR last.created_at > me.cleared_at)
       ORDER BY COALESCE(last.created_at, cv.created_at) DESC`,
      [userId, userId]
    );
    // Blocked words are hidden in chats too, including messages sent before
    // a word was added to the list.
    await maskRows(rows, ['last_body']);
    for (const row of rows) {
      if (row.last_deleted_at) row.last_body = 'Message deleted';
      delete row.last_deleted_at;
      // Teachers' privacy: students do not see when a teacher is online.
      if (req.user.role === 'student' && row.other_role === 'teacher') {
        row.other_last_seen_at = null;
        row.presence_hidden = true;
      }
    }
    res.json({ success: true, data: rows });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('List conversations error:', error);
    res.status(500).json({ success: false, message: 'Failed to load conversations.' });
  }
};

// Messages in one conversation (after the member last cleared it). Opening
// the conversation marks it read.
export const getConversationMessages = async (req, res) => {
  try {
    const membership = await findMembership(req.params.id, req.user.user_id);
    if (!membership) return res.status(404).json({ success: false, message: 'Conversation not found.' });

    const [rows] = await pool.query(
      `SELECT m.message_id, m.sender_id, m.body, m.created_at, m.deleted_at IS NOT NULL AS deleted, ${fullName} AS sender_name
       FROM chat_messages m
       LEFT JOIN users u ON u.user_id = m.sender_id
       WHERE m.conversation_id = ? AND m.created_at > COALESCE(?, '1970-01-01')
       ORDER BY m.created_at DESC, m.message_id DESC
       LIMIT 200`,
      [req.params.id, membership.cleared_at]
    );

    await pool.query(
      'UPDATE conversation_members SET last_read_at = NOW(3) WHERE conversation_id = ? AND user_id = ?',
      [req.params.id, req.user.user_id]
    );
    // The bell's notifications for this conversation (titled with the group's
    // or the other person's name) are read too, so the bell and the Messages
    // badge agree.
    const [[other]] = membership.type === 'group'
      ? [[{ name: membership.name }]]
      : await pool.query(
        `SELECT CONCAT_WS(' ', u.first_name, u.middle_name, u.last_name, u.suffix) AS name FROM conversation_members cm
         JOIN users u ON u.user_id = cm.user_id WHERE cm.conversation_id = ? AND cm.user_id <> ? LIMIT 1`,
        [req.params.id, req.user.user_id]
      );
    if (other?.name) {
      await pool.query(
        "UPDATE notifications SET is_read = 1 WHERE user_id = ? AND category = 'Message' AND title = ? AND is_read = 0",
        [req.user.user_id, other.name]
      );
    }

    await maskRows(rows, ['body']);
    for (const row of rows) {
      row.deleted = Boolean(row.deleted);
      if (row.deleted) row.body = null;
    }
    res.json({ success: true, data: rows.reverse() });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Get messages error:', error);
    res.status(500).json({ success: false, message: 'Failed to load messages.' });
  }
};

// Opens (or reuses) the direct conversation with one contact.
export const startDirectConversation = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const userId = req.user.user_id;
    const otherId = Number(req.body.user_id);
    const contacts = await getContacts(req.user);
    if (!contacts.some((contact) => contact.user_id === otherId)) {
      return res.status(403).json({ success: false, message: messages.accessDenied });
    }

    const [[existing]] = await connection.query(
      `SELECT cv.conversation_id
       FROM conversations cv
       JOIN conversation_members a ON a.conversation_id = cv.conversation_id AND a.user_id = ?
       JOIN conversation_members b ON b.conversation_id = cv.conversation_id AND b.user_id = ?
       WHERE cv.type = 'direct'
       LIMIT 1`,
      [userId, otherId]
    );
    if (existing) {
      // Bring it back if this user had removed it.
      await connection.query(
        'UPDATE conversation_members SET cleared_at = NULL WHERE conversation_id = ? AND user_id = ? AND cleared_at IS NOT NULL AND NOT EXISTS (SELECT 1 FROM chat_messages WHERE conversation_id = ? AND created_at > cleared_at)',
        [existing.conversation_id, userId, existing.conversation_id]
      );
      return res.json({ success: true, data: { conversation_id: existing.conversation_id } });
    }

    await connection.beginTransaction();
    const [result] = await connection.query("INSERT INTO conversations (type, created_by) VALUES ('direct', ?)", [userId]);
    await connection.query(
      'INSERT INTO conversation_members (conversation_id, user_id) VALUES ?',
      [[[result.insertId, userId], [result.insertId, otherId]]]
    );
    await connection.commit();

    res.status(201).json({ success: true, data: { conversation_id: result.insertId } });
  } catch (error) {
    await connection.rollback();
    if (dbErrorResponse(res, error)) return;
    console.error('Start conversation error:', error);
    res.status(500).json({ success: false, message: 'Failed to start conversation.' });
  } finally {
    connection.release();
  }
};

// Teachers create class groups from their own students.
export const createGroupConversation = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const name = String(req.body.name ?? '').trim();
    const memberIds = [...new Set((req.body.member_ids ?? []).map(Number))];
    if (!name) return res.status(400).json({ success: false, message: 'Group name is required.' });
    if (memberIds.length === 0) return res.status(400).json({ success: false, message: 'Member is required.' });

    const allowed = new Set((await getContacts(req.user)).filter((c) => c.role === 'student').map((c) => c.user_id));
    if (memberIds.some((id) => !allowed.has(id))) {
      return res.status(403).json({ success: false, message: messages.accessDenied });
    }

    await connection.beginTransaction();
    const [result] = await connection.query(
      "INSERT INTO conversations (type, name, created_by) VALUES ('group', ?, ?)",
      [name.slice(0, 150), req.user.user_id]
    );
    await connection.query(
      'INSERT INTO conversation_members (conversation_id, user_id) VALUES ?',
      [[req.user.user_id, ...memberIds].map((id) => [result.insertId, id])]
    );
    await connection.query(
      'INSERT INTO chat_messages (conversation_id, sender_id, body) VALUES (?, ?, ?)',
      [result.insertId, req.user.user_id, `Welcome to ${name}!`]
    );
    await connection.commit();

    await notifyUsers(memberIds, { title: name, message: 'You were added to a class group', category: 'Message', page: 'Messages' });

    res.status(201).json({ success: true, data: { conversation_id: result.insertId } });
  } catch (error) {
    await connection.rollback();
    if (dbErrorResponse(res, error)) return;
    console.error('Create group error:', error);
    res.status(500).json({ success: false, message: 'Failed to create group.' });
  } finally {
    connection.release();
  }
};

export const sendMessage = async (req, res) => {
  try {
    // The same check as Peer Learning: a message with an inappropriate word is not sent.
    const body = String(req.body.body ?? '').trim();
    if (!body) return res.status(400).json({ success: false, message: 'Message is required.' });
    if (await rejectInappropriate(req, res, 'Message', body)) return;
    if (body.length > 5000) return res.status(400).json({ success: false, message: 'Maximum 5,000 characters.' });

    const membership = await findMembership(req.params.id, req.user.user_id);
    if (!membership) return res.status(404).json({ success: false, message: 'Conversation not found.' });
    if (membership.blocked) return res.status(403).json({ success: false, message: 'Conversation blocked.' });

    const [result] = await pool.query(
      'INSERT INTO chat_messages (conversation_id, sender_id, body) VALUES (?, ?, ?)',
      [req.params.id, req.user.user_id, body]
    );
    await pool.query(
      'UPDATE conversation_members SET last_read_at = NOW(3) WHERE conversation_id = ? AND user_id = ?',
      [req.params.id, req.user.user_id]
    );

    const [[message]] = await pool.query(
      `SELECT m.message_id, m.sender_id, m.body, m.created_at, ${fullName} AS sender_name
       FROM chat_messages m LEFT JOIN users u ON u.user_id = m.sender_id WHERE m.message_id = ?`,
      [result.insertId]
    );
    // The sender waits for the message to be saved, not for everyone else to
    // be told about it: the bell is caught up by the next poll either way, so
    // telling them after the answer keeps a send on a slow connection short.
    res.status(201).json({ success: true, data: message });

    // Past this point the answer is already on its way, so nothing here may
    // reach the catch below: it would try to answer a second time. The
    // message is saved either way; a bell that misses one is caught up by
    // the next poll.
    try {
      const [members] = await pool.query(
        'SELECT user_id FROM conversation_members WHERE conversation_id = ? AND user_id <> ? AND muted = 0 AND blocked = 0',
        [req.params.id, req.user.user_id]
      );
      const [[sender]] = await pool.query('SELECT first_name, last_name FROM users WHERE user_id = ?', [req.user.user_id]);
      // What it says stays in the conversation; the bell names only who wrote.
      await notifyNewMessage(members.map((m) => m.user_id), {
        title: membership.type === 'group' ? membership.name : `${sender.first_name} ${sender.last_name}`,
        message: membership.type === 'group'
          ? `${sender.first_name} ${sender.last_name} sent a message`
          : 'Sent you a message'
      });
    } catch (error) {
      console.error('Message notification error:', error.message);
    }
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Send message error:', error);
    res.status(500).json({ success: false, message: 'Failed to send message.' });
  }
};

// DELETE A MESSAGE: only its sender. The text is erased for everyone and the
// conversation shows "This message was deleted"; the notifications it caused
// are removed too, so the text does not stay in anyone's bell.
export const deleteMessage = async (req, res) => {
  try {
    const [[message]] = await pool.query(
      `SELECT message_id, conversation_id, body, created_at FROM chat_messages
       WHERE message_id = ? AND sender_id = ? AND deleted_at IS NULL`,
      [req.params.messageId, req.user.user_id]
    );
    if (!message || !(await findMembership(message.conversation_id, req.user.user_id))) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    await pool.query("UPDATE chat_messages SET body = '', deleted_at = NOW() WHERE message_id = ?", [message.message_id]);
    // The notifications sendMessage made: the members, a message preview, at
    // about the time it was sent.
    const [[sender]] = await pool.query('SELECT first_name FROM users WHERE user_id = ?', [req.user.user_id]);
    await pool.query(
      `DELETE n FROM notifications n
       JOIN conversation_members cm ON cm.user_id = n.user_id AND cm.conversation_id = ?
       WHERE n.category = 'Message' AND n.message IN (?, ?)
         AND n.created_at BETWEEN ? - INTERVAL 5 SECOND AND ? + INTERVAL 5 MINUTE`,
      [message.conversation_id, message.body.slice(0, 140), `${sender?.first_name}: ${message.body.slice(0, 120)}`, message.created_at, message.created_at]
    );
    res.json({ success: true, message: 'Message deleted.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Delete message error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete message.' });
  }
};

// body: any of { muted, priority, blocked } as booleans
export const updateConversationSettings = async (req, res) => {
  try {
    const membership = await findMembership(req.params.id, req.user.user_id);
    if (!membership) return res.status(404).json({ success: false, message: 'Conversation not found.' });

    const changes = ['muted', 'priority', 'blocked'].filter((key) => typeof req.body[key] === 'boolean');
    if (changes.length === 0) return res.status(400).json({ success: false, message: 'Nothing to update.' });

    await pool.query(
      `UPDATE conversation_members SET ${changes.map((key) => `${key} = ?`).join(', ')} WHERE conversation_id = ? AND user_id = ?`,
      [...changes.map((key) => (req.body[key] ? 1 : 0)), req.params.id, req.user.user_id]
    );
    res.json({ success: true, message: 'Conversation updated.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Update conversation error:', error);
    res.status(500).json({ success: false, message: 'Failed to update conversation.' });
  }
};

// Removes the conversation from this user's list (other members keep it).
export const clearConversation = async (req, res) => {
  try {
    const [result] = await pool.query(
      'UPDATE conversation_members SET cleared_at = NOW(3), last_read_at = NOW(3) WHERE conversation_id = ? AND user_id = ?',
      [req.params.id, req.user.user_id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Conversation not found.' });
    res.json({ success: true, message: 'Conversation removed.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Clear conversation error:', error);
    res.status(500).json({ success: false, message: 'Failed to remove conversation.' });
  }
};
