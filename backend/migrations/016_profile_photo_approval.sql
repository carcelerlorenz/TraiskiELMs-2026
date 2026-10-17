-- 016_profile_photo_approval.sql
-- A new profile photo waits for an administrator before anyone else sees it.
-- pending_avatar       the photo waiting for approval (data URL)
-- pending_avatar_at    when it was sent
-- avatar_review_note   why the last photo was not approved; cleared when a
--                      new photo is sent or one is approved
ALTER TABLE user_profiles
  ADD COLUMN pending_avatar MEDIUMTEXT NULL AFTER avatar,
  ADD COLUMN pending_avatar_at DATETIME NULL AFTER pending_avatar,
  ADD COLUMN avatar_review_note VARCHAR(255) NULL AFTER pending_avatar_at;
