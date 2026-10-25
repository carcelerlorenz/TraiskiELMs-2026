-- 033_submission_type_and_attempts.sql
-- What students hand in for each assignment (a written response, a file,
-- or both). Existing assignments keep accepting both, as they do today.
ALTER TABLE assignments
  ADD COLUMN submission_type ENUM('text','file','text_file') NOT NULL DEFAULT 'text_file';

-- Earlier attempts, kept (with their file) when a student submits again,
-- so the teacher can look back at them.
CREATE TABLE submission_attempts (
  attempt_id INT AUTO_INCREMENT PRIMARY KEY,
  submission_id INT NOT NULL,
  attempt_no INT NOT NULL,
  submission_text TEXT NULL,
  file_name VARCHAR(255) NULL,
  file_path VARCHAR(500) NULL,
  file_type VARCHAR(150) NULL,
  file_size INT NULL,
  submitted_at DATETIME NULL,
  late TINYINT(1) NULL,
  FOREIGN KEY (submission_id) REFERENCES submissions(submission_id) ON DELETE CASCADE,
  UNIQUE KEY submission_attempt (submission_id, attempt_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
