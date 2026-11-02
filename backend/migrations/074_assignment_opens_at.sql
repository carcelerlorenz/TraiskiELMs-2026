-- 074_assignment_opens_at.sql
-- A start date and time for given work (the panel's revision): before
-- opens_at, students see the assignment with when it opens, but cannot
-- submit it, and a quiz's questions are not sent. NULL = open once given.

ALTER TABLE assignments
  ADD COLUMN opens_at DATETIME NULL AFTER due_date;
