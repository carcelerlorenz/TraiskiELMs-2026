import pool from '../config/database.js';
import { dbErrorResponse } from '../utils/dbErrors.js';
import { logActivity } from '../utils/activityLog.js';

// Peer Learning: a school-wide community where students and teachers discuss
// subjects. Teachers moderate; authors can delete their own posts and comments.

const discussionTypes = ['Question', 'Study Tip', 'Resource', 'Idea'];

// Section shown next to an author: the student's section from their class
// enrollments, or "Faculty".
const authorSection = `IF(u.role = 'student', COALESCE(
    (SELECT GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ', ')
     FROM class_enrollments e JOIN classes c ON c.class_id = e.class_id
     WHERE e.student_id = u.user_id AND c.status = 'active'),
    'Student'), 'Faculty')`;

export const getDiscussions = async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [subjects] = await pool.query(
      "SELECT subject_id, subject_name FROM subjects WHERE status = 'active' ORDER BY subject_name"
    );

    const [discussions] = await pool.query(
      `SELECT d.discussion_id, d.subject_id, s.subject_name, d.created_by, d.title, d.content, d.type, d.tags, d.created_at,
              CONCAT(u.first_name, ' ', u.last_name) AS author_name, ${authorSection} AS author_section,
              (SELECT COUNT(*) FROM discussion_likes l WHERE l.discussion_id = d.discussion_id) AS helpful_count,
              EXISTS (SELECT 1 FROM discussion_likes l WHERE l.discussion_id = d.discussion_id AND l.user_id = ?) AS liked,
              EXISTS (SELECT 1 FROM discussion_reports r WHERE r.discussion_id = d.discussion_id AND r.reply_id IS NULL AND r.reported_by = ?) AS reported
       FROM discussions d
       JOIN subjects s ON s.subject_id = d.subject_id
       JOIN users u ON u.user_id = d.created_by
       LEFT JOIN user_profiles p ON p.user_id = u.user_id
       WHERE d.status = 'active'
       ORDER BY d.created_at DESC
       LIMIT 200`,
      [userId, userId]
    );

    const ids = discussions.map((item) => item.discussion_id);
    const [replies] = ids.length
      ? await pool.query(
          `SELECT r.reply_id, r.discussion_id, r.user_id, r.content, r.helpful, r.created_at,
                  CONCAT(u.first_name, ' ', u.last_name) AS author_name,
                  EXISTS (SELECT 1 FROM discussion_reports x WHERE x.reply_id = r.reply_id AND x.reported_by = ?) AS reported
           FROM discussion_replies r
           JOIN users u ON u.user_id = r.user_id
           WHERE r.discussion_id IN (?) AND r.status = 'active'
           ORDER BY r.created_at`,
          [userId, ids]
        )
      : [[]];

    res.json({
      success: true,
      data: {
        subjects,
        discussions: discussions.map((discussion) => ({
          ...discussion,
          replies: replies.filter((reply) => reply.discussion_id === discussion.discussion_id)
        }))
      }
    });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Get discussions error:', error);
    res.status(500).json({ success: false, message: 'Error loading discussions' });
  }
};

export const createDiscussion = async (req, res) => {
  const title = String(req.body.title ?? '').trim();
  const content = String(req.body.content ?? '').trim();
  const type = discussionTypes.includes(req.body.type) ? req.body.type : 'Question';

  if (!title || !content) {
    return res.status(400).json({ success: false, message: 'Enter a topic and details.' });
  }
  if (title.length > 200) {
    return res.status(400).json({ success: false, message: 'The topic must be 200 characters or fewer.' });
  }

  try {
    const [[subject]] = await pool.query(
      "SELECT subject_id FROM subjects WHERE subject_id = ? AND status = 'active'",
      [req.body.subject_id]
    );
    if (!subject) return res.status(400).json({ success: false, message: 'Choose a subject.' });

    const [result] = await pool.query(
      'INSERT INTO discussions (subject_id, created_by, title, content, type, tags) VALUES (?, ?, ?, ?, ?, ?)',
      [subject.subject_id, req.user.user_id, title.slice(0, 200), content, type, String(req.body.tags ?? '').trim().slice(0, 255) || null]
    );
    res.status(201).json({ success: true, message: 'Discussion started successfully', discussionId: result.insertId });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Create discussion error:', error);
    res.status(500).json({ success: false, message: 'Error creating discussion' });
  }
};

export const createReply = async (req, res) => {
  const content = String(req.body.content ?? '').trim();
  if (!content) return res.status(400).json({ success: false, message: 'Write a response first.' });

  try {
    const [[discussion]] = await pool.query(
      "SELECT discussion_id FROM discussions WHERE discussion_id = ? AND status = 'active'",
      [req.params.id]
    );
    if (!discussion) return res.status(404).json({ success: false, message: 'Discussion not found.' });

    const [result] = await pool.query(
      'INSERT INTO discussion_replies (discussion_id, user_id, content) VALUES (?, ?, ?)',
      [discussion.discussion_id, req.user.user_id, content]
    );
    res.status(201).json({ success: true, message: 'Response posted', replyId: result.insertId });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Create reply error:', error);
    res.status(500).json({ success: false, message: 'Error posting response' });
  }
};

