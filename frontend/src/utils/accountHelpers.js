// Helpers for the admin's account screens: temporary passwords and the
// username/email TraiSki suggests from a person's name (the same rules the
// Excel import and the server use: juan.delacruz@srtvhs.edu.ph).

export const schoolDomain = "srtvhs.edu.ph";

// Temporary passwords follow the password rule (utils/passwordRules.js).
export { temporaryPassword } from "./passwordRules";

// "Ma. Niña Dela Cruz" -> "maninadelacruz"
const usernamePart = (text) =>
  String(text ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

// first.last, with 2, 3... added when another account already uses it.
export function suggestUsername(firstName, lastName, takenUsernames) {
  // Up to 27 letters, leaving room for a number (usernames are at most 30).
  const base = `${usernamePart(firstName)}.${usernamePart(lastName)}`.slice(0, 27);
  if (base.length < 3) return "";
  const taken = new Set([...takenUsernames].map((name) => String(name).toLowerCase()));
  let username = base;
  for (let n = 2; taken.has(username); n += 1) username = `${base}${n}`;
  return username;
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
