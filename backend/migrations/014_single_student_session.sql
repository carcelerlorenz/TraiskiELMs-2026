-- 014_single_student_session.sql
-- current_session_jti  the sign-in (token id) a student is allowed to use;
--                      signing in on another device replaces it, which
--                      signs out the older device. NULL for teachers and
--                      admins, who may stay signed in on several devices.
ALTER TABLE user_profiles
  ADD COLUMN current_session_jti CHAR(36) NULL AFTER tokens_valid_after;
