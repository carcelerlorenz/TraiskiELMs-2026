-- 056_notification_archive.sql
-- The trash icon on a notification now moves it to an Archive instead of
-- removing it: archived_at marks it. Archived notifications are left out of
-- All, Unread, the category tabs and the bell count, and "Restore" clears
-- archived_at to put one back. deleted_at keeps its old meaning: gone for
-- good ("Delete permanently", only offered inside the Archive). No rows
-- change here, so nothing anyone has now is archived.

ALTER TABLE notifications
  ADD COLUMN archived_at DATETIME NULL AFTER is_read;

-- The notification list reads one user's rows by this, newest first.
CREATE INDEX idx_notifications_user_archived ON notifications (user_id, archived_at);
