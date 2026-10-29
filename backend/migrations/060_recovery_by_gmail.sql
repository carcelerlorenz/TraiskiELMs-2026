-- 060_recovery_by_gmail.sql
-- "Can't access your account?" can now send its code to the personal Gmail
-- kept on the account (users.recovery_email, migration 057), not only by
-- text or from the authenticator app. sent_via records which way the last
-- code went, so codes to a Gmail can be limited on their own.
-- The code itself is still kept hashed in code_hash, as before.

ALTER TABLE password_reset_challenges
  ADD COLUMN sent_via VARCHAR(10) NULL AFTER phone;
