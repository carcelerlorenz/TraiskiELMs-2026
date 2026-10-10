-- 009_terms_and_lesson_pages.sql
-- Grading periods become Prelim, Midterm, Pre-final and Final; modules belong
-- to one of them. Module lessons become pages students open (a reading, an
-- activity linked to an assignment, or a scored quiz), and each student's
-- progress through them is saved.

UPDATE assignments
SET grading_period = CASE grading_period
  WHEN 'First Quarter' THEN 'Prelim'
  WHEN 'Second Quarter' THEN 'Midterm'
  WHEN 'Third Quarter' THEN 'Pre-final'
  WHEN 'Fourth Quarter' THEN 'Final'
  ELSE grading_period
END;

ALTER TABLE assignments
  ALTER COLUMN grading_period SET DEFAULT 'Prelim';

ALTER TABLE modules
  ADD COLUMN grading_period VARCHAR(30) NOT NULL DEFAULT 'Prelim' AFTER position;

-- One row per lesson in a module. `modules.lessons` keeps the list of titles
-- the teacher edits; the teacher endpoints keep both in step.
--   body           content blocks shown on the lesson page (JSON)
--   assignment_id  for an activity: the assignment students submit for it
--   quiz           for a quiz: [{ question, choices, answer, explanation }]
CREATE TABLE module_lessons (
  lesson_id INT NOT NULL AUTO_INCREMENT,
  module_id INT NOT NULL,
  position INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  kind ENUM('reading','activity','quiz') NOT NULL DEFAULT 'reading',
  body JSON NULL,
  assignment_id INT NULL,
  quiz JSON NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (lesson_id),
  KEY idx_module_lessons_module (module_id, position),
  CONSTRAINT fk_module_lessons_module FOREIGN KEY (module_id) REFERENCES modules (module_id) ON DELETE CASCADE,
  CONSTRAINT fk_module_lessons_assignment FOREIGN KEY (assignment_id) REFERENCES assignments (assignment_id) ON DELETE SET NULL
);

-- Existing lesson titles become lesson rows (no content yet).
INSERT INTO module_lessons (module_id, position, title, kind)
SELECT m.module_id, items.position, LEFT(items.title, 200),
  CASE
    WHEN items.title LIKE '%Knowledge Check%' OR items.title LIKE '%Quiz%' THEN 'quiz'
    WHEN items.title LIKE '%Activity%' THEN 'activity'
    ELSE 'reading'
  END
FROM modules m,
  JSON_TABLE(m.lessons, '$[*]' COLUMNS (position FOR ORDINALITY, title VARCHAR(500) PATH '$')) AS items
WHERE m.lessons IS NOT NULL AND JSON_TYPE(m.lessons) = 'ARRAY';

-- A student's progress on one lesson: when they finished it and, for a
-- quiz, their best score and how many times they took it.
CREATE TABLE lesson_progress (
  lesson_id INT NOT NULL,
  student_id INT NOT NULL,
  completed_at DATETIME NULL,
  score INT NULL,
  total INT NULL,
  attempts INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (lesson_id, student_id),
  KEY idx_lesson_progress_student (student_id),
  CONSTRAINT fk_lesson_progress_lesson FOREIGN KEY (lesson_id) REFERENCES module_lessons (lesson_id) ON DELETE CASCADE,
  CONSTRAINT fk_lesson_progress_student FOREIGN KEY (student_id) REFERENCES users (user_id) ON DELETE CASCADE
);
