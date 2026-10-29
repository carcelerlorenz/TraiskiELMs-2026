-- 061_stored_files.sql
-- Uploaded files (submissions, handouts, module covers and materials) are
-- kept in the database as well as in the uploads folder. Some hosts (Render's
-- free plan) erase the uploads folder on every deploy and restart; the folder
-- is now only a copy that is filled again from here when a file is opened
-- (utils/files.js). path is the same value the other tables store
-- (submissions.file_path, modules.handout_path, ...), e.g.
-- "submissions/<uuid>-essay.pdf".

CREATE TABLE IF NOT EXISTS stored_files (
  path VARCHAR(255) NOT NULL,
  data LONGBLOB NOT NULL,
  size INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (path)
);
