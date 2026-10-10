-- 008_module_handouts.sql
-- A module can carry one handout file (e.g. a lesson PDF) that its students
-- open from the Modules tab. The file lives in uploads/modules/.
ALTER TABLE modules
  ADD COLUMN handout_name VARCHAR(255) NULL AFTER lessons,
  ADD COLUMN handout_path VARCHAR(500) NULL AFTER handout_name,
  ADD COLUMN handout_type VARCHAR(100) NULL AFTER handout_path,
  ADD COLUMN handout_size INT NULL AFTER handout_type;
