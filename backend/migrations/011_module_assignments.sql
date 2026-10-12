-- 011_module_assignments.sql
-- Assignments belong to a module (its handout and lessons), and a pre-made
-- assignment waits until the teacher gives it:
--   module_id     the module whose Learning Activity (or added assignment
--                 page) it is; NULL for assignments outside the modules
--   assigned_at   when the teacher gave it to the class; NULL means pre-made
--                 and not given yet (no deadline, hidden from students)
-- Lesson pages can carry an answer key that only the teacher sees.
ALTER TABLE assignments
  ADD COLUMN module_id INT NULL AFTER class_id,
  ADD COLUMN assigned_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP AFTER status,
  ADD CONSTRAINT fk_assignments_module FOREIGN KEY (module_id) REFERENCES modules (module_id) ON DELETE SET NULL;

-- Every existing assignment has already been given.
UPDATE assignments SET assigned_at = COALESCE(created_at, CURRENT_TIMESTAMP);

UPDATE assignments a
JOIN module_lessons l ON l.assignment_id = a.assignment_id
SET a.module_id = l.module_id;

ALTER TABLE module_lessons
  ADD COLUMN answer_key JSON NULL AFTER quiz;
