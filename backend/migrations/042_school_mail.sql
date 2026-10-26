-- 042_school_mail.sql
-- School Mail: the inbox of each account's school email
-- (username@srtvhs.edu.ph). TraiSki puts system messages here (welcome,
-- password changed, ...); people only read them, they do not send mail.
-- With MAIL_DRIVER=smtp in .env the same messages go to a real mail server
-- instead (utils/schoolMail.js).

CREATE TABLE IF NOT EXISTS school_mail (
  mail_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  to_address VARCHAR(100) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMP NULL,
  INDEX idx_school_mail_inbox (user_id, created_at),
  CONSTRAINT fk_school_mail_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
);
