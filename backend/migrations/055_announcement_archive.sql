-- 055_announcement_archive.sql
-- An announcement of an archived class is archived with it (hidden from the
-- announcement history, never deleted) and comes back when the class is
-- restored. archived_at marks it. No rows change here.

ALTER TABLE announcements
  ADD COLUMN archived_at DATETIME NULL AFTER status;
