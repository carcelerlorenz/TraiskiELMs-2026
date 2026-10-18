-- 017_peer_answer_approval.sql
-- Peer Learning: only a teacher can confirm that an answer is correct, and a
-- removed comment leaves a "This comment was deleted" placeholder.
-- approved_by / approved_at  the teacher who confirmed the answer is correct;
--                            a question counts as solved only then
-- removed_by / removed_at    who deleted or removed the comment (the author,
--                            a teacher or an administrator); NULL for a
--                            comment hidden automatically after reports
ALTER TABLE discussion_replies
  ADD COLUMN approved_by INT NULL AFTER helpful,
  ADD COLUMN approved_at DATETIME NULL AFTER approved_by,
  ADD COLUMN removed_by INT NULL AFTER approved_at,
  ADD COLUMN removed_at DATETIME NULL AFTER removed_by,
  ADD CONSTRAINT fk_reply_approved_by FOREIGN KEY (approved_by) REFERENCES users (user_id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_reply_removed_by FOREIGN KEY (removed_by) REFERENCES users (user_id) ON DELETE SET NULL;

-- Comments removed before this change: the author deleted archived ones; a
-- teacher or moderator removed hidden ones.
UPDATE discussion_replies SET removed_by = user_id WHERE status = 'archived';
