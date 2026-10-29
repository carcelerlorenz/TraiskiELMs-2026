-- 050_grading_periods.sql
-- Grading periods in the database instead of the code, so an admin can change
-- them (name, order, active, dates) without a new version. SRTVHS uses three
-- quarters. Modules, assignments and hidden terms keep the period's name, so
-- their names are updated here:
--   Prelim -> 1st Quarter, Midterm -> 2nd Quarter, Pre-final -> 3rd Quarter,
--   Final -> 3rd Quarter (no fourth period; nothing is deleted).

CREATE TABLE IF NOT EXISTS grading_periods (
  period_id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(30) NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  starts_on DATE NULL,
  ends_on DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (period_id),
  UNIQUE KEY uq_grading_periods_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO grading_periods (name, sort_order, active)
SELECT * FROM (SELECT '1st Quarter' AS name, 1 AS sort_order, 1 AS active
               UNION ALL SELECT '2nd Quarter', 2, 1
               UNION ALL SELECT '3rd Quarter', 3, 1) AS defaults
WHERE NOT EXISTS (SELECT 1 FROM grading_periods);

UPDATE modules SET grading_period = CASE grading_period
  WHEN 'Prelim' THEN '1st Quarter' WHEN 'Midterm' THEN '2nd Quarter'
  WHEN 'Pre-final' THEN '3rd Quarter' WHEN 'Final' THEN '3rd Quarter'
  ELSE grading_period END
WHERE grading_period IN ('Prelim', 'Midterm', 'Pre-final', 'Final');

UPDATE assignments SET grading_period = CASE grading_period
  WHEN 'Prelim' THEN '1st Quarter' WHEN 'Midterm' THEN '2nd Quarter'
  WHEN 'Pre-final' THEN '3rd Quarter' WHEN 'Final' THEN '3rd Quarter'
  ELSE grading_period END
WHERE grading_period IN ('Prelim', 'Midterm', 'Pre-final', 'Final');

-- A class that hid both Pre-final and Final keeps one hidden 3rd Quarter
-- (the same effect), so the duplicate left over is removed.
UPDATE IGNORE class_hidden_terms SET grading_period = CASE grading_period
  WHEN 'Prelim' THEN '1st Quarter' WHEN 'Midterm' THEN '2nd Quarter'
  WHEN 'Pre-final' THEN '3rd Quarter' WHEN 'Final' THEN '3rd Quarter'
  ELSE grading_period END
WHERE grading_period IN ('Prelim', 'Midterm', 'Pre-final', 'Final');
DELETE FROM class_hidden_terms WHERE grading_period IN ('Prelim', 'Midterm', 'Pre-final', 'Final');
