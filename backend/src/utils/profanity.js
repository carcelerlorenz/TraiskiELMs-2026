import pool from "../config/database.js";
import { builtInBlockedWords, safeWords } from "./blockedWordList.js";
import { logActivity } from "./activityLog.js";
import { checkWithApis } from "./profanityApis.js";

// Inappropriate words: the built-in list (utils/blockedWordList.js) and the
// words admins add (table blocked_words; see migrations/010_blocked_words.sql
// for how a word is written). New text that contains one is refused
// (rejectInappropriate); older text is shown with the word as "****".

// Look-alike symbols people use to dodge a filter.
const lookAlikes = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s" };
const englishSuffix = "(?:s|es|ed|er|ers|ing|in|y|ies)?";
const notWordChar = "(?<![\\p{L}\\p{N}])";
const endOfWord = "(?![\\p{L}\\p{N}])";

// One character, compared without case or accents. Always returns one UTF-16
// unit so a match in the compared text lines up with the original text.
function plainChar(char) {
    const lower = char.toLowerCase();
    if (lower.length !== 1) return char;
    if (lookAlikes[lower]) return lookAlikes[lower];
    const base = lower.normalize("NFD").replace(/[̀-ͯ]/g, "");
    return base.length === 1 ? base : lower;
}

export const plainText = (text) => Array.from({ length: text.length }, (_, i) => plainChar(text[i])).join("");

const escape = (char) => char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// "shit" -> letters may repeat (shiiit), be split by . - _ ~ (s.h.i.t) or,
// after the first, be a * (sh*t). Also matches it spelled out "s h i t".
// With anyVowel, a vowel after the first letter may be any vowel
// (putangina -> putangena, potangena).
function wordPattern(word, anyVowel = false) {
    const letters = [...word];
    const one = (letter) => (anyVowel && /[aeiou]/.test(letter) ? "[aeiou]" : escape(letter));
    const compact = letters
        .map((letter, i) => (i === 0 ? `${escape(letter)}+` : `(?:${one(letter)}+|\\*)`))
        .join("[._\\-~]?");
    if (letters.length < 3) return compact;
    return `(?:${compact}|${letters.map(escape).join(" ")})`;
}

function entryPattern(entry, language) {
    const raw = plainText(entry.trim());
    if (!/[a-z]/.test(raw)) return escape(raw); // No spaces between words in this script.

    const anyStart = raw.startsWith("*");
    const anyEnd = raw.endsWith("*");
    const words = raw.replace(/^\*|\*$/g, "").split(/[\s-]+/).filter(Boolean);
    if (!words.length) return null;

    // Long Filipino words are often typed with other vowels; short ones are
    // not, so they keep exact vowels ("tinginan" must stay readable).
    const body = words.map((word) => wordPattern(word, language === "Filipino" && word.length >= 8)).join("[\\s._\\-]+");
    const before = anyStart ? `${notWordChar}[\\p{L}\\p{N}]*` : notWordChar;
    const after = anyEnd ? "[\\p{L}\\p{N}]*" : language === "English" ? englishSuffix : "";
    return `${before}${body}${after}${endOfWord}`;
}

export function buildMatcher(rows) {
    const patterns = rows
        .slice()
        .sort((a, b) => b.word.length - a.word.length)
        .map((row) => entryPattern(row.word, row.language))
        .filter(Boolean);
    return patterns.length ? new RegExp(patterns.map((p) => `(?:${p})`).join("|"), "gu") : null;
}

const builtInRows = Object.entries(builtInBlockedWords).flatMap(([language, words]) => words.map((word) => ({ word, language })));

// Near misspellings of Filipino words (7+ letters): "tangnea", "putangena".
// Repeated letters count once ("putaaaa" -> "puta").
const collapse = (word) => word.replace(/(\p{L})\1+/gu, "$1");
const safe = new Set(safeWords.map((word) => collapse(plainText(word))));
function distance(a, b, limit) {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
        const row = [i];
        for (let j = 1; j <= b.length; j += 1) {
            row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        if (Math.min(...row) > limit) return limit + 1;
        previous = row;
    }
    return previous[b.length];
}
export function buildNearMisses(rows) {
    return rows
        .filter((row) => row.language === "Filipino" && !/[\s*]/.test(row.word.trim()))
        .map((row) => collapse(plainText(row.word.trim())))
        .filter((word) => word.length >= 7)
        .map((word) => ({ word, limit: word.length >= 9 ? 2 : 1 }));
}
function nearMiss(nearMisses, text) {
    const words = plainText(text).split(/[^\p{L}]+/u).map(collapse).filter((word) => word.length >= 6 && !safe.has(word));
    return words.some((word) => nearMisses.some((entry) => distance(word, entry.word, entry.limit) <= entry.limit));
}

