// Password rule for every password a person chooses: at least 8 characters
// with a capital letter, a small letter, a number and a special character.
// The server checks the same list (backend/src/utils/passwordRules.js).
// Easy words that make a password guessable; refused anywhere in a new password.
const commonWords = ["password", "12345", "qwerty", "srtvhs", "traiski", "admin", "abc123", "iloveyou", "letmein"];

// The Super Admin (System Owner) logs in without a code, so their password
// must be longer (the server checks it too).
export const ownerMinLength = 12;

export const rulesFor = (minLength = 8) => [
  [`At least ${minLength} characters`, (value) => value.length >= minLength],
  ["A capital letter (A-Z)", (value) => /[A-Z]/.test(value)],
  ["A small letter (a-z)", (value) => /[a-z]/.test(value)],
  ["A number (0-9)", (value) => /\d/.test(value)],
  ["A special character (like ! @ # ?)", (value) => /[^A-Za-z0-9\s]/.test(value)],
  ["No easy word (password, 12345, admin, the school's name)", (value) => value.length > 0 && !commonWords.some((word) => value.toLowerCase().includes(word))],
];
export const passwordRules = rulesFor(8);

// (Also no space at the start or end, which copying often adds by mistake.)
export const meetsPasswordRules = (value, minLength = 8) => value === value.trim() && rulesFor(minLength).every(([, test]) => test(value));


// How hard the password is to guess, for the meter under the field:
// weak (2 or fewer rules met), medium (some rules missing, or all met but
// short or built on a common word), strong (all rules, 12+ characters).
// { level, hint } or null while empty.
export function passwordStrength(value, minLength = 8) {
  if (!value) return null;
  const rules = rulesFor(minLength);
  const met = rules.filter(([, test]) => test(value)).length;
  if (met <= 2) return { level: "weak", hint: "Must contain:" };
  if (met < rules.length) return { level: "medium", hint: "Must contain:" };
  if (value.length < 12) return { level: "medium", hint: "Use 12 or more characters to make it strong." };
  return { level: "strong", hint: "" };
}

export const passwordRuleMessage =
  "Use at least 8 characters with a capital letter, a small letter, a number and a special character (like ! @ # ?), and no easy word like \"password\" or the school's name.";

// Temporary passwords the admin hands out: 10 characters that pass the rule,
// without look-alikes (0/O, 1/l/I) so they can be read aloud or copied by hand.
// The temporary password an admin hands out when resetting: the person's own
// name, "Maria" + "Santos" -> "Maria.Santos". The same rule as the server's
// (backend/src/utils/passwordRules.js), so the page shows exactly what the
// server will save.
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

const groups = ["ABCDEFGHJKMNPQRSTUVWXYZ", "abcdefghjkmnpqrstuvwxyz", "23456789", "@#!?"];
const randomIndex = (size) => {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return value[0] % size;
};
export function temporaryPassword(length = 10) {
  const all = groups.join("");
  const chars = groups.map((group) => group[randomIndex(group.length)]);
  while (chars.length < length) chars.push(all[randomIndex(all.length)]);
  for (let index = chars.length - 1; index > 0; index -= 1) {
    const swap = randomIndex(index + 1);
    [chars[index], chars[swap]] = [chars[swap], chars[index]];
  }
  return chars.join("");
}
