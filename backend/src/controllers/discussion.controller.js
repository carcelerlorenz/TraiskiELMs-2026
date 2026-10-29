import pool from '../config/database.js';
import { dbErrorResponse } from '../utils/dbErrors.js';
import { logActivity } from '../utils/activityLog.js';
import { maskRows, rejectInappropriate } from '../utils/profanity.js';
import { notifyUsers } from '../utils/notify.js';
import { messages } from '../utils/messages.js';

// Peer Learning: a school-wide community where students and teachers discuss
// subjects. A student's post waits for an admin's approval ('pending') before
// others see it. Teachers moderate; authors can delete their own posts and
// comments. Blocked words are hidden as "****" when posted and when shown.

const discussionTypes = ['Question', 'Study Tip', 'Resource', 'Idea'];
// Who a post is for. Only a teacher chooses; a student's post is always
// 'all'. 'section' goes with the class_id of one of the teacher's sections.
const audiences = ['all', 'students', 'teachers', 'section'];

// The teacher's own active classes (main or co-teacher), which are the
// sections they may address a post to.
async function teacherSections(teacherId) {
  const [rows] = await pool.query(
    `SELECT c.class_id, c.subject_id, c.name
     FROM classes c
     LEFT JOIN class_co_teachers ct ON ct.class_id = c.class_id
     WHERE c.status = 'active' AND (c.teacher_id = ? OR ct.teacher_id = ?)
     GROUP BY c.class_id, c.subject_id, c.name
     ORDER BY c.name`,
    [teacherId, teacherId]
  );
  return rows;
}
// Different students reporting the same post or comment hide it until reviewed.
const autoHideReports = 10;

const reportReasons = [
  'Inappropriate language',
  'Bullying or harassment',
  'Spam or unrelated content',
  'Sharing answers to graded work',
  'False or misleading information',
  'Other'
];

// Section shown next to an author: the student's section from their class
// enrollments, or "Teacher".
const authorSection = `IF(u.role = 'student', COALESCE(
    (SELECT GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ', ')
     FROM class_enrollments e JOIN classes c ON c.class_id = e.class_id
     WHERE e.student_id = u.user_id AND c.status = 'active'),
    'Student'), 'Teacher')`;

// True when the user (?, ?, ?) teaches or is enrolled in subject s.subject_id
// through an active class.
const mySubject = `EXISTS (
    SELECT 1 FROM classes c
    LEFT JOIN class_co_teachers ct ON ct.class_id = c.class_id
    LEFT JOIN class_enrollments e ON e.class_id = c.class_id
    WHERE c.subject_id = s.subject_id AND c.status = 'active'
      AND (c.teacher_id = ? OR ct.teacher_id = ? OR e.student_id = ?))`;

const openReports = (where) =>
  `(SELECT COUNT(*) FROM discussion_reports x WHERE ${where} AND x.status <> 'resolved')`;

const fullName = async (userId) => {
  const [[user]] = await pool.query("SELECT CONCAT_WS(' ', first_name, middle_name, last_name, suffix) AS name FROM users WHERE user_id = ?", [userId]);
  return user?.name ?? 'Someone';
};

// Teachers of the subject's active classes, main and co-teachers.
async function subjectTeacherIds(subjectId) {
  const [rows] = await pool.query(
    `SELECT c.teacher_id AS user_id FROM classes c
     WHERE c.subject_id = ? AND c.status = 'active' AND c.teacher_id IS NOT NULL
     UNION
     SELECT ct.teacher_id FROM class_co_teachers ct
     JOIN classes c ON c.class_id = ct.class_id
     WHERE c.subject_id = ? AND c.status = 'active'`,
    [subjectId, subjectId]
  );
  return rows.map((row) => row.user_id);
}

async function adminIds() {
  const [rows] = await pool.query("SELECT user_id FROM users WHERE role = 'admin' AND status = 'active'");
  return rows.map((row) => row.user_id);
}

const notifyPeer = (userIds, title, message) =>
  notifyUsers(userIds, { title, message, category: 'Community', page: 'Peer Learning' });

