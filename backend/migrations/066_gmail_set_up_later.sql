-- 066_gmail_set_up_later.sql
-- "Set up later" on the "Add your Gmail" login step: the login goes on
-- without it and later logins do not ask again. The person adds it in My
-- Profile instead. Only a new column; existing data is not changed.

ALTER TABLE user_profiles
  ADD COLUMN gmail_skipped_at DATETIME NULL AFTER preferred_otp_method;
