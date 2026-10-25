-- 023_learner_reference_number.sql
-- A student's LRN (DepEd Learner Reference Number, 12 digits), shown as
-- their student ID instead of the database number. Unique when set.
ALTER TABLE user_profiles
  ADD COLUMN lrn CHAR(12) NULL AFTER class_name,
  ADD UNIQUE KEY uq_user_profiles_lrn (lrn);
