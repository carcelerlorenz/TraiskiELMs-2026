-- 005_message_read_precision.sql
-- chat_messages.created_at has millisecond precision; the read/cleared
-- markers compared against it need the same precision.
ALTER TABLE conversation_members
  MODIFY COLUMN last_read_at DATETIME(3) NULL,
  MODIFY COLUMN cleared_at DATETIME(3) NULL;
