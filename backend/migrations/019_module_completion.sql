-- 019_module_completion.sql
-- Teachers see who really finished a module.
-- lesson_progress.opened_at  when the student first opened the lesson; a
--                            reading can be marked finished only after enough
--                            time to read it, so students cannot skip through
-- module_completions         when the student pressed "Finish module", which
--                            is accepted only once every lesson is done
ALTER TABLE lesson_progress
  ADD COLUMN opened_at DATETIME NULL AFTER student_id;

CREATE TABLE module_completions (
  module_id INT NOT NULL,
  student_id INT NOT NULL,
  finished_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (module_id, student_id),
  KEY idx_module_completions_student (student_id),
  CONSTRAINT fk_module_completions_module FOREIGN KEY (module_id) REFERENCES modules (module_id) ON DELETE CASCADE,
  CONSTRAINT fk_module_completions_student FOREIGN KEY (student_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
