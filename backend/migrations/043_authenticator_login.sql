-- 043_authenticator_login.sql
-- Codes from the authenticator app at login (OTP_CHANNEL). Only new tables;
-- nothing existing is changed.

-- OTP_CHANNEL chosen by the Super Admin in System Settings (overrides .env when set).
CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(50) PRIMARY KEY,
  setting_value VARCHAR(255) NOT NULL,
  updated_by INT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 8 one-time backup codes per linked authenticator app (hashed).
CREATE TABLE IF NOT EXISTS authenticator_backup_codes (
  code_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  code_hash CHAR(64) NOT NULL,
  used_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_backup_codes_user (user_id),
  CONSTRAINT fk_backup_codes_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
);
