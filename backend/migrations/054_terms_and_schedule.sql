-- 054_terms_and_schedule.sql
-- SRTVHS uses 3 terms, not quarters: 1st, 2nd and 3rd Term (replaces 050's
-- names everywhere they are stored). Also the weekly class schedule and the
-- sections (EDISON, ARISTOTLE) with their room and adviser.

-- 1. Terms.
UPDATE grading_periods SET name = CASE name
  WHEN '1st Quarter' THEN '1st Term' WHEN '2nd Quarter' THEN '2nd Term' WHEN '3rd Quarter' THEN '3rd Term'
  ELSE name END
WHERE name IN ('1st Quarter', '2nd Quarter', '3rd Quarter');

UPDATE modules SET grading_period = CASE grading_period
  WHEN '1st Quarter' THEN '1st Term' WHEN '2nd Quarter' THEN '2nd Term' WHEN '3rd Quarter' THEN '3rd Term'
  ELSE grading_period END
WHERE grading_period IN ('1st Quarter', '2nd Quarter', '3rd Quarter');

UPDATE assignments SET grading_period = CASE grading_period
  WHEN '1st Quarter' THEN '1st Term' WHEN '2nd Quarter' THEN '2nd Term' WHEN '3rd Quarter' THEN '3rd Term'
  ELSE grading_period END
WHERE grading_period IN ('1st Quarter', '2nd Quarter', '3rd Quarter');

UPDATE class_hidden_terms SET grading_period = CASE grading_period
  WHEN '1st Quarter' THEN '1st Term' WHEN '2nd Quarter' THEN '2nd Term' WHEN '3rd Quarter' THEN '3rd Term'
  ELSE grading_period END
WHERE grading_period IN ('1st Quarter', '2nd Quarter', '3rd Quarter');

ALTER TABLE modules ALTER COLUMN grading_period SET DEFAULT '1st Term';
ALTER TABLE assignments ALTER COLUMN grading_period SET DEFAULT '1st Term';

-- 2. Sections: the name is classes.name; the label shown is
-- "<grade_level> · <name>", for example "Grade 11 STEM · EDISON".
CREATE TABLE IF NOT EXISTS sections (
  name VARCHAR(100) NOT NULL,
  grade_level VARCHAR(50) NOT NULL,
  room VARCHAR(50) NULL,
  adviser_id INT NULL,
  PRIMARY KEY (name),
  CONSTRAINT fk_sections_adviser FOREIGN KEY (adviser_id) REFERENCES users (user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 3. The weekly schedule: one row per class (or break) per weekday.
-- kind: class, asynchronous or break. A class and asynchronous row points to
-- its class (subject, teacher and section come from it); label overrides the
-- subject name ("Effective Communication / Mabisang Komunikasyon").
CREATE TABLE IF NOT EXISTS schedule_slots (
  slot_id INT NOT NULL AUTO_INCREMENT,
  section VARCHAR(100) NOT NULL,
  room VARCHAR(50) NULL,
  weekday TINYINT UNSIGNED NOT NULL,
  starts_at TIME NOT NULL,
  ends_at TIME NOT NULL,
  kind ENUM('class', 'asynchronous', 'break') NOT NULL DEFAULT 'class',
  class_id INT NULL,
  label VARCHAR(150) NULL,
  PRIMARY KEY (slot_id),
  KEY idx_schedule_section (section, weekday),
  KEY idx_schedule_class (class_id),
  CONSTRAINT fk_schedule_class FOREIGN KEY (class_id) REFERENCES classes (class_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
