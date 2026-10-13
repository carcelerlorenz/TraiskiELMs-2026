-- 013_attempts_late_flag_login_limits.sql
-- max_attempts  how many times a student may take a knowledge check (the
--               teacher decides); NULL means no limit
-- late          whether the work came in after the deadline, saved when it
--               was submitted, so changing the deadline later does not change
--               who was late; NULL for drafts and work never submitted
-- login_failures wrong-password counts for sign-in limits, kept in the
--               database so a server restart does not reset them
ALTER TABLE module_lessons
  ADD COLUMN max_attempts SMALLINT NULL AFTER due_at;

ALTER TABLE submissions
  ADD COLUMN late TINYINT(1) NULL AFTER submitted_at;

-- Work already submitted: late if it came in after the deadline it had.
UPDATE submissions s
JOIN assignments a ON a.assignment_id = s.assignment_id
SET s.late = (s.submitted_at > a.due_date)
WHERE s.submitted_at IS NOT NULL AND a.due_date IS NOT NULL AND s.status <> 'draft';

CREATE TABLE login_failures (
  bucket VARCHAR(255) NOT NULL,
  failures INT NOT NULL DEFAULT 0,
  reset_at DATETIME NOT NULL,
  PRIMARY KEY (bucket),
  KEY idx_login_failures_reset (reset_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
