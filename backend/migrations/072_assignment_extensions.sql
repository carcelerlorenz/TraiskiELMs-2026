-- 072_assignment_extensions.sql
-- Late work for one student (the panel's revision): a student whose
-- assignment closed at the deadline asks for more time with a reason, and the
-- teacher approves (with the student's own deadline) or rejects it. The
-- teacher can also open an assignment for one student without a request, or
-- close it for one student. One row per student and assignment.
--   status      requested, approved (open until open_until), rejected, closed
--   reason      the student's reason (NULL when the teacher acted first)
--   open_until  approved: the student's own deadline
--   teacher_note what the teacher wrote back (optional)

CREATE TABLE IF NOT EXISTS assignment_extensions (
  extension_id INT AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT NOT NULL,
  student_id INT NOT NULL,
  status ENUM('requested', 'approved', 'rejected', 'closed') NOT NULL,
  reason TEXT NULL,
  open_until DATETIME NULL,
  teacher_note VARCHAR(500) NULL,
  requested_at DATETIME NULL,
  decided_at DATETIME NULL,
  decided_by INT NULL,
  UNIQUE KEY uq_extension (assignment_id, student_id),
  CONSTRAINT fk_extension_assignment FOREIGN KEY (assignment_id) REFERENCES assignments (assignment_id) ON DELETE CASCADE,
  CONSTRAINT fk_extension_student FOREIGN KEY (student_id) REFERENCES users (user_id) ON DELETE CASCADE
);
