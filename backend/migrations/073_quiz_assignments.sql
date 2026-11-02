-- 073_quiz_assignments.sql
-- Quizzes made from New assignment (the panel's revision): checked
-- automatically, the score released at once and counted in the Gradebook.
--   assignments.kind          activity (students hand in text or a file) or quiz
--   assignments.quiz          the questions with their answers (utils/quiz.js):
--                             choice, truefalse, blank (fill in the blank) or
--                             match (drag each answer into its box)
--   submissions.quiz_answers  what the student answered and the points each
--                             answer earned: [{ answer, earned }]

ALTER TABLE assignments
  ADD COLUMN kind ENUM('activity', 'quiz') NOT NULL DEFAULT 'activity' AFTER submission_type,
  ADD COLUMN quiz JSON NULL AFTER kind;

ALTER TABLE submissions
  ADD COLUMN quiz_answers JSON NULL AFTER submission_text;
