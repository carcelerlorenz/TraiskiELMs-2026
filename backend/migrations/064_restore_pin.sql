-- 064_restore_pin.sql
-- Restoring something archived (an account, a section, a class, a subject)
-- asks for the admin's own 6-digit restore PIN, like the PIN that unlocks
-- Messenger's encrypted chats: an archive is usually on purpose (a student
-- who left), so bringing it back takes more than one click. Each admin sets
-- their PIN once, confirmed with their password; it is kept only as a bcrypt
-- hash. 5 wrong PINs lock restoring for 15 minutes.
-- Only new columns; existing data is not changed.

ALTER TABLE user_profiles
  ADD COLUMN restore_pin_hash VARCHAR(100) NULL,
  ADD COLUMN restore_pin_set_at DATETIME NULL,
  ADD COLUMN restore_pin_failures TINYINT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN restore_pin_locked_until DATETIME NULL;