// Toggles this user's "Helpful" vote on a discussion.
export const toggleLike = async (req, res) => {
  try {
    const [[discussion]] = await pool.query(
      "SELECT discussion_id FROM discussions WHERE discussion_id = ? AND status = 'active'",
      [req.params.id]
    );
    if (!discussion) return res.status(404).json({ success: false, message: 'Discussion not found.' });

    const [removed] = await pool.query(
      'DELETE FROM discussion_likes WHERE discussion_id = ? AND user_id = ?',
      [discussion.discussion_id, req.user.user_id]
    );
    if (removed.affectedRows === 0) {
      await pool.query('INSERT INTO discussion_likes (discussion_id, user_id) VALUES (?, ?)', [discussion.discussion_id, req.user.user_id]);
    }
    res.json({ success: true, data: { liked: removed.affectedRows === 0 } });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Toggle like error:', error);
    res.status(500).json({ success: false, message: 'Error updating your vote' });
  }
};

// The discussion's author or a teacher marks a reply as the helpful answer.
export const setReplyHelpful = async (req, res) => {
  try {
    const [[reply]] = await pool.query(
      `SELECT r.reply_id, d.created_by FROM discussion_replies r
       JOIN discussions d ON d.discussion_id = r.discussion_id
       WHERE r.reply_id = ? AND r.status = 'active'`,
      [req.params.id]
    );
    if (!reply) return res.status(404).json({ success: false, message: 'Response not found.' });
    if (req.user.role !== 'teacher' && reply.created_by !== req.user.user_id) {
      return res.status(403).json({ success: false, message: 'Only the author of the discussion or a teacher can do this.' });
    }

    await pool.query('UPDATE discussion_replies SET helpful = ? WHERE reply_id = ?', [req.body.helpful === false ? 0 : 1, reply.reply_id]);
    res.json({ success: true, message: 'Response updated' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Mark helpful error:', error);
    res.status(500).json({ success: false, message: 'Error updating the response' });
  }
};

// Authors delete their own posts (archived); teachers remove any post (hidden),
// which admins can still review in Peer Moderation.
async function removeItem(req, res, { table, key, ownerColumn, label }) {
  try {
    const [[item]] = await pool.query(
      `SELECT ${key} AS id, ${ownerColumn} AS owner_id FROM ${table} WHERE ${key} = ? AND status = 'active'`,
      [req.params.id]
    );
    if (!item) return res.status(404).json({ success: false, message: `${label} not found.` });

    const isOwner = item.owner_id === req.user.user_id;
    if (!isOwner && req.user.role !== 'teacher') {
      return res.status(403).json({ success: false, message: `You can only delete your own ${label.toLowerCase()}.` });
    }

    await pool.query(`UPDATE ${table} SET status = ? WHERE ${key} = ?`, [isOwner ? 'archived' : 'hidden', item.id]);
    if (!isOwner) await logActivity(req, `Peer ${label.toLowerCase()} removed by teacher`, `#${item.id}`, 'Moderation');

    res.json({ success: true, message: `${label} removed` });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error(`Remove ${label} error:`, error);
    res.status(500).json({ success: false, message: `Error removing the ${label.toLowerCase()}` });
  }
}

export const deleteDiscussion = (req, res) =>
  removeItem(req, res, { table: 'discussions', key: 'discussion_id', ownerColumn: 'created_by', label: 'Discussion' });

export const deleteReply = (req, res) =>
  removeItem(req, res, { table: 'discussion_replies', key: 'reply_id', ownerColumn: 'user_id', label: 'Comment' });

// body: { discussion_id, reply_id?, reason, details? }
export const reportContent = async (req, res) => {
  const reason = String(req.body.reason ?? '').trim();
  if (!reason) return res.status(400).json({ success: false, message: 'Choose a reason.' });

  try {
    const replyId = req.body.reply_id ? Number(req.body.reply_id) : null;
    const [[target]] = replyId
      ? await pool.query("SELECT discussion_id FROM discussion_replies WHERE reply_id = ? AND status = 'active'", [replyId])
      : await pool.query("SELECT discussion_id FROM discussions WHERE discussion_id = ? AND status = 'active'", [req.body.discussion_id]);
    if (!target) return res.status(404).json({ success: false, message: 'The post no longer exists.' });

    const [[already]] = await pool.query(
      `SELECT 1 AS found FROM discussion_reports
       WHERE discussion_id = ? AND reported_by = ? AND ${replyId ? 'reply_id = ?' : 'reply_id IS NULL'}`,
      replyId ? [target.discussion_id, req.user.user_id, replyId] : [target.discussion_id, req.user.user_id]
    );
    if (already) return res.json({ success: true, message: 'You already reported this.' });

    await pool.query(
      'INSERT INTO discussion_reports (discussion_id, reply_id, reported_by, reason, details) VALUES (?, ?, ?, ?, ?)',
      [target.discussion_id, replyId, req.user.user_id, reason.slice(0, 255), String(req.body.details ?? '').trim() || null]
    );
    res.status(201).json({ success: true, message: 'Report submitted' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Report error:', error);
    res.status(500).json({ success: false, message: 'Error submitting the report' });
  }
};
