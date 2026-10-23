import crypto from "crypto";

// Password rule for every password a person chooses (first sign-in, Change
// password, "Can't access your account?", and passwords the admin types):
// at least 8 characters with a capital letter, a small letter, a number and
// a special character. The same list is in frontend/src/utils/passwordRules.js.
// Easy words that make a password guessable; refused anywhere in a new password.
const commonWords = ["password", "12345", "qwerty", "srtvhs", "traiski", "admin", "abc123", "iloveyou", "letmein"];

export const passwordRules = [
    ["at least 8 characters", (value) => value.length >= 8],
    ["a capital letter", (value) => /[A-Z]/.test(value)],
    ["a small letter", (value) => /[a-z]/.test(value)],
    ["a number", (value) => /\d/.test(value)],
    ["a special character (like ! @ # ?)", (value) => /[^A-Za-z0-9\s]/.test(value)],
    ["no easy word (like password, 12345, admin or the school's name)", (value) => !commonWords.some((word) => value.toLowerCase().includes(word))],
];

// The message to show, or "" when the password is fine.
export function passwordProblem(password) {
    const value = String(password ?? "");
    if (value.length > 128) return "The password must be 128 characters or fewer.";
    if (value !== value.trim()) return "The password cannot start or end with a space.";
    const missing = passwordRules.filter(([, test]) => !test(value)).map(([label]) => label);
    if (!missing.length) return "";
    const list = missing.length === 1 ? missing[0] : `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}`;
    return `The password needs ${list}.`;
}

// Temporary passwords the admin hands out: 10 characters that pass the rule,
// without look-alikes (0/O, 1/l/I) so they can be read aloud or copied by hand.
const groups = ["ABCDEFGHJKMNPQRSTUVWXYZ", "abcdefghjkmnpqrstuvwxyz", "23456789", "@#!?"];
export function temporaryPassword(length = 10) {
    const all = groups.join("");
    const chars = groups.map((group) => group[crypto.randomInt(group.length)]);
    while (chars.length < length) chars.push(all[crypto.randomInt(all.length)]);
    for (let index = chars.length - 1; index > 0; index -= 1) {
        const swap = crypto.randomInt(index + 1);
        [chars[index], chars[swap]] = [chars[swap], chars[index]];
    }
    return chars.join("");
}
