-- 065_batch_registrations.sql
-- Batch registration: an admin fills in the account form for up to 50
-- students and sends them together, and no account is made until the Super
-- Admin approves. Rejected and approved batches stay as the record of who
-- asked, who decided and which accounts were made.
--   rows           the students as the account form sends them (JSON array);
--                  after approval each row also says whether it was created
--   status         pending, approved or rejected
--   created_count  accounts made on approval (a row that became a duplicate
--                  while waiting is skipped, with its problem kept in rows)

CREATE TABLE IF NOT EXISTS batch_registrations (
  batch_id INT NOT NULL AUTO_INCREMENT,
  requested_by INT NULL,
  note VARCHAR(300) NULL,
  student_count INT NOT NULL,
  `rows` JSON NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  decided_by INT NULL,
  decided_at DATETIME NULL,
  decision_note VARCHAR(300) NULL,
  created_count INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (batch_id),
  KEY idx_batch_registrations_status (status, created_at),
  CONSTRAINT fk_batch_registrations_requester FOREIGN KEY (requested_by) REFERENCES users (user_id) ON DELETE SET NULL,
  CONSTRAINT fk_batch_registrations_decider FOREIGN KEY (decided_by) REFERENCES users (user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
