-- 012_late_work_and_quiz_settings.sql
-- allow_late         whether students may still submit after the deadline
--                    (on by default, as before)
-- time_limit_minutes a knowledge check's timer; NULL means no timer
-- due_at             a knowledge check's deadline; NULL means no deadline
-- quiz_started_at    when the student started the current timed attempt;
--                    NULL when no attempt is running
ALTER TABLE assignments
  ADD COLUMN allow_late TINYINT(1) NOT NULL DEFAULT 1 AFTER due_date;

ALTER TABLE module_lessons
  ADD COLUMN time_limit_minutes SMALLINT NULL AFTER answer_key,
  ADD COLUMN due_at DATETIME NULL AFTER time_limit_minutes;

ALTER TABLE lesson_progress
  ADD COLUMN quiz_started_at DATETIME NULL AFTER attempts;
