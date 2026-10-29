-- 029_more_blocked_words.sql
-- More blocked words for Peer Learning, asked for by the group (Oct 2026):
-- Filipino slang (badap, esmiringhoy), English phrases that turn into
-- harassment or threats between students (i love you, kill you), and common
-- swear words in more languages. Same rules as 010_blocked_words.sql.
-- Left out on purpose because they are also normal school words: hoe (farm
-- tool), boto (Filipino "vote"), cock (rooster), prick, suka, babi, con.
INSERT IGNORE INTO blocked_words (word, language) VALUES
  -- Asked for by the group
  ('badap', 'Filipino'), ('esmiringhoy', 'Filipino'), ('esmeringhoy', 'Filipino'),
  ('i love you', 'English'), ('love you', 'English'), ('i hate you', 'English'),
  ('i kill you', 'English'), ('kill you', 'English'),
  -- English: threats, harassment and more swear words
  ('kill yourself', 'English'), ('kys', 'English'), ('go die', 'English'), ('i will kill you', 'English'),
  ('motherfucker*', 'English'), ('dumbfuck', 'English'), ('shithead', 'English'), ('shitty', 'English'),
  ('wanker', 'English'), ('twat', 'English'), ('cocksucker', 'English'), ('douche*', 'English'),
  ('bollocks', 'English'), ('bugger', 'English'), ('crap', 'English'), ('jerkoff', 'English'),
  ('thot', 'English'), ('porn*', 'English'), ('horny', 'English'), ('nude*', 'English'),
  ('loser', 'English'), ('dumb', 'English'), ('shut up', 'English'),
  -- Filipino / Tagalog
  ('leche', 'Filipino'), ('letse', 'Filipino'), ('lintik', 'Filipino'), ('hinayupak', 'Filipino'),
  ('pakingshet', 'Filipino'), ('engot', 'Filipino'), ('ungas', 'Filipino'), ('bwakanangina*', 'Filipino'),
  ('putragis', 'Filipino'), ('punyemas', 'Filipino'), ('ampota', 'Filipino'), ('amputa', 'Filipino'),
  ('putcha', 'Filipino'), ('tangamo', 'Filipino'), ('tang ina mo', 'Filipino'), ('gagu', 'Filipino'),
  ('ulul', 'Filipino'), ('puki', 'Filipino'), ('kantut*', 'Filipino'), ('bwisit', 'Filipino'),
  ('tanginamo', 'Filipino'), ('gunggong', 'Filipino'), ('bobita', 'Filipino'),
  -- Bisaya
  ('buang', 'Bisaya'), ('bogo', 'Bisaya'), ('inatay', 'Bisaya'), ('lubot', 'Bisaya'),
  ('pisot', 'Bisaya'), ('bilatan', 'Bisaya'), ('animal ka', 'Bisaya'), ('yawaa', 'Bisaya'),
  -- Ilocano
  ('okininam', 'Ilocano'), ('ukininayo', 'Ilocano'),
  -- Hiligaynon
  ('kinanam', 'Hiligaynon'), ('buringot', 'Hiligaynon'),
  -- Spanish
  ('coño', 'Spanish'), ('maricon', 'Spanish'), ('marica', 'Spanish'), ('estupido', 'Spanish'),
  ('imbecil', 'Spanish'), ('malparido', 'Spanish'), ('hijueputa', 'Spanish'), ('pinche', 'Spanish'),
  ('zorra', 'Spanish'), ('culo', 'Spanish'),
  -- Portuguese
  ('foda-se', 'Portuguese'), ('fodase', 'Portuguese'), ('merda', 'Portuguese'), ('viado', 'Portuguese'),
  ('buceta', 'Portuguese'), ('filho da puta', 'Portuguese'), ('vai se foder', 'Portuguese'),
  -- French
  ('enculé', 'French'), ('nique ta mère', 'French'), ('ta gueule', 'French'), ('pute', 'French'),
  ('batard', 'French'),
  -- German
  ('fick*', 'German'), ('hurensohn', 'German'), ('fotze', 'German'), ('wichser', 'German'),
  ('schlampe', 'German'),
  -- Italian
  ('cazzo', 'Italian'), ('vaffanculo', 'Italian'), ('stronzo', 'Italian'), ('puttana', 'Italian'),
  ('porca troia', 'Italian'),
  -- Indonesian / Malay
  ('anjing', 'Indonesian'), ('goblok', 'Indonesian'), ('tolol', 'Indonesian'), ('ngentot', 'Indonesian'),
  ('jancok', 'Indonesian'), ('bajingan', 'Indonesian'), ('bodoh', 'Indonesian'),
  -- Hindi / Urdu
  ('behenchod', 'Hindi'), ('bhosdike', 'Hindi'), ('gaand', 'Hindi'), ('randi', 'Hindi'),
  ('harami', 'Hindi'), ('lund', 'Hindi'), ('bakchod', 'Hindi'),
  -- Chinese
  ('草泥马', 'Chinese'), ('滚蛋', 'Chinese'), ('去死', 'Chinese'), ('王八蛋', 'Chinese'),
  ('贱人', 'Chinese'), ('caonima', 'Chinese'), ('tamade', 'Chinese'), ('shabi', 'Chinese'),
  -- Japanese
  ('ばか', 'Japanese'), ('バカ', 'Japanese'), ('馬鹿', 'Japanese'), ('くそ', 'Japanese'),
  ('クソ', 'Japanese'), ('きもい', 'Japanese'), ('baka', 'Japanese'), ('kuso', 'Japanese'),
  -- Korean
  ('좆', 'Korean'), ('존나', 'Korean'), ('미친놈', 'Korean'), ('꺼져', 'Korean'),
  ('ssibal', 'Korean'), ('shibal', 'Korean'), ('gaesaekki', 'Korean'), ('byungsin', 'Korean'),
  -- Vietnamese
  ('địt mẹ', 'Vietnamese'), ('đụ má', 'Vietnamese'), ('đéo', 'Vietnamese'), ('đồ ngu', 'Vietnamese'),
  ('dit me', 'Vietnamese'), ('du ma', 'Vietnamese'),
  -- Thai
  ('เหี้ย', 'Thai'), ('ควย', 'Thai'), ('สัส', 'Thai'),
  -- Russian
  ('сука', 'Russian'), ('блять', 'Russian'), ('блядь', 'Russian'), ('пиздец', 'Russian'),
  ('хуй', 'Russian'), ('нахуй', 'Russian'), ('мудак', 'Russian'),
  -- Turkish
  ('siktir', 'Turkish'), ('orospu', 'Turkish'), ('piç', 'Turkish'),
  -- Arabic
  ('شرموطة', 'Arabic'), ('كس امك', 'Arabic');
