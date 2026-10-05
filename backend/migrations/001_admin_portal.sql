-- 001_admin_portal.sql
-- Tables and columns the admin portal needs. Additive only: no existing
-- rows are removed; new columns have defaults so current data stays valid.
-- Run with: npm run migrate

-- Profile details for students/teachers that do not belong on `users`.
CREATE TABLE user_profiles (
  user_id INT NOT NULL,
  class_name VARCHAR(100) NULL,
  assignment VARCHAR(150) NULL,
  contact_number VARCHAR(50) NULL,
  address TEXT NULL,
  guardian_name VARCHAR(150) NULL,
  guardian_contact VARCHAR(50) NULL,
  must_change_password TINYINT(1) NOT NULL DEFAULT 0,
  password_updated_at DATETIME NULL,
  last_login_at DATETIME NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_user_profiles_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
);

ALTER TABLE subjects
  ADD COLUMN grade_level VARCHAR(100) NULL AFTER subject_name,
  ADD COLUMN status ENUM('active','inactive') NOT NULL DEFAULT 'active' AFTER description;

-- A class is one section taking one subject with one teacher.
CREATE TABLE classes (
  class_id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  subject_id INT NOT NULL,
  teacher_id INT NULL,
  schedule VARCHAR(150) NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (class_id),
  CONSTRAINT fk_classes_subject FOREIGN KEY (subject_id) REFERENCES subjects (subject_id),
  CONSTRAINT fk_classes_teacher FOREIGN KEY (teacher_id) REFERENCES users (user_id) ON DELETE SET NULL
);

CREATE TABLE class_enrollments (
  class_id INT NOT NULL,
  student_id INT NOT NULL,
  enrolled_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (class_id, student_id),
  CONSTRAINT fk_enrollments_class FOREIGN KEY (class_id) REFERENCES classes (class_id) ON DELETE CASCADE,
  CONSTRAINT fk_enrollments_student FOREIGN KEY (student_id) REFERENCES users (user_id) ON DELETE CASCADE
);

ALTER TABLE announcements
  ADD COLUMN audience VARCHAR(100) NOT NULL DEFAULT 'All users' AFTER content,
  ADD COLUMN class_id INT NULL AFTER audience,
  ADD COLUMN status ENUM('published','hidden') NOT NULL DEFAULT 'published' AFTER class_id,
  ADD CONSTRAINT fk_announcements_class FOREIGN KEY (class_id) REFERENCES classes (class_id) ON DELETE SET NULL;

-- Admin content monitoring can hide or archive teacher content.
ALTER TABLE assignments
  ADD COLUMN status ENUM('visible','hidden','archived') NOT NULL DEFAULT 'visible' AFTER due_date;

ALTER TABLE materials
  ADD COLUMN status ENUM('visible','hidden','archived') NOT NULL DEFAULT 'visible' AFTER file_path;

-- Peer moderation needs an archived state besides active/hidden.
ALTER TABLE discussions
  MODIFY COLUMN status ENUM('active','hidden','archived') DEFAULT 'active';

ALTER TABLE discussion_replies
  MODIFY COLUMN status ENUM('active','hidden','archived') DEFAULT 'active';

CREATE TABLE support_concerns (
  concern_id INT NOT NULL AUTO_INCREMENT,
  requester_id INT NOT NULL,
  category VARCHAR(100) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  details TEXT NULL,
  priority ENUM('normal','high') NOT NULL DEFAULT 'normal',
  status ENUM('open','in_progress','resolved') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (concern_id),
  CONSTRAINT fk_support_concerns_requester FOREIGN KEY (requester_id) REFERENCES users (user_id) ON DELETE CASCADE
);

CREATE TABLE activity_logs (
  log_id INT NOT NULL AUTO_INCREMENT,
  actor_id INT NULL,
  action VARCHAR(150) NOT NULL,
  target VARCHAR(255) NULL,
  category VARCHAR(50) NOT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (log_id),
  KEY idx_activity_logs_created (created_at),
  CONSTRAINT fk_activity_logs_actor FOREIGN KEY (actor_id) REFERENCES users (user_id) ON DELETE SET NULL
);
