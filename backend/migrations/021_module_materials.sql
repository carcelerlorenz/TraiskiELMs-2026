-- 021_module_materials.sql
-- A teacher's own files for a module (PowerPoints, extra handouts), as many
-- as they like, besides the module's main handout. Students of the class
-- open them under the module once it is published and its term is shown.
CREATE TABLE module_materials (
  material_id INT NOT NULL AUTO_INCREMENT,
  module_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_type VARCHAR(100) NULL,
  file_size INT NULL,
  uploaded_by INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (material_id),
  KEY idx_module_materials_module (module_id),
  CONSTRAINT fk_module_materials_module FOREIGN KEY (module_id) REFERENCES modules (module_id) ON DELETE CASCADE,
  CONSTRAINT fk_module_materials_uploader FOREIGN KEY (uploaded_by) REFERENCES users (user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
