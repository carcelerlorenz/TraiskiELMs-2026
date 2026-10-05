-- 004_student_portal.sql
-- Tables and columns the student portal and the shared Messages,
-- Peer Learning and Notifications pages need. Additive only.
-- Run with: npm run migrate

-- Submissions: drafts, attempt count, and details of the uploaded file.
ALTER TABLE submissions
  MODIFY COLUMN status ENUM('draft','pending','checked') DEFAULT 'pending',
  ADD COLUMN attempts INT NOT NULL DEFAULT 0 AFTER status,
  ADD COLUMN file_type VARCHAR(100) NULL AFTER file_path,
  ADD COLUMN file_size INT NULL AFTER file_type;

-- Peer Learning: discussion type and tags, helpful votes, helpful replies,
-- and the optional details a reporter writes.
ALTER TABLE discussions
  ADD COLUMN type VARCHAR(20) NOT NULL DEFAULT 'Question' AFTER content,
  ADD COLUMN tags VARCHAR(255) NULL AFTER type;

ALTER TABLE discussion_replies
  ADD COLUMN helpful TINYINT(1) NOT NULL DEFAULT 0 AFTER status;

ALTER TABLE discussion_reports
  ADD COLUMN details TEXT NULL AFTER reason;

CREATE TABLE discussion_likes (
  discussion_id INT NOT NULL,
  user_id INT NOT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (discussion_id, user_id),
  CONSTRAINT fk_discussion_likes_discussion FOREIGN KEY (discussion_id) REFERENCES discussions (discussion_id) ON DELETE CASCADE,
  CONSTRAINT fk_discussion_likes_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
);

-- Messages: direct and group conversations. The older one-to-one `messages`
-- table is left untouched.
CREATE TABLE conversations (
  conversation_id INT NOT NULL AUTO_INCREMENT,
  type ENUM('direct','group') NOT NULL,
  name VARCHAR(150) NULL,
  created_by INT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (conversation_id),
  CONSTRAINT fk_conversations_creator FOREIGN KEY (created_by) REFERENCES users (user_id) ON DELETE SET NULL
);

-- Per-member state. `cleared_at` hides earlier messages after the member
-- removes the conversation; it reappears when a newer message arrives.
CREATE TABLE conversation_members (
  conversation_id INT NOT NULL,
  user_id INT NOT NULL,
  last_read_at DATETIME NULL,
  cleared_at DATETIME NULL,
  muted TINYINT(1) NOT NULL DEFAULT 0,
  priority TINYINT(1) NOT NULL DEFAULT 0,
  blocked TINYINT(1) NOT NULL DEFAULT 0,
  joined_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (conversation_id, user_id),
  KEY idx_conversation_members_user (user_id),
  CONSTRAINT fk_conversation_members_conversation FOREIGN KEY (conversation_id) REFERENCES conversations (conversation_id) ON DELETE CASCADE,
  CONSTRAINT fk_conversation_members_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
);

CREATE TABLE chat_messages (
  message_id INT NOT NULL AUTO_INCREMENT,
  conversation_id INT NOT NULL,
  sender_id INT NULL,
  body TEXT NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (message_id),
  KEY idx_chat_messages_conversation (conversation_id, created_at),
  CONSTRAINT fk_chat_messages_conversation FOREIGN KEY (conversation_id) REFERENCES conversations (conversation_id) ON DELETE CASCADE,
  CONSTRAINT fk_chat_messages_sender FOREIGN KEY (sender_id) REFERENCES users (user_id) ON DELETE SET NULL
);

-- Notifications: what kind of event it was and where clicking it leads.
ALTER TABLE notifications
  ADD COLUMN category VARCHAR(30) NOT NULL DEFAULT 'General' AFTER message,
  ADD COLUMN link_page VARCHAR(50) NULL AFTER category,
  ADD COLUMN course_code VARCHAR(50) NULL AFTER link_page,
  ADD COLUMN course_tab VARCHAR(30) NULL AFTER course_code,
  ADD COLUMN deleted_at DATETIME NULL AFTER is_read,
  ADD KEY idx_notifications_user (user_id, created_at);

-- Online / away status shown in Messages.
ALTER TABLE user_profiles
  ADD COLUMN last_seen_at DATETIME NULL;
