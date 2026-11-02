-- 075_module_references.sql
-- References for a module's learning materials (the panel's revision): the
-- sources the teacher used, one per line, shown to students at the end of
-- the module's last page and its lesson list. ("references" is a reserved
-- word in MySQL, hence reference_list.)

ALTER TABLE modules
  ADD COLUMN reference_list TEXT NULL AFTER description;
