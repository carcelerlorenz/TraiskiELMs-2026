// Helpers for the admin's account screens: temporary passwords and the
// username/email TraiSki suggests from a person's name (the same rules the
// Excel import and the server use: juan.delacruz@srtvhs.edu.ph).

export const schoolDomain = "srtvhs.edu.ph";

// Temporary passwords follow the password rule (utils/passwordRules.js).
export { temporaryPassword } from "./passwordRules";

// "Ma. Niña Dela Cruz" -> "maninadelacruz"
const usernamePart = (text) =>
  String(text ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

// first.last, never with a number added: when another account already uses
// it, the form says so and the admin edits it (e.g. juan.m.delacruz).
export function suggestUsername(firstName, lastName) {
  const username = `${usernamePart(firstName)}.${usernamePart(lastName)}`.slice(0, 30);
  return username.length < 3 ? "" : username;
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
