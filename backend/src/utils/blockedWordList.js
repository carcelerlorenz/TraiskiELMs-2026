// The built-in list of inappropriate words, checked together with the words
// admins add in Peer Moderation (table blocked_words). Add a word here to
// block it everywhere people write (Peer Learning, comments, messages, notes).
// How an entry is written (see utils/profanity.js):
//   word      the word, its look-alike spellings (sh1t), repeats (shiiit) and
//             separated letters (s.h.i.t); Filipino words of 7+ letters also
//             near misspellings (1 letter off; 2 for 9+ letters). English has
//             no near-miss check: "bigger" or "maggot" must not count.
//   word*     also every word that starts with it (tangina* -> tanginamo)
// Keep entries in lower case. Slurs are listed so they can be blocked; they
// are never shown to anyone.

export const builtInBlockedWords = {
    English: [
        "fuck*", "fucker", "fucking", "motherfucker", "shit*", "bullshit", "bitch*", "bastard", "asshole", "dickhead",
        "cunt", "whore", "slut", "nigger", "nigga", "faggot", "retard", "dumbass", "jackass", "pussy",
    ],
    Filipino: [
        "putangina*", "putang ina", "putanginamo", "tangina*", "tang ina", "tanginamo", "tangna*", "tangnea", "putangena",
        "puta", "gago", "gaga", "ulol", "olol", "tarantado", "tarantada", "punyeta", "pakyu", "pakshet",
        "bobo", "tanga", "inutil", "hayop ka", "kupal", "pokpok", "hindot", "kantot*", "burat", "bayag",
        "ungas", "siraulo", "hinayupak", "yawa", "piste",
    ],
};

// Normal words that look like a blocked word or a near misspelling of one.
// They are never blocked.
export const safeWords = [
    "putahe", "putaheng", "putahi", "pakikipagtulungan", "tulungan", "tangan", "tangang", "tandang", "tanda", "tangke",
    "bayan", "bayani", "uloy", "gagawa", "gagawin", "gagamitin",
    "bobot", "tangkad", "tanggap", "tanggapin", "pusa", "puto", "putol", "assess", "assessment", "class", "classic",
    "passage", "assignment", "assist", "shitake", "scunthorpe", "cocktail", "analysis", "therapist",
];
