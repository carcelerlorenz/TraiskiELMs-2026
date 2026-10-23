-- 030_system_owner.sql
-- The System Owner (super admin): one administrator account marked here.
-- Only the owner creates or changes administrator accounts; other admins
-- manage students and teachers. The owner signs in like everyone else.
ALTER TABLE user_profiles
  ADD COLUMN is_owner TINYINT(1) NOT NULL DEFAULT 0;