// Whether the text has an inappropriate word (for tests and the check below).
export function containsBlocked(regex, nearMisses, text) {
    if (!text) return false;
    if (regex) {
        for (const match of plainText(text).matchAll(regex)) {
            if (!safe.has(collapse(match[0].replace(/[^\p{L}]/gu, "")))) return true;
        }
    }
    return nearMiss(nearMisses, text);
}

let cached = null;

async function matcher() {
    if (cached) return cached;
    try {
        const [rows] = await pool.query("SELECT word, language FROM blocked_words");
        const all = [...builtInRows, ...rows];
        cached = { regex: buildMatcher(all), nearMisses: buildNearMisses(all) };
    } catch (error) {
        // The built-in list still works if the table cannot be read; try again next time.
        console.error("Blocked words error:", error.message);
        return { regex: buildMatcher(builtInRows), nearMisses: buildNearMisses(builtInRows) };
    }
    return cached;
}

// Call after the admin changes the list.
export function clearBlockedWords() {
    cached = null;
}

// Replaces every blocked word in the text with one "*" per character.
export function maskWith(regex, text) {
    if (!regex || !text) return { text, filtered: false };
    const chars = [...text.split("")];
    let filtered = false;
    for (const match of plainText(text).matchAll(regex)) {
        filtered = true;
        for (let i = match.index; i < match.index + match[0].length; i += 1) {
            if (!/\s/.test(chars[i])) chars[i] = "*";
        }
    }
    return { text: filtered ? chars.join("") : text, filtered };
}

export async function maskBlockedWords(text) {
    return maskWith((await matcher()).regex, text);
}

// Masks the given fields of each row in place (used when reading old posts).
export async function maskRows(rows, fields) {
    const { regex } = await matcher();
    if (!regex) return rows;
    for (const row of rows) {
        for (const field of fields) {
            if (typeof row[field] === "string") row[field] = maskWith(regex, row[field]).text;
        }
    }
    return rows;
}

export const inappropriateMessage = "Message contains inappropriate language.";
// The outside services (utils/profanityApis.js) are off unless PROFANITY_APIS
// is on. While they are on, text they could not check is not saved: a service
// that failed is not proof that the text is clean.
export const moderationUnavailableMessage = "Cannot check the message right now. Try again.";

export async function hasInappropriate(...texts) {
    const { regex, nearMisses } = await matcher();
    return texts.some((text) => containsBlocked(regex, nearMisses, typeof text === "string" ? text : ""));
}

// The word list first; only text it allows costs an API request.
// -> null when the text may be saved, otherwise the message to show.
export async function moderationProblem(...texts) {
    if (await hasInappropriate(...texts)) return inappropriateMessage;
    const verdict = await checkWithApis(texts);
    if (verdict.blocked) return inappropriateMessage;
    return verdict.unavailable ? moderationUnavailableMessage : null;
}

// Refuses new text with an inappropriate word: answers 400 without saying
// which word, and logs the attempt (who, when, where) for the admins in
// Reports & Logs. Text the moderation services could not check is refused
// too, with 503 and no log: nobody did anything wrong. Returns true when it
// answered. `where`: e.g. "Peer Learning post".
export async function rejectInappropriate(req, res, where, ...texts) {
    const problem = await moderationProblem(...texts);
    if (!problem) return false;
    if (problem === moderationUnavailableMessage) {
        res.status(503).json({ success: false, code: "MODERATION_UNAVAILABLE", message: problem });
        return true;
    }
    await logActivity(req, "Blocked inappropriate language", where, "Moderation").catch(() => {});
    res.status(400).json({ success: false, code: "INAPPROPRIATE", message: inappropriateMessage });
    return true;
}
