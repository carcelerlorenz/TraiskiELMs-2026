-- 040_personal_email_prompt.sql
-- "Add personal email" after the first login: the person's own inbox for
-- login codes (user_profiles.code_email), saved only after a code sent to
-- it is entered.
--   code_email_prompted   1 once the pop-up was shown (Save or Skip); it is
--                         not shown again
--   code_email_pending    the address waiting for its code
--   code_email_code_hash  the code sent to it (hashed), and when it expires
--   code_email_attempts   wrong codes entered for it

ALTER TABLE user_profiles
  ADD COLUMN code_email_prompted TINYINT(1) NOT NULL DEFAULT 0 AFTER code_email,
  ADD COLUMN code_email_pending VARCHAR(100) NULL AFTER code_email_prompted,
  ADD COLUMN code_email_code_hash VARCHAR(64) NULL AFTER code_email_pending,
  ADD COLUMN code_email_code_expires_at DATETIME NULL AFTER code_email_code_hash,
  ADD COLUMN code_email_attempts TINYINT NOT NULL DEFAULT 0 AFTER code_email_code_expires_at;

-- Accounts that already exist are not interrupted: the pop-up is for new
-- accounts. They can still add one in My Profile.
UPDATE user_profiles SET code_email_prompted = 1;
