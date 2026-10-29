-- 034_calendar_notes.sql
-- Personal calendar notes. Each note belongs to one user and only that
-- user can see, change or delete it.
CREATE TABLE calendar_notes (
  note_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  note_date DATE NOT NULL,
  note_time TIME NULL,
  title VARCHAR(100) NOT NULL,
  description VARCHAR(1000) NULL,
  tag ENUM('reminder','meeting','todo') NOT NULL DEFAULT 'reminder',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  KEY user_date (user_id, note_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
