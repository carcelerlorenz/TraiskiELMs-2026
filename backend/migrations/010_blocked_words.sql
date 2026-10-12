-- 010_blocked_words.sql
-- Words hidden as "****" in Peer Learning posts, comments and tags. Admins
-- manage the list in Peer Moderation. Matching (utils/profanity.js) ignores
-- case, accents, repeated letters and look-alike symbols (f*ck, sh1t, $hit):
--   word    the whole word (English entries also match -s, -ed, -ing, ...)
--   word*   any word that starts with it (fucking, tanginamo)
--   *word*  the word anywhere inside another word
-- Two words ("tang ina") match with any spacing between them. Words in
-- scripts without spaces (Chinese, Japanese, Korean) match anywhere.
CREATE TABLE blocked_words (
  word_id INT NOT NULL AUTO_INCREMENT,
  word VARCHAR(100) NOT NULL,
  language VARCHAR(40) NOT NULL DEFAULT 'English',
  created_by INT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (word_id),
  UNIQUE KEY uq_blocked_words_word (word),
  CONSTRAINT fk_blocked_words_user FOREIGN KEY (created_by) REFERENCES users (user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT IGNORE INTO blocked_words (word, language) VALUES
  -- English
  ('fuck*', 'English'), ('*fucker*', 'English'), ('fuk*', 'English'), ('fck*', 'English'),
  ('phuck*', 'English'), ('shit', 'English'), ('bullshit', 'English'), ('horseshit', 'English'),
  ('bitch*', 'English'), ('bastard', 'English'), ('asshole', 'English'), ('ass', 'English'),
  ('dumbass', 'English'), ('jackass', 'English'), ('dick', 'English'), ('dickhead', 'English'),
  ('pussy', 'English'), ('cunt', 'English'), ('whore', 'English'), ('slut', 'English'),
  ('piss', 'English'), ('wtf', 'English'), ('stfu', 'English'), ('nigger', 'English'),
  ('nigga', 'English'), ('faggot', 'English'), ('fag', 'English'), ('retard', 'English'),
  ('idiot', 'English'), ('stupid', 'English'), ('moron', 'English'), ('son of a bitch', 'English'),
  -- Filipino / Tagalog
  ('putangina*', 'Filipino'), ('potangina*', 'Filipino'), ('tangina*', 'Filipino'),
  ('tangna*', 'Filipino'), ('tngina*', 'Filipino'), ('ptngina*', 'Filipino'), ('kingina*', 'Filipino'),
  ('putang ina', 'Filipino'), ('tang ina', 'Filipino'), ('puta', 'Filipino'), ('pota', 'Filipino'),
  ('anak ng puta', 'Filipino'), ('punyeta', 'Filipino'), ('pakyu*', 'Filipino'),
  ('pakshet', 'Filipino'), ('gago', 'Filipino'), ('gaga', 'Filipino'), ('ulol', 'Filipino'),
  ('olol', 'Filipino'), ('tanga', 'Filipino'), ('bobo', 'Filipino'), ('boba', 'Filipino'),
  ('tarantado', 'Filipino'), ('tarantada', 'Filipino'), ('siraulo', 'Filipino'), ('inutil', 'Filipino'),
  ('hayop ka', 'Filipino'), ('hayup ka', 'Filipino'), ('kupal', 'Filipino'), ('pokpok', 'Filipino'),
  ('kantot*', 'Filipino'), ('kinantot', 'Filipino'), ('jakol*', 'Filipino'), ('salsal', 'Filipino'),
  ('titi', 'Filipino'), ('tite', 'Filipino'), ('puke', 'Filipino'), ('pekpek', 'Filipino'),
  ('burat', 'Filipino'), ('bayag', 'Filipino'), ('hindot', 'Filipino'), ('tamod', 'Filipino'),
  ('inamo', 'Filipino'),
  -- Bisaya / Cebuano
  ('yawa', 'Bisaya'), ('giatay', 'Bisaya'), ('pisti', 'Bisaya'), ('piste', 'Bisaya'),
  ('bilat', 'Bisaya'), ('oten', 'Bisaya'), ('otin', 'Bisaya'), ('iyot', 'Bisaya'),
  ('bayot', 'Bisaya'), ('pakshit', 'Bisaya'),
  -- Ilocano
  ('ukininam', 'Ilocano'), ('ukinnam', 'Ilocano'), ('okinam', 'Ilocano'), ('ukinana', 'Ilocano'),
  -- Spanish
  ('mierda', 'Spanish'), ('joder', 'Spanish'), ('pendejo', 'Spanish'),
  ('cabron', 'Spanish'), ('carajo', 'Spanish'), ('gilipollas', 'Spanish'), ('hijo de puta', 'Spanish'),
  ('chinga*', 'Spanish'), ('verga', 'Spanish'), ('culero', 'Spanish'),
  -- Other languages
  ('scheisse', 'German'), ('arschloch', 'German'), ('merde', 'French'), ('putain', 'French'),
  ('connard', 'French'), ('salope', 'French'), ('caralho', 'Portuguese'), ('porra', 'Portuguese'),
  ('bangsat', 'Indonesian'), ('kontol', 'Indonesian'), ('memek', 'Indonesian'),
  ('chutiya', 'Hindi'), ('madarchod', 'Hindi'), ('bhenchod', 'Hindi'),
  ('他妈的', 'Chinese'), ('傻逼', 'Chinese'), ('操你妈', 'Chinese'),
  ('씨발', 'Korean'), ('시발', 'Korean'), ('병신', 'Korean'), ('개새끼', 'Korean'),
  ('死ね', 'Japanese'), ('くそったれ', 'Japanese');
