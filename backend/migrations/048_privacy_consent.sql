-- 048_privacy_consent.sql
-- First-login consent: when a person agreed to the Privacy Notice and Terms
-- of Use, and which version. Only new columns; existing data is not changed
-- (everyone is asked once at their next login).
--   privacy_accepted_at  when they ticked "I have read and agree ..."
--   privacy_version      the notice version they agreed to (utils/privacy.js)

ALTER TABLE user_profiles
  ADD COLUMN privacy_accepted_at DATETIME NULL AFTER preferred_otp_method,
  ADD COLUMN privacy_version VARCHAR(20) NULL AFTER privacy_accepted_at;
