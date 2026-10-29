import pool from '../config/database.js';
import { dbErrorResponse } from '../utils/dbErrors.js';
import { maskRows } from '../utils/profanity.js';

// Notifications are created by the server when something happens (see
// utils/notify.js); users can only read and manage their own.
//
// Removing one moves it to the Archive (archived_at) rather than deleting it:
// archived notifications are left out of the lists and the bell count but can
// be restored. Only "Delete permanently", offered inside the Archive, sets
// deleted_at, after which the row is never sent again.

export const getNotifications = async (req, res) => {
  try {
    // Archived rows come too, so the Archive tab and every count are ready
    // without a second request; the page keeps them out of the other tabs.
    const [rows] = await pool.query(
      `SELECT notification_id, title, message, category, link_page, course_code, course_tab, class_id, assignment_id, is_read, archived_at, created_at
       FROM notifications
       WHERE user_id = ? AND deleted_at IS NULL
       ORDER BY created_at DESC, notification_id DESC
       LIMIT 200`,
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
      'UPDATE notifications SET is_read = ? WHERE notification_id = ? AND user_id = ? AND deleted_at IS NULL',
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
    // Only what the page is showing: an archived notification keeps its
    // unread mark, so restoring one brings it back as it was.
    await pool.query(
      'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND deleted_at IS NULL AND archived_at IS NULL',
      [req.user.user_id]
    );
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Mark all read error:', error);
    res.status(500).json({ success: false, message: 'Failed to update notifications.' });
  }
};

// PATCH /notifications/:id/archive  body: { archived: true | false }
// true moves it to the Archive, false restores it to the normal list.
export const setArchived = async (req, res) => {
  try {
    const archiving = req.body.archived !== false;
    const [result] = await pool.query(
      `UPDATE notifications SET archived_at = ${archiving ? 'NOW()' : 'NULL'}
       WHERE notification_id = ? AND user_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.user.user_id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    res.json({ success: true, message: archiving ? 'Notification moved to Archive.' : 'Notification restored.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Archive notification error:', error);
    res.status(500).json({ success: false, message: 'Failed to update notification.' });
  }
};

// DELETE /notifications/:id: "Delete permanently", from the Archive only.
// The row stays in the table but is never sent to anyone again.
export const deleteNotification = async (req, res) => {
  try {
    const [result] = await pool.query(
      'UPDATE notifications SET deleted_at = NOW() WHERE notification_id = ? AND user_id = ? AND deleted_at IS NULL',
      [req.params.id, req.user.user_id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    res.json({ success: true, message: 'Notification deleted.' });
  } catch (error) {
    if (dbErrorResponse(res, error)) return;
    console.error('Delete notification error:', error);
    res.status(500).json({ success: false, message: 'Failed to remove notification.' });
  }
};
