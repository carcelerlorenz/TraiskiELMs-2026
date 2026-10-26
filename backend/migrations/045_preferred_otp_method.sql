-- 045_preferred_otp_method.sql
-- The login code method a person picks in My Profile ("Use another method"
-- still lists the others). Only a new column; existing data is not changed.
--   preferred_otp_method  app, sms or email; NULL = the default (follows
--                         OTP_CHANNEL)

ALTER TABLE user_profiles
  ADD COLUMN preferred_otp_method ENUM('app', 'sms', 'email') NULL DEFAULT NULL AFTER authenticator_skips;
