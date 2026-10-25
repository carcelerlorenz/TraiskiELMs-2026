-- 038_login_device.sql
-- Where an action came from: the IP address and the kind of device
-- (e.g. "Phone · Chrome on Android"), for the admin's activity log and the
-- account's last login.

ALTER TABLE activity_logs
  ADD COLUMN ip_address VARCHAR(45) NULL AFTER category,
  ADD COLUMN device VARCHAR(120) NULL AFTER ip_address;

ALTER TABLE user_profiles
  ADD COLUMN last_login_ip VARCHAR(45) NULL AFTER last_login_at,
  ADD COLUMN last_login_device VARCHAR(120) NULL AFTER last_login_ip;
