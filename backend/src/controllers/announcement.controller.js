import pool from '../config/database.js';
import { dbErrorResponse } from '../utils/dbErrors.js';
import { logActivity } from '../utils/activityLog.js';
import { getClassTeacherIds, notifyUsers } from '../utils/notify.js';
import { classesTaughtBy } from '../utils/classAccess.js';
import { messages } from '../utils/messages.js';
import { isOwner } from '../middleware/owner.middleware.js';
import { personName } from '../utils/ownerPrivacy.js';

// showOwner: the viewer is the Super Admin (others see "System" as its author).
const announcementSelect = (showOwner) => `
  SELECT
    a.announcement_id,
    a.title,
    a.content,
    a.audience,
    a.class_id,
    a.status,
    a.created_by,
    ${personName('u', showOwner)} AS author_name,
    u.role AS author_role,
    a.created_at,
    a.updated_at
  FROM announcements a
  LEFT JOIN users u ON u.user_id = a.created_by`;

// Get announcements. Admins see all; everyone else sees published ones meant for them.
export const getAnnouncements = async (req, res) => {
  try {
    const { role, user_id } = req.user;
    // Announcements of archived classes are archived with them (migration 055).
    let where = ' WHERE a.archived_at IS NULL';
    let params = [];

    if (role === 'teacher') {
      where = ` WHERE a.archived_at IS NULL AND a.status = 'published'
        AND (a.audience IN ('All users', 'Teachers')
          OR a.created_by = ?
          OR a.class_id IN (SELECT class_id FROM classes WHERE status = 'active' AND class_id IN ${classesTaughtBy}))`;
      params = [user_id, user_id, user_id];
    } else if (role === 'student') {
      where = ` WHERE a.archived_at IS NULL AND a.status = 'published'
        AND (a.audience IN ('All users', 'Students')
          OR a.class_id IN (SELECT e.class_id FROM class_enrollments e JOIN classes c ON c.class_id = e.class_id AND c.status = 'active' WHERE e.student_id = ?))`;
      params = [user_id];
    }

    const [rows] = await pool.query(`${announcementSelect(await isOwner(req.user.user_id))}${where} ORDER BY a.created_at DESC`, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Get announcements error:', error);
    res.status(500).json({ success: false, message: 'Failed to load announcements.' });
  }
};

// Create a new announcement for everyone, one role, or one class.
export const createAnnouncement = async (req, res) => {
  const { title, content } = req.body;
  const audience = req.body.audience || 'All users';
  const classId = req.body.class_id || null;

  if (!title || !content) {
    return res.status(400).json({ success: false, message: 'Title and message are required.' });
  }
  // Without a class, the audience must be one the portals show announcements to.
  if (!classId && !['All users', 'Students', 'Teachers'].includes(audience)) {
    return res.status(400).json({ success: false, message: 'Invalid audience.' });
  }

  try {
    if (classId) {
      const [classes] = await pool.query("SELECT class_id FROM classes WHERE class_id = ? AND status = 'active'", [classId]);
      if (classes.length === 0) {
        return res.status(400).json({ success: false, message: 'Class not found.' });
      }
      if (req.user.role === 'teacher' && !(await getClassTeacherIds(classId)).includes(req.user.user_id)) {
        return res.status(403).json({ success: false, message: messages.accessDenied });
      }
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: messages.accessDenied });
    }

    const [result] = await pool.query(
      'INSERT INTO announcements (created_by, title, content, audience, class_id) VALUES (?, ?, ?, ?, ?)',
      [req.user.user_id, title, content, audience, classId]
    );

    await logActivity(req, 'Announcement posted', title, 'Announcement');

    const roles = { 'All users': ['student', 'teacher'], Students: ['student'], Teachers: ['teacher'] }[audience];
    const [recipients] = classId
      ? await pool.query(
          `SELECT e.student_id AS user_id FROM class_enrollments e
           JOIN users u ON u.user_id = e.student_id
           WHERE e.class_id = ? AND u.status = 'active'`,
          [classId]
        )
      : await pool.query(
          "SELECT user_id FROM users WHERE status = 'active' AND role IN (?) AND user_id <> ?",
          [roles ?? ['student', 'teacher'], req.user.user_id]
        );
    await notifyUsers(recipients.map((row) => row.user_id), {
      title: classId ? `${audience} announcement` : 'School announcement',
      message: title,
      category: 'Announcement'
    });

    const [rows] = await pool.query(`${announcementSelect(await isOwner(req.user.user_id))} WHERE a.announcement_id = ?`, [result.insertId]);
    res.status(201).json({ success: true, message: 'Announcement posted.', data: rows[0] });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Create announcement error:', error);
    res.status(500).json({ success: false, message: 'Failed to post announcement.' });
  }
};

// Hide or republish an announcement (announcements are never hard-deleted).
export const updateAnnouncementStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!['published', 'hidden'].includes(status)) {
    return res.status(400).json({ success: false, message: messages.invalidStatus });
  }

  try {
    const [rows] = await pool.query(
      'SELECT title, created_by, class_id FROM announcements WHERE announcement_id = ?',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }
    // Teachers may only remove announcements in their own classes.
    const classTeachers = rows[0].class_id ? await getClassTeacherIds(rows[0].class_id) : [];
    if (req.user.role === 'teacher' && rows[0].created_by !== req.user.user_id && !classTeachers.includes(req.user.user_id)) {
      return res.status(403).json({ success: false, message: messages.accessDenied });
    }

    await pool.query('UPDATE announcements SET status = ? WHERE announcement_id = ?', [status, id]);
    await logActivity(req, status === 'hidden' ? 'Announcement hidden' : 'Announcement republished', rows[0].title, 'Announcement');

    res.json({ success: true, message: 'Announcement updated.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Update announcement error:', error);
    res.status(500).json({ success: false, message: 'Failed to update announcement.' });
  }
};
