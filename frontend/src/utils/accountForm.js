import { schoolDomain } from "./accountHelpers";
import { localMobile, meetsPhoneRule } from "./phone";

// The admin's add/edit account form (pages/admin/AccountForm.jsx): checks and the starting values.
// The server checks the same things (backend/src/controllers/user.controller.js).

// Letters (ñ and accents too), spaces, hyphens, periods and apostrophes,
// starting with a letter: "Ma. Clara", "Dela Cruz", "Santo-Tomas", "O'Neil".
const namePattern = /^\p{L}[\p{L}\p{M} .'-]*$/u;

// Letters without accents, lower case, for the made-up-name checks.
const plainLetters = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// A name problem, or "". Besides the characters above, it refuses names that
// are not real, like "ssssss": the same letter 3 times in a row, or a word of
// 4 or more letters with no vowel (short ones like "Ng" are real surnames).
export const nameError = (value, max = 50) => {
  if (value.length > max) return `Maximum ${max} characters.`;
  if (!namePattern.test(value)) return "Invalid name.";
  const plain = plainLetters(value);
  if (/(\p{L})\1\1/u.test(plain)) return "Invalid name.";
  if (plain.split(/[\s.'-]+/).some((word) => word.length >= 4 && !/[aeiouy]/.test(word))) return "Invalid name.";
  return "";
};

// While typing (or pasting) a name: only letters (ñ and accents too), spaces,
// hyphens, periods and apostrophes stay; numbers and symbols never appear.
export const nameCharactersOnly = (value) => value.replace(/[^\p{L}\p{M} .'-]/gu, "");

// "  juan   dela cruz " -> "Juan Dela Cruz"; "o'neil" -> "O'Neil". Only first
// letters are raised, so "McDonald" stays as typed.
export const tidyName = (value) =>
  value.trim().replace(/\s+/g, " ").replace(/(^|[\s.'-])(\p{Ll})/gu, (match, before, letter) => before + letter.toUpperCase());

const phoneError = (digits, label) => (!digits ? `${label} is required.` : !meetsPhoneRule(digits) ? "Invalid mobile number." : "");

// The form's fields from top to bottom: the first one with a problem gets the focus.
export const accountFieldOrder = ["firstName", "lastName", "lrn", "advisory", "username", "emailName", "contactNumber", "guardianName", "guardianContact", "address"];

// Every problem with the form, by field ({} when it can be saved).
export function accountErrors(user) {
  const errors = {};
  const first = user.firstName.trim();
  const last = user.lastName.trim();
  errors.firstName = first ? nameError(first) : "First name is required.";
  errors.lastName = last ? nameError(last) : "Last name is required.";
  if (!/^[A-Za-z0-9._-]{3,30}$/.test(user.username.trim())) errors.username = user.username.trim() ? "Invalid username." : "Username is required.";
  if (!/^[A-Za-z0-9._-]+$/.test(user.emailName.trim())) errors.emailName = user.emailName.trim() ? "Invalid email address." : "School email is required.";
  if (user.role === "Student" && user.lrn && user.lrn.length !== 12) errors.lrn = "LRN must be 12 digits.";
  if ((user.advisory ?? "").length > 60) errors.advisory = "Maximum 60 characters.";
  // Contact details are required: every account's mobile number, and for a
  // student also the guardian and home address.
  errors.contactNumber = phoneError(user.contactNumber, "Mobile number");
  if (user.role === "Student") {
    errors.guardianContact = phoneError(user.guardianContact, "Guardian's mobile number");
    const guardian = user.guardianName.trim();
    errors.guardianName = guardian ? nameError(guardian, 100) : "Guardian's name is required.";
    if (!user.address.trim()) errors.address = "Home address is required.";
  }
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

// A new account's form starts from this; an existing account is turned into it.
export function toAccountDraft(user) {
  const [emailName, domain = ""] = (user.email ?? "").split("@");
  return {
    ...user,
    firstName: user.firstName ?? "",
    lastName: user.lastName ?? "",
    username: user.username ?? "",
    emailName: emailName ?? "",
    // An older account with a non-school email: shown so the admin knows it changes.
    oldEmail: user.dbId && domain && domain.toLowerCase() !== schoolDomain ? user.email : "",
    lrn: (user.lrn ?? "").replace(/\D/g, "").slice(0, 12),
    contactNumber: localMobile(user.contactNumber),
    guardianName: user.guardianName ?? "",
    guardianContact: localMobile(user.guardianContact),
    address: user.address ?? "",
  };
}
