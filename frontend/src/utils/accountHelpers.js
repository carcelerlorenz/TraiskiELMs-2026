// Helpers for the admin's account screens: temporary passwords and the
// username/email TraiSki suggests from a person's name (the same rules the
// Excel import and the server use: juan.delacruz@srtvhs.edu.ph).

export const schoolDomain = "srtvhs.edu.ph";

// Temporary passwords follow the password rule (utils/passwordRules.js).
export { nameTemporaryPassword, temporaryPassword } from "./passwordRules";

// "Ma. Niña Dela Cruz" -> "maninadelacruz"
const usernamePart = (text) =>
  String(text ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

// first.last, never with a number added: when another account already uses
// it, the form says so and the admin edits it (e.g. juan.m.delacruz).
// A middle name and a suffix are left out, N/A or not.
export function suggestUsername(firstName, lastName) {
  const username = `${usernamePart(firstName)}.${usernamePart(lastName)}`.slice(0, 30);
  return username.length < 3 ? "" : username;
}

// The suffixes an account may carry. "" is N/A: nothing is stored and nothing
// is shown.
export const suffixOptions = ["Jr.", "Sr.", "II", "III", "IV", "V"];

// A person's name as the app prints it. N/A parts are skipped, so an account
// with neither reads "Juan Dela Cruz" and one with both reads
// "Juan Santos Dela Cruz Jr.". `initial` shortens the middle name where space
// is tight: "Juan S. Dela Cruz Jr.".
export function fullName({ firstName, middleName, lastName, suffix } = {}, { initial = false } = {}) {
  const middle = String(middleName ?? "").trim();
  const shown = initial && middle ? `${middle.charAt(0).toUpperCase()}.` : middle;
  return [firstName, shown, lastName, suffix]
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .join(" ");
}

// Age from a birthdate, worked out when it is shown so it never goes stale.
export function ageFrom(birthdate) {
  if (!birthdate) return null;
  const born = new Date(birthdate);
  if (Number.isNaN(born.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - born.getFullYear();
  const beforeBirthday = now.getMonth() < born.getMonth()
    || (now.getMonth() === born.getMonth() && now.getDate() < born.getDate());
  if (beforeBirthday) age -= 1;
  return age < 0 || age > 150 ? null : age;
}

// Copies text; falls back to selecting nothing when the browser refuses.
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
