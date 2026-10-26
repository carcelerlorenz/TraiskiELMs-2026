import pool from '../config/database.js';
import { dbErrorResponse } from '../utils/dbErrors.js';
import { maskRows } from '../utils/profanity.js';

// Notifications are created by the server when something happens (see
// utils/notify.js); users can only read and manage their own.

export const getNotifications = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT notification_id, title, message, category, link_page, course_code, course_tab, class_id, assignment_id, is_read, created_at
       FROM notifications
       WHERE user_id = ? AND deleted_at IS NULL
       ORDER BY created_at DESC, notification_id DESC
       LIMIT 100`,
      [req.user.user_id]
    );
    // Message previews in notifications follow the blocked-word list too.
    await maskRows(rows, ['title', 'message']);
    res.json({ success: true, data: rows });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Get notifications error:', error);
    res.status(500).json({ success: false, message: 'Failed to load notifications.' });
  }
};

// body: { is_read: true | false }
export const setRead = async (req, res) => {
  try {
    const [result] = await pool.query(
      'UPDATE notifications SET is_read = ? WHERE notification_id = ? AND user_id = ?',
      [req.body.is_read === false ? 0 : 1, req.params.id, req.user.user_id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    res.json({ success: true, message: 'Notification updated.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Update notification error:', error);
    res.status(500).json({ success: false, message: 'Failed to update notification.' });
  }
};

export const markAllRead = async (req, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND deleted_at IS NULL', [req.user.user_id]);
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Mark all read error:', error);
    res.status(500).json({ success: false, message: 'Failed to update notifications.' });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const [result] = await pool.query(
      'UPDATE notifications SET deleted_at = NOW() WHERE notification_id = ? AND user_id = ?',
      [req.params.id, req.user.user_id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    res.json({ success: true, message: 'Notification removed.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Delete notification error:', error);
    res.status(500).json({ success: false, message: 'Failed to remove notification.' });
  }
};
