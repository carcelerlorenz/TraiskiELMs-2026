-- 053_deleted_accounts.sql
-- The Super Admin can permanently delete an archived account. An account with
-- school records (grades, submissions, posts, messages, classes it taught) is
-- anonymized instead of removed, so class records and averages stay correct:
-- its name becomes "Deleted user" and its personal data is cleared. deleted_at
-- marks such an account, so it is left out of every list (User Management,
-- Archived Accounts) and can never log in. No rows change here.

ALTER TABLE user_profiles
  ADD COLUMN deleted_at DATETIME NULL AFTER archived_by;
