-- 061_peer_post_audience.sql
-- A teacher chooses who a Peer Learning post is for: everyone in the subject
-- (how it has always worked), students only, fellow teachers only, or one of
-- the teacher's own sections. audience_class_id names that section and is set
-- only when audience = 'section'. Students' posts stay 'all'; posts made
-- before this migration keep the default, so nothing already up changes.

ALTER TABLE discussions
  ADD COLUMN audience ENUM('all','students','teachers','section') NOT NULL DEFAULT 'all' AFTER type,
  ADD COLUMN audience_class_id INT NULL AFTER audience,
  ADD CONSTRAINT fk_discussions_audience_class FOREIGN KEY (audience_class_id) REFERENCES classes (class_id) ON DELETE CASCADE;
