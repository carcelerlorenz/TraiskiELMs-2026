-- 063_storage_cleanup_requests.sql
-- Freeing cloud storage needs two people: an admin asks to remove old
-- database backups (keeping the newest keep_newest), and nothing is deleted
-- until the Super Admin approves. Rejected and approved requests stay as the
-- record of who asked, who decided and what was freed.
--   status         pending, approved or rejected
--   removed_count  backups deleted on approval; freed_bytes their total size

CREATE TABLE IF NOT EXISTS storage_cleanup_requests (
  request_id INT NOT NULL AUTO_INCREMENT,
  requested_by INT NULL,
  keep_newest INT NOT NULL,
  reason VARCHAR(300) NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  decided_by INT NULL,
  decided_at DATETIME NULL,
  decision_note VARCHAR(300) NULL,
  removed_count INT NULL,
  freed_bytes BIGINT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (request_id),
  KEY idx_storage_cleanup_status (status, created_at),
  CONSTRAINT fk_storage_cleanup_requester FOREIGN KEY (requested_by) REFERENCES users (user_id) ON DELETE SET NULL,
  CONSTRAINT fk_storage_cleanup_decider FOREIGN KEY (decided_by) REFERENCES users (user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
