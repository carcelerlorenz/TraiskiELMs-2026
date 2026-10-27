-- 049_employee_id_archives.sql
-- Employee ID for teachers (their temporary password is last name + Employee
-- ID), and who archived an account or subject, and when. Archiving replaces
-- deleting: nothing is removed. Only new columns; the UPDATEs fill the new
-- archive dates for accounts and subjects that were already deactivated.

ALTER TABLE user_profiles
  ADD COLUMN employee_id VARCHAR(20) NULL AFTER lrn,
  ADD UNIQUE KEY uq_user_profiles_employee_id (employee_id),
  ADD COLUMN archived_at DATETIME NULL,
  ADD COLUMN archived_by INT NULL;

ALTER TABLE subjects
  ADD COLUMN archived_at DATETIME NULL,
  ADD COLUMN archived_by INT NULL;

UPDATE user_profiles p JOIN users u ON u.user_id = p.user_id
SET p.archived_at = u.updated_at
WHERE u.status = 'inactive' AND p.archived_at IS NULL;

UPDATE subjects SET archived_at = updated_at WHERE status = 'inactive' AND archived_at IS NULL;