const quoted = (text, max = 60) => `“${text.length > max ? `${text.slice(0, max - 1)}…` : text}”`;

// For the Peer Learning menu dot: new posts by others (Peer Learning is
// school-wide) since the user last opened it. (Replies, approvals and other events about
// the user's own posts come as bell notifications; the page counts those.)
export const getPeerActivity = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const [[profile]] = await pool.query('SELECT peer_seen_at FROM user_profiles WHERE user_id = ?', [userId]);
    if (!profile?.peer_seen_at) {
      // First time: start counting from now rather than from every old post.
      await pool.query('UPDATE user_profiles SET peer_seen_at = NOW() WHERE user_id = ?', [userId]);
      return res.json({ success: true, data: { newPosts: 0 } });
    }
    const [[row]] = await pool.query(
      `SELECT COUNT(*) AS newPosts FROM discussions d
       WHERE d.status = 'active' AND d.created_by <> ? AND COALESCE(d.reviewed_at, d.created_at) > ?`,
      [userId, profile.peer_seen_at]
    );
    res.json({ success: true, data: { newPosts: Number(row.newPosts) } });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Peer activity error:', error);
    res.status(500).json({ success: false, message: 'Failed to load Peer Learning.' });
  }
};

// Opening Peer Learning: new posts are seen, and the user's Peer Learning
// notifications are read (the bell and the menu dot clear together).
export const markPeerSeen = async (req, res) => {
  try {
    await pool.query('UPDATE user_profiles SET peer_seen_at = NOW() WHERE user_id = ?', [req.user.user_id]);
    await pool.query(
      "UPDATE notifications SET is_read = 1 WHERE user_id = ? AND link_page = 'Peer Learning' AND is_read = 0",
      [req.user.user_id]
    );
    res.json({ success: true });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Mark Peer Learning seen error:', error);
    res.status(500).json({ success: false, message: 'Failed to update Peer Learning.' });
  }
};

