-- 035_peer_seen_at.sql
-- When the user last opened Peer Learning: new posts by others after this
-- time show a dot on the Peer Learning menu item.
ALTER TABLE user_profiles
  ADD COLUMN peer_seen_at DATETIME NULL;
