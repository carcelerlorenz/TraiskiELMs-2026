-- 036_module_covers.sql
-- Optional cover picture for a module (file in uploads/module-covers).

ALTER TABLE modules
  ADD COLUMN cover_path VARCHAR(500) NULL AFTER handout_size;