export const getDiscussions = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const isTeacher = req.user.role === 'teacher';

    // Current subjects only: a student sees the subjects of their own active
    // classes; a teacher, every subject that has an active class.
    const isStudent = req.user.role === 'student';
    const [subjects] = await pool.query(
      `SELECT s.subject_id, s.subject_name, ${mySubject} AS mine
       FROM subjects s
       WHERE s.status = 'active'
         AND ${isStudent ? mySubject : "EXISTS (SELECT 1 FROM classes c WHERE c.subject_id = s.subject_id AND c.status = 'active')"}
       ORDER BY s.subject_name`,
      isStudent ? [userId, userId, userId, userId, userId, userId] : [userId, userId, userId]
    );
    const allowedSubjects = subjects.map((subject) => subject.subject_id);

    // A student only sees a post meant for them: one for everyone, one for
    // students, one addressed to a section they are in, or their own.
    const audienceFilter = isStudent
      ? `AND (d.created_by = ? OR d.audience IN ('all', 'students')
             OR (d.audience = 'section' AND EXISTS (
                   SELECT 1 FROM class_enrollments e
                   WHERE e.class_id = d.audience_class_id AND e.student_id = ?)))`
      : '';

    const [discussions] = await pool.query(
      `SELECT d.discussion_id, d.subject_id, s.subject_name, d.created_by, d.title, d.content, d.type, d.tags, d.created_at,
              d.status, d.review_note, d.audience, ac.name AS audience_section,
              CONCAT_WS(' ', u.first_name, u.middle_name, u.last_name, u.suffix) AS author_name, u.role AS author_role, ${authorSection} AS author_section,
              (SELECT COUNT(*) FROM discussion_likes l WHERE l.discussion_id = d.discussion_id) AS helpful_count,
              EXISTS (SELECT 1 FROM discussion_likes l WHERE l.discussion_id = d.discussion_id AND l.user_id = ?) AS liked,
              EXISTS (SELECT 1 FROM discussion_reports r WHERE r.discussion_id = d.discussion_id AND r.reply_id IS NULL AND r.reported_by = ?) AS reported,
              ${openReports('x.discussion_id = d.discussion_id AND x.reply_id IS NULL')} AS open_reports
       FROM discussions d
       JOIN subjects s ON s.subject_id = d.subject_id
       JOIN users u ON u.user_id = d.created_by
       LEFT JOIN classes ac ON ac.class_id = d.audience_class_id
       WHERE (d.status = 'active' OR (d.created_by = ? AND d.status IN ('pending', 'rejected')))
         AND d.subject_id IN (?)
         ${audienceFilter}
       ORDER BY d.created_at DESC
       LIMIT 200`,
      [userId, userId, userId, allowedSubjects.length ? allowedSubjects : [0], ...(isStudent ? [userId, userId] : [])]
    );

    const ids = discussions.map((item) => item.discussion_id);
    const [replies] = ids.length
      ? await pool.query(
          `SELECT r.reply_id, r.discussion_id, r.user_id, r.content, r.helpful, r.created_at, r.status,
                  r.removed_by, rb.role AS removed_by_role, r.approved_at,
                  CONCAT_WS(' ', ab.first_name, ab.middle_name, ab.last_name, ab.suffix) AS approved_by_name,
                  CONCAT_WS(' ', u.first_name, u.middle_name, u.last_name, u.suffix) AS author_name, u.role AS author_role,
                  EXISTS (SELECT 1 FROM discussion_reports x WHERE x.reply_id = r.reply_id AND x.reported_by = ?) AS reported,
                  ${openReports('x.reply_id = r.reply_id')} AS open_reports
           FROM discussion_replies r
           JOIN users u ON u.user_id = r.user_id
           LEFT JOIN users ab ON ab.user_id = r.approved_by
           LEFT JOIN users rb ON rb.user_id = r.removed_by
           WHERE r.discussion_id IN (?)
           ORDER BY r.created_at`,
          [userId, ids]
        )
      : [[]];

    // Words added to the list later are hidden in older posts too.
    await maskRows(discussions, ['title', 'content', 'tags']);
    await maskRows(replies, ['content']);
    // A removed comment keeps its place and author but not its words.
    for (const reply of replies) {
      reply.removed = removedLabel(reply);
      if (reply.removed) Object.assign(reply, { content: null, helpful: 0, approved_by_name: null, approved_at: null });
      delete reply.status;
      delete reply.removed_by;
      delete reply.removed_by_role;
    }

    // Only moderators see how many open reports something has.
    const reportCount = (row) => (isTeacher ? Number(row.open_reports) : 0);

    res.json({
      success: true,
      data: {
        subjects: subjects.map((subject) => ({ ...subject, mine: Boolean(subject.mine) })),
        types: discussionTypes,
        // Only a teacher picks an audience, so only a teacher is sent one.
        sections: isTeacher ? await teacherSections(userId) : [],
        reportReasons,
        discussions: discussions.map(({ status, review_note, ...discussion }) => ({
          ...discussion,
          // Only on the author's own post: 'pending' or 'rejected' (with the reason).
          approval: status === 'active' ? null : status,
          review_note: status === 'rejected' ? review_note : null,
          open_reports: reportCount(discussion),
          replies: replies
            .filter((reply) => reply.discussion_id === discussion.discussion_id)
            .map((reply) => ({ ...reply, open_reports: reportCount(reply) }))
        }))
      }
    });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Get discussions error:', error);
    res.status(500).json({ success: false, message: 'Failed to load discussions.' });
  }
};

