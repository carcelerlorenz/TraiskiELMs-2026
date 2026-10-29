-- 052_class_archives.sql
-- Classes can be archived from Classes & Subjects (one class, a whole
-- section, or with their subject). Like subjects (049), an archived class is
-- made inactive, never deleted, and records who archived it and when.
-- archived_via says how, so a restore brings back exactly what was archived:
--   'class'   archived by itself
--   'section' archived with its section (every class with that name)
--   'subject' archived with its subject
-- The 5 classes already inactive count as archived by themselves.

ALTER TABLE classes
  ADD COLUMN archived_at DATETIME NULL AFTER status,
  ADD COLUMN archived_by INT NULL AFTER archived_at,
  ADD COLUMN archived_via ENUM('class', 'section', 'subject') NULL AFTER archived_by;

UPDATE classes SET archived_at = updated_at, archived_via = 'class'
WHERE status = 'inactive' AND archived_via IS NULL;

-- A class of an archived subject is archived with it (none today).
UPDATE classes c JOIN subjects s ON s.subject_id = c.subject_id
SET c.status = 'inactive', c.archived_at = COALESCE(s.archived_at, NOW()), c.archived_by = s.archived_by, c.archived_via = 'subject'
WHERE s.status = 'inactive' AND c.status = 'active';
