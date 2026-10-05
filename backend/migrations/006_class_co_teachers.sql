-- 006_class_co_teachers.sql
-- Team teaching: besides its main teacher (classes.teacher_id), a class can
-- have co-teachers who see and manage it in the teacher portal. Students
-- still see the main teacher as "their" teacher.
CREATE TABLE class_co_teachers (
  class_id INT NOT NULL,
  teacher_id INT NOT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (class_id, teacher_id),
  KEY idx_class_co_teachers_teacher (teacher_id),
  CONSTRAINT fk_class_co_teachers_class FOREIGN KEY (class_id) REFERENCES classes (class_id) ON DELETE CASCADE,
  CONSTRAINT fk_class_co_teachers_teacher FOREIGN KEY (teacher_id) REFERENCES users (user_id) ON DELETE CASCADE
);
