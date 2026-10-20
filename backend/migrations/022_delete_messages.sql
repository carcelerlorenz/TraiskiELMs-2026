-- 022_delete_messages.sql
-- The sender can delete their own chat message. Its text is erased and the
-- conversation shows "This message was deleted" in its place.
ALTER TABLE chat_messages
  ADD COLUMN deleted_at DATETIME NULL AFTER created_at;
