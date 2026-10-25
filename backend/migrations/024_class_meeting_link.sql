-- 024_class_meeting_link.sql
-- The online class link (Google Meet, Zoom, Teams...) for a class. The
-- teacher or the admin sets it; students get a Join online class button.
ALTER TABLE classes
  ADD COLUMN meeting_link VARCHAR(500) NULL AFTER schedule;
