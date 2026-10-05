-- 002_teacher_portal.sql
-- Tables and columns the teacher portal needs. Additive only.
-- Run with: npm run migrate

-- Assignments belong to one class (section). Points, grading period and the
-- learning competency drive the gradebook and mastery pages.
ALTER TABLE assignments
  ADD COLUMN class_id INT NULL AFTER subject_id,
  ADD COLUMN max_points INT NOT NULL DEFAULT 100 AFTER due_date,
  ADD COLUMN grading_period VARCHAR(30) NOT NULL DEFAULT 'First Quarter' AFTER max_points,
  ADD COLUMN competency VARCHAR(150) NULL AFTER grading_period,
  ADD CONSTRAINT fk_assignments_class FOREIGN KEY (class_id) REFERENCES classes (class_id) ON DELETE CASCADE;

-- One submission (and grade) per student per assignment.
ALTER TABLE submissions
  ADD UNIQUE KEY uq_submissions_assignment_student (assignment_id, student_id);

-- Learning modules for a class. `published` is the teacher's draft/publish
-- switch; `status` is the admin's content-monitoring visibility.
CREATE TABLE modules (
  module_id INT NOT NULL AUTO_INCREMENT,
  class_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NULL,
  lessons JSON NULL,
  position INT NOT NULL DEFAULT 1,
  published TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('visible','hidden','archived') NOT NULL DEFAULT 'visible',
  created_by INT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (module_id),
  CONSTRAINT fk_modules_class FOREIGN KEY (class_id) REFERENCES classes (class_id) ON DELETE CASCADE,
  CONSTRAINT fk_modules_creator FOREIGN KEY (created_by) REFERENCES users (user_id) ON DELETE SET NULL
);

-- Profile photo (data URL) shown in the header and profile pages.
ALTER TABLE user_profiles
  ADD COLUMN avatar MEDIUMTEXT NULL;
