-- 057_name_middle_suffix_gmail.sql
-- A person's full name as school records write it: "Juan Santos Dela Cruz Jr."
-- Both parts are optional and are kept NULL when blank, never "", so
-- CONCAT_WS(' ', first_name, middle_name, last_name, suffix) skips them and
-- an account without either reads exactly as it did before.
--
-- Also the personal Gmail used to get back into an account when the school
-- email cannot be reached (the school's domain receives no mail). One account
-- per Gmail: the unique index allows any number of NULLs, so accounts that
-- have none yet are untouched and the admin fills them in over time.

ALTER TABLE users
  ADD COLUMN middle_name VARCHAR(50) NULL AFTER first_name,
  ADD COLUMN suffix VARCHAR(10) NULL AFTER last_name,
  ADD COLUMN recovery_email VARCHAR(150) NULL AFTER email;

CREATE UNIQUE INDEX idx_users_recovery_email ON users (recovery_email);
