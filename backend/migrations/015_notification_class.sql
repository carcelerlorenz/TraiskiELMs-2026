-- 015_notification_class.sql
-- class_id, assignment_id  the class and assignment a notification is about,
--                          so a teacher who teaches several sections lands on
--                          the right one when opening it
ALTER TABLE notifications
  ADD COLUMN class_id INT NULL AFTER course_tab,
  ADD COLUMN assignment_id INT NULL AFTER class_id;

-- Earlier "<section> • <subject>" submission notices: find the class among the
-- ones the teacher teaches, then the assignment named in the message.
-- classes and notifications/subjects use different collations: compare in one.
UPDATE notifications n
JOIN classes c ON n.title COLLATE utf8mb4_unicode_ci = CONCAT(c.name, ' • ', (SELECT s.subject_code COLLATE utf8mb4_unicode_ci FROM subjects s WHERE s.subject_id = c.subject_id))
SET n.class_id = c.class_id
WHERE n.category = 'Assignment' AND n.class_id IS NULL
  AND (c.teacher_id = n.user_id
       OR EXISTS (SELECT 1 FROM class_co_teachers ct WHERE ct.class_id = c.class_id AND ct.teacher_id = n.user_id));

UPDATE notifications n
JOIN assignments a ON a.class_id = n.class_id
  AND (n.message = CONCAT(SUBSTRING_INDEX(n.message, ' submitted ', 1), ' submitted ', a.title)
       OR n.message = CONCAT(SUBSTRING_INDEX(n.message, ' submitted ', 1), ' submitted ', a.title, ' (late)'))
SET n.assignment_id = a.assignment_id
WHERE n.assignment_id IS NULL;
