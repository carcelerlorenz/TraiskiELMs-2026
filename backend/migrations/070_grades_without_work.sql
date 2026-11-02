-- 070_grades_without_work.sql
-- A grade needs handed-in work (the panel's rule): saveGrade no longer grades
-- a student who submitted nothing. Grades entered that way before (from the
-- gradebook, with no file and no written answer) are removed, so the work
-- shows as Missing or Not yet due again.

DELETE s FROM submissions s
WHERE s.status = 'checked'
  AND s.file_name IS NULL
  AND (s.submission_text IS NULL OR s.submission_text = '')
  AND NOT EXISTS (SELECT 1 FROM submission_attempts att WHERE att.submission_id = s.submission_id);
