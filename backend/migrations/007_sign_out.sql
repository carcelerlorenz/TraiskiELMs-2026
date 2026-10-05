-- 007_sign_out.sql
-- Signing out cancels that sign-in token on the server (not just in the
-- browser), and changing or resetting a password cancels all older sign-ins.
CREATE TABLE revoked_tokens (
  jti CHAR(36) NOT NULL,
  expires_at DATETIME NOT NULL,
  PRIMARY KEY (jti),
  KEY idx_revoked_tokens_expires (expires_at)
);

ALTER TABLE user_profiles
  ADD COLUMN tokens_valid_after DATETIME NULL;
