-- 028_authenticator_app.sql
-- "Enter a code from my authenticator app" for "Can't access your account?":
-- a person links Google or Microsoft Authenticator once from their profile.
-- totp_secret is the shared key (base32); totp_pending_secret waits for the
-- first code during setup; totp_last_step stops one code being used twice.
ALTER TABLE user_profiles
  ADD COLUMN totp_secret VARCHAR(64) NULL,
  ADD COLUMN totp_pending_secret VARCHAR(64) NULL,
  ADD COLUMN totp_enabled_at DATETIME NULL,
  ADD COLUMN totp_last_step BIGINT NULL;

-- A reset can now be verified with the app alone, so the phone is optional.
ALTER TABLE password_reset_challenges
  MODIFY phone VARCHAR(20) NULL;
