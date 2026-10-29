-- 039_peer_post_approval.sql
-- A student's Peer Learning post waits for an admin's approval ('pending')
-- before other people see it; a declined post is 'rejected', with a short
-- reason for the student. Posts already published stay 'active'.

ALTER TABLE discussions
  MODIFY COLUMN status ENUM('pending','active','hidden','archived','rejected') DEFAULT 'active',
  ADD COLUMN reviewed_by INT NULL AFTER status,
  ADD COLUMN reviewed_at TIMESTAMP NULL AFTER reviewed_by,
  ADD COLUMN review_note VARCHAR(255) NULL AFTER reviewed_at;
