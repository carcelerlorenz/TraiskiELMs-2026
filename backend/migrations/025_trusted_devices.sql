-- 025_trusted_devices.sql
-- "Trust this device": after a correct sign-in code, a device can skip the
-- code for SIGN_IN_TRUST_DAYS days (off when 0). Only a hash of the device's
-- secret is stored. Changing or resetting a password forgets every device.
CREATE TABLE trusted_devices (
  token_hash CHAR(64) NOT NULL,
  user_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  PRIMARY KEY (token_hash),
  KEY idx_trusted_devices_user (user_id),
  CONSTRAINT fk_trusted_devices_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
