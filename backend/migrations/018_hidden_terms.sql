-- 018_hidden_terms.sql
-- A teacher can hide a whole grading period's modules from a class, e.g. show
-- only Prelim during a Prelim quiz so students cannot look ahead or open other
-- lessons. Students cannot list, open or answer anything in a hidden term
-- until the teacher shows it again. One row per hidden term.
CREATE TABLE class_hidden_terms (
  class_id INT NOT NULL,
  grading_period VARCHAR(30) NOT NULL,
  hidden_by INT NULL,
  hidden_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (class_id, grading_period),
  CONSTRAINT fk_hidden_terms_class FOREIGN KEY (class_id) REFERENCES classes (class_id) ON DELETE CASCADE,
  CONSTRAINT fk_hidden_terms_teacher FOREIGN KEY (hidden_by) REFERENCES users (user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
