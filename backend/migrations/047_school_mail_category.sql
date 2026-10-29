-- 047_school_mail_category.sql
-- School Mail filters: each message gets a category. Adds one column; the
-- UPDATE fills only that new column for existing messages (from the
-- subject). Subjects, bodies and read/unread are not changed.
--   login          New login, Account locked
--   password       Your password was changed, Password reset by administrator
--   authenticator  Authenticator ..., Backup code used, Verification method changed
--   welcome        Welcome to TraiSki
--   account        everything else (Account unlocked, Mobile number changed, ...)

ALTER TABLE school_mail
  ADD COLUMN category ENUM('login', 'password', 'authenticator', 'account', 'welcome') NOT NULL DEFAULT 'account' AFTER to_address,
  ADD INDEX idx_school_mail_category (user_id, category);

UPDATE school_mail SET category = CASE
  WHEN subject LIKE 'New login:%' OR subject LIKE 'Account locked%' THEN 'login'
  WHEN subject IN ('Your password was changed.', 'Password reset by administrator.') THEN 'password'
  WHEN subject LIKE 'Authenticator%' OR subject LIKE 'Backup code used%' OR subject = 'Verification method changed.' THEN 'authenticator'
  WHEN subject = 'Welcome to TraiSki' THEN 'welcome'
  ELSE 'account'
END;
