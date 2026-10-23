-- 032_submission_viewed.sql
-- "Viewed by your teacher": set the first time one of the class's teachers
-- views or downloads a submitted file; cleared when the student submits again.
ALTER TABLE submissions
  ADD COLUMN teacher_viewed_at DATETIME NULL;
