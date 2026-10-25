-- 037_code_email.sql
-- A real inbox for login codes (accounts log in with the school email,
-- which may not receive mail).

ALTER TABLE user_profiles
  ADD COLUMN code_email VARCHAR(100) NULL AFTER contact_number;
