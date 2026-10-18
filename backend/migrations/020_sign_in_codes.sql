-- 020_sign_in_codes.sql
-- Two-step sign-in: after the password, a 6-digit code is texted to the
-- user's mobile number (user_profiles.contact_number). One row per sign-in
-- attempt that is waiting for its code; removed once used.
--   phone         where the code went; NULL until a user without a number
--                 enters one
--   new_phone     the number was entered during this sign-in; it is saved to
--                 the profile once the code proves it is the user's
--   code_hash     SHA-256 of the challenge id and the code (never the code)
--   attempts      wrong codes so far (5 allowed)
--   sends         codes sent for this sign-in (resending is limited)
CREATE TABLE sign_in_challenges (
  challenge_id CHAR(36) NOT NULL,
  user_id INT NOT NULL,
  phone VARCHAR(20) NULL,
  new_phone TINYINT(1) NOT NULL DEFAULT 0,
  code_hash CHAR(64) NULL,
  code_expires_at DATETIME NULL,
  attempts INT NOT NULL DEFAULT 0,
  sends INT NOT NULL DEFAULT 0,
  last_sent_at DATETIME NULL,
  remember TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (challenge_id),
  KEY idx_sign_in_challenges_user (user_id, created_at),
  CONSTRAINT fk_sign_in_challenges_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
