-- 046_login_activity.sql
-- Login Activity (Reports & Logs, Super Admin only). New tables only;
-- existing tables and rows are not changed.
--
-- login_events: one row per login try, success or failure.
--   user_id         NULL when the typed name matches no account
--   typed_username  only for unknown accounts (shown only in Login Activity)
--   role            student, teacher, admin or superadmin at that moment
--   result          success / failed
--   reason          why it failed: wrong_password, wrong_code, locked, inactive
--   method          password, authenticator, sms, email, backup (NULL = not recorded)
-- Kept for LOGIN_ACTIVITY_DAYS (at least 90) days.
--
-- user_sessions: one row per login session, for "Active sessions" and
-- "Log out" (ended_reason administrator: "Session ended by administrator.").

CREATE TABLE IF NOT EXISTS login_events (
  event_id BIGINT NOT NULL AUTO_INCREMENT,
  user_id INT NULL,
  typed_username VARCHAR(100) NULL,
  role ENUM('student', 'teacher', 'admin', 'superadmin') NULL,
  result ENUM('success', 'failed') NOT NULL,
  reason ENUM('wrong_password', 'wrong_code', 'locked', 'inactive') NULL,
  method ENUM('password', 'authenticator', 'sms', 'email', 'backup') NULL,
  ip_address VARCHAR(45) NULL,
  device VARCHAR(120) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (event_id),
  KEY idx_login_events_time (created_at),
  KEY idx_login_events_user (user_id, created_at),
  CONSTRAINT fk_login_events_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS user_sessions (
  jti CHAR(36) NOT NULL,
  user_id INT NOT NULL,
  ip_address VARCHAR(45) NULL,
  device VARCHAR(120) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  ended_at TIMESTAMP NULL,
  ended_reason ENUM('logout', 'other_device', 'administrator', 'password') NULL,
  PRIMARY KEY (jti),
  KEY idx_user_sessions_open (ended_at, expires_at),
  KEY idx_user_sessions_user (user_id),
  CONSTRAINT fk_user_sessions_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Earlier successful logins already in the audit log (copied, not moved; the
-- method was not recorded then).
INSERT INTO login_events (user_id, role, result, ip_address, device, created_at)
SELECT l.actor_id,
       CASE WHEN COALESCE(p.is_owner, 0) = 1 THEN 'superadmin' ELSE u.role END,
       'success', l.ip_address, l.device, l.created_at
FROM activity_logs l
JOIN users u ON u.user_id = l.actor_id
LEFT JOIN user_profiles p ON p.user_id = u.user_id
WHERE l.action IN ('Logged in', 'Admin logged in', 'Super Admin logged in')
  AND l.created_at > NOW() - INTERVAL 90 DAY
  AND NOT EXISTS (SELECT 1 FROM login_events);
