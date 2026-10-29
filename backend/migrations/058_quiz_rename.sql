-- 058_quiz_rename.sql
-- "Knowledge Check" is called "Quiz": "1.3 Knowledge Check" -> "1.3 Quiz".
-- Only the name changes. The lesson rows keep their ids, their kind ('quiz',
-- which migration 009 already set from this title), their questions and every
-- answer, score and attempt a student has saved against them: nothing here
-- touches lesson_progress.

UPDATE module_lessons
   SET title = REPLACE(title, 'Knowledge Check', 'Quiz')
 WHERE title LIKE '%Knowledge Check%';

-- A module keeps the list of its lesson titles as JSON for the outline.
UPDATE modules
   SET lessons = REPLACE(lessons, 'Knowledge Check', 'Quiz')
 WHERE lessons LIKE '%Knowledge Check%';
