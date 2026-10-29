-- 062_gmail_step.sql
-- "Add your Gmail" after the authenticator app is linked: the person types
-- their own Gmail and confirms it with a code sent to it, and only then is it
-- saved as users.recovery_email (migration 057), where "Use another method"
-- sends login codes ("Send to your registered email").
-- gmail is the address the code in code_hash went to, so the code confirms
-- that address and no other. Only a new column; existing data is not changed.

ALTER TABLE sign_in_challenges
  ADD COLUMN gmail VARCHAR(150) NULL AFTER phone;
