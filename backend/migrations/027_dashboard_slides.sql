-- 027_dashboard_slides.sql
-- School events and news shown as sliding banners at the top of the student
-- and teacher dashboards. Only administrators add them. The picture is kept
-- as a data URL (like ID photos) and served by GET /api/slides/:id/image.
CREATE TABLE dashboard_slides (
  slide_id INT NOT NULL AUTO_INCREMENT,
  title VARCHAR(80) NOT NULL,
  details VARCHAR(200) NULL,
  event_date DATE NULL,
  image MEDIUMTEXT NULL,
  link_url VARCHAR(500) NULL,
  audience ENUM('all', 'student', 'teacher') NOT NULL DEFAULT 'all',
  show_from DATE NULL,
  show_until DATE NULL,
  visible TINYINT(1) NOT NULL DEFAULT 1,
  position INT NOT NULL DEFAULT 0,
  created_by INT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (slide_id),
  KEY idx_dashboard_slides_order (visible, position),
  CONSTRAINT fk_dashboard_slides_creator FOREIGN KEY (created_by) REFERENCES users (user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
