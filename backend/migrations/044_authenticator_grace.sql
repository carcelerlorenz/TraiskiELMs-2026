-- 044_authenticator_grace.sql
-- "Set up later" for the authenticator app: an account may skip the setup
-- for a few days or logins (AUTH_SETUP_GRACE_DAYS, AUTH_SETUP_GRACE_LOGINS
-- in .env). Only new columns; existing data is not changed.
--   authenticator_skip_started_at  the first "Set up later" (NULL = never skipped)
--   authenticator_skips            how many logins were done with "Set up later"

ALTER TABLE user_profiles
  ADD COLUMN authenticator_skip_started_at DATETIME NULL AFTER totp_last_step,
  ADD COLUMN authenticator_skips TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER authenticator_skip_started_at;
