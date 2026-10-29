-- 059_personal_details.sql
-- Birthdate and sex, asked for when an account is made. The age is never
-- stored: it is worked out from the birthdate wherever it is shown, so it
-- cannot go stale. Both are NULL on accounts made before this.
--
-- Middle name, suffix and the personal Gmail came in migration 057; nothing
-- here repeats them.

ALTER TABLE users
  ADD COLUMN birthdate DATE NULL AFTER suffix,
  ADD COLUMN sex ENUM('male','female') NULL AFTER birthdate;