export const createDiscussion = async (req, res) => {
  const type = discussionTypes.includes(req.body.type) ? req.body.type : 'Question';

  try {
    const title = { text: String(req.body.title ?? '').trim() };
    const content = { text: String(req.body.content ?? '').trim() };
    const tags = { text: String(req.body.tags ?? '').trim().slice(0, 255) };

    if (!title.text || !content.text) {
      return res.status(400).json({ success: false, message: 'Topic and details are required.' });
    }
    if (title.text.length > 200) {
      return res.status(400).json({ success: false, message: 'Topic: maximum 200 characters.' });
    }
    if (await rejectInappropriate(req, res, 'Peer Learning post', title.text, content.text, tags.text)) return;

    const [[subject]] = await pool.query(
      "SELECT subject_id, subject_name FROM subjects WHERE subject_id = ? AND status = 'active'",
      [req.body.subject_id]
    );
    if (!subject) return res.status(400).json({ success: false, message: 'Subject is required.' });

    // Who the post is for. A student's post is for everyone, as before; a
    // teacher may narrow it, and a section must be one of their own in this
    // subject, so nobody can address another teacher's class.
    const isTeacher = req.user.role === 'teacher';
    const wanted = String(req.body.audience ?? 'all');
    const audience = isTeacher && audiences.includes(wanted) ? wanted : 'all';
    let audienceClassId = null;
    if (audience === 'section') {
      const sections = await teacherSections(req.user.user_id);
      const section = sections.find(
        (row) => row.class_id === Number(req.body.audience_class_id) && row.subject_id === subject.subject_id
      );
      if (!section) {
        return res.status(400).json({ success: false, message: 'Choose one of your own sections in this subject.' });
      }
      audienceClassId = section.class_id;
    }

    // A student's post waits for an admin; teachers' posts go up at once.
    const needsApproval = !isTeacher;
    const [result] = await pool.query(
      'INSERT INTO discussions (subject_id, created_by, title, content, type, tags, status, audience, audience_class_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [subject.subject_id, req.user.user_id, title.text, content.text, type, tags.text || null, needsApproval ? 'pending' : 'active', audience, audienceClassId]
    );


    if (needsApproval) {
      await notifyUsers(await adminIds(), {
        title: 'Peer Learning post to approve',
        message: `${await fullName(req.user.user_id)} posted in ${subject.subject_name}: ${quoted(title.text)}`,
        category: 'Community',
        page: 'Peer Moderation'
      });
    }

    res.status(201).json({
      success: true,
      message: needsApproval ? 'Submitted for approval.' : 'Posted.',
      discussionId: result.insertId,
      pending: needsApproval
    });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Create discussion error:', error);
    res.status(500).json({ success: false, message: 'Failed to create discussion.' });
  }
};

export const createReply = async (req, res) => {
  try {
    const content = { text: String(req.body.content ?? '').trim() };
    if (!content.text) return res.status(400).json({ success: false, message: 'Response is required.' });
    if (await rejectInappropriate(req, res, 'Peer Learning comment', content.text)) return;

    const [[discussion]] = await pool.query(
      "SELECT discussion_id, created_by, title FROM discussions WHERE discussion_id = ? AND status = 'active'",
      [req.params.id]
    );
    if (!discussion) return res.status(404).json({ success: false, message: 'Discussion not found.' });

    const [result] = await pool.query(
      'INSERT INTO discussion_replies (discussion_id, user_id, content) VALUES (?, ?, ?)',
      [discussion.discussion_id, req.user.user_id, content.text]
    );

    if (discussion.created_by !== req.user.user_id) {
      const [title] = await maskRows([{ title: discussion.title }], ['title']);
      await notifyPeer(
        [discussion.created_by],
        'Peer Learning',
        `${await fullName(req.user.user_id)} replied to your discussion ${quoted(title.title)}`
      );
    }

    res.status(201).json({ success: true, message: 'Response posted.', replyId: result.insertId });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Create reply error:', error);
    res.status(500).json({ success: false, message: 'Failed to post response.' });
  }
};

// Who took a comment down, for its placeholder: null while it is visible.
function removedLabel(reply) {
  if (reply.status === 'active') return null;
  if (reply.removed_by_role === 'admin') return 'moderator';
  if (reply.removed_by_role === 'teacher' && reply.removed_by !== reply.user_id) return 'teacher';
  if (reply.status === 'archived' || reply.removed_by === reply.user_id) return 'author';
  return 'review';
}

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
    res.status(500).json({ success: false, message: 'Failed to update vote.' });
  }
};

