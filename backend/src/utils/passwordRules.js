import crypto from "crypto";

// Password rule for every password a person chooses (first sign-in, Change
// password, "Can't access your account?", and passwords the admin types):
// at least 8 characters with a capital letter, a small letter, a number and
// a special character. The same list is in frontend/src/utils/passwordRules.js.
// Easy words that make a password guessable; refused anywhere in a new password.
const commonWords = ["password", "12345", "qwerty", "srtvhs", "traiski", "admin", "abc123", "iloveyou", "letmein"];

// The Super Admin (System Owner) and admins log in without a code
// (SUPERADMIN_REQUIRE_OTP, ADMIN_REQUIRE_OTP), so their passwords must be
// longer.
export const ownerMinLength = 12;
// The shortest password allowed for this account: { role, is_owner }.
export const minLengthFor = (account) => (account?.is_owner || account?.role === "admin" ? ownerMinLength : 8);

export const passwordRules = rulesFor(8);
export function rulesFor(minLength) {
    return [
    [`at least ${minLength} characters`, (value) => value.length >= minLength],
    ["a capital letter", (value) => /[A-Z]/.test(value)],
    ["a small letter", (value) => /[a-z]/.test(value)],
    ["a number", (value) => /\d/.test(value)],
    ["a special character (like ! @ # ?)", (value) => /[^A-Za-z0-9\s]/.test(value)],
    ["no easy word (like password, 12345, admin or the school's name)", (value) => !commonWords.some((word) => value.toLowerCase().includes(word))],
    ];
}

// The message to show, or "" when the password is fine.
// minLength: minLengthFor(account) (12 for the Super Admin and admins).
export function passwordProblem(password, { minLength = 8 } = {}) {
    const value = String(password ?? "");
    if (value.length > 128) return "Password: maximum 128 characters.";
    if (value !== value.trim()) return "Password cannot start or end with a space.";
    const missing = rulesFor(minLength).filter(([, test]) => !test(value)).map(([label]) => label);
    if (!missing.length) return "";
    const list = missing.length === 1 ? missing[0] : `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}`;
    return `Password requires ${list}.`;
}

// A student's or teacher's first temporary password: the last name (letters
// only, no spaces or accents, first letter capital) and their LRN or Employee
// ID: "Dela Cruz" + 136512090001 -> "Delacruz136512090001". Easy to hand out,
// so it must be changed at first login and stops working after
// temporaryPasswordDays days unused (auth.controller.js).
export const temporaryPasswordDays = 7;
export function personalTemporaryPassword(lastName, number) {
    const letters = String(lastName ?? "").normalize("NFD").replace(/[^A-Za-z]/g, "").toLowerCase();
    return `${letters.charAt(0).toUpperCase()}${letters.slice(1)}${String(number ?? "").toUpperCase()}`;
}

// The temporary password an admin hands out when resetting: the person's own
// name, "Maria" + "Santos" -> "Maria.Santos". Easy to read out over a counter,
// and like the first-login password above it does not have to pass the rule
// (it is handed over in person and must be changed at the next login). A name
// too short to be a password is filled out with the account's LRN or employee
// id. Accents are dropped and anything that is not a letter is left out.
export function nameTemporaryPassword(firstName, lastName, number = "") {
    const part = (value) => {
        const letters = String(value ?? "").normalize("NFD").replace(/[^A-Za-z]/g, "").toLowerCase();
        return letters ? `${letters.charAt(0).toUpperCase()}${letters.slice(1)}` : "";
    };
    const name = [part(firstName), part(lastName)].filter(Boolean).join(".");
    if (!name) return "";
    const digits = String(number ?? "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    // Short names (say "Jo.Yu") are padded so the password is never tiny.
    return name.length >= 8 ? name : `${name}${digits}`.slice(0, 40) || name;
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
