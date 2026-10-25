-- 031_remove_old_tables.sql
-- Removes 18 tables left over from the project's first version (the old
-- base schema). TraiSki never reads or writes them; the tables it uses are
-- users, subjects, modules, assignments, submissions, announcements, ...
-- Back up first (npm run backup); this cannot be undone without a backup.
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS aimessage, aiconversation, quiz_answers, quiz_choices, quiz_questions,
  teachersubject, studentsubject, schedule, submission, assignment, module, announcement,
  message, student, teacher, subject, password_resets, `user`;
SET FOREIGN_KEY_CHECKS = 1;
