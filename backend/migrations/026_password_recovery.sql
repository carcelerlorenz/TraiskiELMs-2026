-- 026_password_recovery.sql
-- "Can't access your account?": a code texted to the account's mobile
-- number lets the person choose a new password. Kept apart from
-- sign_in_challenges so a reset code can never be used to sign in.
CREATE TABLE password_reset_challenges (
  challenge_id CHAR(36) NOT NULL,
  user_id INT NOT NULL,
  phone VARCHAR(20) NOT NULL,
  code_hash CHAR(64) NULL,
  code_expires_at DATETIME NULL,
  attempts INT NOT NULL DEFAULT 0,
  sends INT NOT NULL DEFAULT 0,
  last_sent_at DATETIME NULL,
  verified_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (challenge_id),
  KEY idx_password_reset_user (user_id, created_at),
  CONSTRAINT fk_password_reset_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
