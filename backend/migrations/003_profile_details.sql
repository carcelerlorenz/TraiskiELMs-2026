-- 003_profile_details.sql
-- Contact details users edit on their own profile page.
ALTER TABLE user_profiles
  ADD COLUMN office_hours VARCHAR(150) NULL,
  ADD COLUMN bio TEXT NULL;
