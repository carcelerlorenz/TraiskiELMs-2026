-- 067_batch_close_and_advisory.sql
-- 1. Batch registration: a decided batch (approved or rejected) can be closed,
--    which takes it off User Management. The record itself is kept.
-- 2. A teacher's advisory is now chosen from the sections (the account form's
--    list), so it reads like the section's name. Advisories typed before as
--    "<SECTION> Adviser" for the section the teacher already advises
--    (sections.adviser_id) become just "<SECTION>". Anything else is left as
--    it was.

ALTER TABLE batch_registrations
  ADD COLUMN closed_at DATETIME NULL AFTER created_count;

UPDATE user_profiles p
JOIN sections s ON s.adviser_id = p.user_id
SET p.class_name = s.name
WHERE p.class_name = CONCAT(s.name, ' Adviser');
