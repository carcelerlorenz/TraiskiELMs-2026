-- 069_completed_classes.sql
-- A class a student finished in an earlier school year (a Grade 12's Grade 11
-- subjects): status completed. It shows only under the student's "Completed"
-- subjects. It is not an archived class (inactive): Records does not list it
-- and it cannot be restored. Only the column's allowed values change.

ALTER TABLE classes
  MODIFY COLUMN status ENUM('active', 'inactive', 'completed') NOT NULL DEFAULT 'active';
