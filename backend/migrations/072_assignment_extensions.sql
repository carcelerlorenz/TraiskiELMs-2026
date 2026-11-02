-- 072_assignment_extensions.sql
-- Late work for chosen students (the panel's revision): when a student has a
-- reason the teacher accepts, the teacher opens a closed assignment again for
-- that student (or for several, or the whole class) until a new deadline. The
-- teacher can also close an assignment for one student. One row per student
-- and assignment; no row = the class's deadline and late-work setting.
--   status       open (until open_until) or closed
--   open_until   open: the student's own deadline
--   teacher_note the note sent to the student (optional)

CREATE TABLE IF NOT EXISTS assignment_extensions (
  extension_id INT AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT NOT NULL,
  student_id INT NOT NULL,
  status ENUM('open', 'closed') NOT NULL,
  open_until DATETIME NULL,
  teacher_note VARCHAR(500) NULL,
  decided_at DATETIME NULL,
  decided_by INT NULL,
  UNIQUE KEY uq_extension (assignment_id, student_id),
  CONSTRAINT fk_extension_assignment FOREIGN KEY (assignment_id) REFERENCES assignments (assignment_id) ON DELETE CASCADE,
  CONSTRAINT fk_extension_student FOREIGN KEY (student_id) REFERENCES users (user_id) ON DELETE CASCADE
);