// The student who asked marks a reply as helpful to them. This does not make
// the question solved: only a teacher's approval does (approveReply).
export const setReplyHelpful = async (req, res) => {
  try {
    const [[reply]] = await pool.query(
      `SELECT r.reply_id, r.user_id, r.helpful, d.created_by, d.title FROM discussion_replies r
       JOIN discussions d ON d.discussion_id = r.discussion_id
       WHERE r.reply_id = ? AND r.status = 'active'`,
      [req.params.id]
    );
    if (!reply) return res.status(404).json({ success: false, message: 'Response not found.' });
    if (req.user.role !== 'teacher' && reply.created_by !== req.user.user_id) {
      return res.status(403).json({ success: false, message: messages.accessDenied });
    }

    const helpful = req.body.helpful === false ? 0 : 1;
    await pool.query('UPDATE discussion_replies SET helpful = ? WHERE reply_id = ?', [helpful, reply.reply_id]);
    if (helpful && !reply.helpful && reply.user_id !== req.user.user_id) {
      const [title] = await maskRows([{ title: reply.title }], ['title']);
      await notifyPeer(
        [reply.user_id],
        'Peer Learning',
        `${await fullName(req.user.user_id)} marked your answer helpful in ${quoted(title.title)}`
      );
    }
    res.json({ success: true, message: 'Response updated.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Mark helpful error:', error);
    res.status(500).json({ success: false, message: 'Failed to update response.' });
  }
};

// Authors delete their own posts (archived); teachers remove any post (hidden),
// which admins can still review in Peer Moderation. A teacher's removal also
// closes the item's open reports and tells its author.
async function removeItem(req, res, { table, key, ownerColumn, label }) {
  try {
    // Authors can also delete their own post while it waits or after a decline.
    const [[item]] = await pool.query(
      `SELECT ${key} AS id, ${ownerColumn} AS owner_id, status FROM ${table} WHERE ${key} = ? AND status IN ('active', 'pending', 'rejected')`,
      [req.params.id]
    );
    if (item && item.status !== 'active' && item.owner_id !== req.user.user_id) {
      return res.status(404).json({ success: false, message: `${label} not found.` });
    }
    if (!item) return res.status(404).json({ success: false, message: `${label} not found.` });

    const isOwner = item.owner_id === req.user.user_id;
    if (!isOwner && req.user.role !== 'teacher') {
      return res.status(403).json({ success: false, message: messages.accessDenied });
    }

    await pool.query(
      table === 'discussion_replies'
        ? `UPDATE ${table} SET status = ?, removed_by = ?, removed_at = NOW() WHERE ${key} = ?`
        : `UPDATE ${table} SET status = ? WHERE ${key} = ?`,
      table === 'discussion_replies'
        ? [isOwner ? 'archived' : 'hidden', req.user.user_id, item.id]
        : [isOwner ? 'archived' : 'hidden', item.id]
    );
    if (!isOwner) {
      await pool.query(
        `UPDATE discussion_reports SET status = 'resolved'
         WHERE ${key === 'reply_id' ? 'reply_id = ?' : 'discussion_id = ? AND reply_id IS NULL'} AND status <> 'resolved'`,
        [item.id]
      );
      await logActivity(req, `Peer ${label.toLowerCase()} removed by teacher`, `#${item.id}`, 'Moderation');
      await notifyPeer(
        [item.owner_id],
        'Peer Learning',
        `A teacher removed your ${label.toLowerCase()} because it did not follow the community guidelines.`
      );
    }

    res.json({ success: true, message: `${label} removed` });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error(`Remove ${label} error:`, error);
    res.status(500).json({ success: false, message: `Failed to remove ${label.toLowerCase()}.` });
  }
}

// A teacher confirms an answer is correct (or takes that back). Only then does
// the question count as solved, so a wrong answer is never shown as one.
// body: { approved: true | false }
export const approveReply = async (req, res) => {
  try {
    const [[reply]] = await pool.query(
      `SELECT r.reply_id, r.user_id, r.approved_by, d.created_by, d.title FROM discussion_replies r
       JOIN discussions d ON d.discussion_id = r.discussion_id
       WHERE r.reply_id = ? AND r.status = 'active' AND d.status = 'active'`,
      [req.params.id]
    );
    if (!reply) return res.status(404).json({ success: false, message: 'Response not found.' });

    const approved = req.body.approved !== false;
    await pool.query(
      'UPDATE discussion_replies SET approved_by = ?, approved_at = ? WHERE reply_id = ?',
      approved ? [req.user.user_id, new Date(), reply.reply_id] : [null, null, reply.reply_id]
    );
    const [title] = await maskRows([{ title: reply.title }], ['title']);
    await logActivity(req, approved ? 'Peer answer approved by teacher' : 'Peer answer approval removed', title.title, 'Moderation');
    if (approved && !reply.approved_by) {
      const teacher = await fullName(req.user.user_id);
      if (reply.user_id !== req.user.user_id) {
        await notifyPeer([reply.user_id], 'Peer Learning', `${teacher} approved your answer in ${quoted(title.title)}`);
      }
      if (reply.created_by !== reply.user_id && reply.created_by !== req.user.user_id) {
        await notifyPeer([reply.created_by], 'Peer Learning', `${teacher} approved an answer to your question ${quoted(title.title)}`);
      }
    }
    res.json({ success: true, message: approved ? 'Answer approved.' : 'Approval removed.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Approve answer error:', error);
    res.status(500).json({ success: false, message: 'Failed to update answer.' });
  }
};

export const deleteDiscussion = (req, res) =>
  removeItem(req, res, { table: 'discussions', key: 'discussion_id', ownerColumn: 'created_by', label: 'Discussion' });

export const deleteReply = (req, res) =>
  removeItem(req, res, { table: 'discussion_replies', key: 'reply_id', ownerColumn: 'user_id', label: 'Comment' });

// body: { discussion_id, reply_id?, reason, details? }
export const reportContent = async (req, res) => {
  const reason = String(req.body.reason ?? '').trim();
  if (!reportReasons.includes(reason)) return res.status(400).json({ success: false, message: 'Reason is required.' });

  try {
    const replyId = req.body.reply_id ? Number(req.body.reply_id) : null;
    const [[target]] = replyId
      ? await pool.query(
          `SELECT r.discussion_id, d.subject_id, s.subject_name FROM discussion_replies r
           JOIN discussions d ON d.discussion_id = r.discussion_id JOIN subjects s ON s.subject_id = d.subject_id
           WHERE r.reply_id = ? AND r.status = 'active'`,
          [replyId]
        )
      : await pool.query(
          `SELECT d.discussion_id, d.subject_id, s.subject_name FROM discussions d
           JOIN subjects s ON s.subject_id = d.subject_id
           WHERE d.discussion_id = ? AND d.status = 'active'`,
          [req.body.discussion_id]
        );
    if (!target) return res.status(404).json({ success: false, message: 'Post not found.' });

    const [[already]] = await pool.query(
      `SELECT 1 AS found FROM discussion_reports
       WHERE discussion_id = ? AND reported_by = ? AND ${replyId ? 'reply_id = ?' : 'reply_id IS NULL'}`,
      replyId ? [target.discussion_id, req.user.user_id, replyId] : [target.discussion_id, req.user.user_id]
    );
    if (already) return res.json({ success: true, message: 'Already reported.' });

    await pool.query(
      'INSERT INTO discussion_reports (discussion_id, reply_id, reported_by, reason, details) VALUES (?, ?, ?, ?, ?)',
      [target.discussion_id, replyId, req.user.user_id, reason, String(req.body.details ?? '').trim() || null]
    );

    // Words the filter does not know yet (new slang, another language) are
    // caught by the community: once this many different students have open
    // reports on it, the post or comment is hidden until a reviewer decides.
    const [[open]] = await pool.query(
      `SELECT COUNT(DISTINCT reported_by) AS reporters FROM discussion_reports
       WHERE discussion_id = ? AND ${replyId ? 'reply_id = ?' : 'reply_id IS NULL'} AND status <> 'resolved'`,
      replyId ? [target.discussion_id, replyId] : [target.discussion_id]
    );
    let hidden = false;
    if (Number(open.reporters) >= autoHideReports) {
      const [result] = await pool.query(
        `UPDATE ${replyId ? 'discussion_replies' : 'discussions'} SET status = 'hidden' WHERE ${replyId ? 'reply_id' : 'discussion_id'} = ? AND status = 'active'`,
        [replyId ?? target.discussion_id]
      );
      hidden = result.affectedRows > 0;
      if (hidden) await logActivity(req, `Peer ${replyId ? 'comment' : 'post'} hidden after ${autoHideReports} reports`, `#${replyId ?? target.discussion_id}`, 'Moderation');
    }

    // The subject's teachers and the admins review reports.
    const reviewers = [...(await subjectTeacherIds(target.subject_id)), ...(await adminIds())]
      .filter((id) => id !== req.user.user_id);
    await notifyPeer(
      reviewers,
      `Peer Learning • ${target.subject_name}`,
      hidden
        ? `A ${replyId ? 'comment' : 'discussion'} was hidden after ${autoHideReports} students reported it. Review it in Peer Moderation.`
        : `A ${replyId ? 'comment' : 'discussion'} was reported for review: ${reason}.`
    );

    res.status(201).json({ success: true, message: 'Report submitted.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Report error:', error);
    res.status(500).json({ success: false, message: 'Failed to submit report.' });
  }
};

// A teacher keeps a reported discussion: its open reports, and those on its
// comments, are closed.
export const resolveReports = async (req, res) => {
  try {
    const [[discussion]] = await pool.query(
      "SELECT discussion_id, title FROM discussions WHERE discussion_id = ? AND status = 'active'",
      [req.params.id]
    );
    if (!discussion) return res.status(404).json({ success: false, message: 'Discussion not found.' });

    const [result] = await pool.query(
      "UPDATE discussion_reports SET status = 'resolved' WHERE discussion_id = ? AND status <> 'resolved'",
      [discussion.discussion_id]
    );
    if (result.affectedRows) await logActivity(req, 'Peer report resolved by teacher', discussion.title, 'Moderation');
    res.json({ success: true, message: 'Reports resolved.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Resolve reports error:', error);
    res.status(500).json({ success: false, message: 'Failed to resolve reports.' });
  }
};

// An admin approves a waiting student post (it goes up and the subject's
// teachers hear about it) or declines it with a reason for the student.
// body: { decision: "approve" | "decline", note? }
export const reviewDiscussion = async (req, res) => {
  const approve = req.body.decision === 'approve';
  if (!approve && req.body.decision !== 'decline') {
    return res.status(400).json({ success: false, message: 'Invalid decision.' });
  }
  const note = String(req.body.note ?? '').trim().slice(0, 255);
  if (!approve && !note) return res.status(400).json({ success: false, message: 'Reason is required.' });

  try {
    const [[post]] = await pool.query(
      `SELECT d.discussion_id, d.created_by, d.title, d.type, d.subject_id, s.subject_name FROM discussions d
       JOIN subjects s ON s.subject_id = d.subject_id
       WHERE d.discussion_id = ? AND d.status = 'pending'`,
      [req.params.id]
    );
    if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });

    await pool.query(
      'UPDATE discussions SET status = ?, reviewed_by = ?, reviewed_at = NOW(), review_note = ? WHERE discussion_id = ?',
      [approve ? 'active' : 'rejected', req.user.user_id, approve ? null : note, post.discussion_id]
    );
    const [title] = await maskRows([{ title: post.title }], ['title']);
    await logActivity(req, approve ? 'Peer post approved' : 'Peer post declined', title.title, 'Moderation');

    if (approve) {
      await notifyPeer([post.created_by], 'Peer Learning', `Your post ${quoted(title.title)} is approved and now visible.`);
      await notifyPeer(
        await subjectTeacherIds(post.subject_id),
        `Peer Learning • ${post.subject_name}`,
        `${await fullName(post.created_by)} posted a ${post.type.toLowerCase()}: ${quoted(title.title)}`
      );
    } else {
      await notifyPeer([post.created_by], 'Peer Learning', `Your post ${quoted(title.title)} was declined. Reason: ${note}`);
    }
    res.json({ success: true, message: approve ? 'Post approved.' : 'Post declined.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Review discussion error:', error);
    res.status(500).json({ success: false, message: 'Failed to review post.' });
  }
};
