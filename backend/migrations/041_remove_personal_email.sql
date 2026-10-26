-- 041_remove_personal_email.sql
-- Codes and system emails now go to the account's school email
-- (users.email, username@srtvhs.edu.ph). The personal email (Gmail) and its
-- first-login pop-up are removed. Accounts keep everything else; only the
-- 3 saved Gmail addresses are dropped.

ALTER TABLE user_profiles
  DROP COLUMN code_email_attempts,
  DROP COLUMN code_email_code_expires_at,
  DROP COLUMN code_email_code_hash,
  DROP COLUMN code_email_pending,
  DROP COLUMN code_email_prompted,
  DROP COLUMN code_email;
