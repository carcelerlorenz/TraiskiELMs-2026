import { schoolDomain } from "./accountHelpers";
import { localMobile, meetsPhoneRule } from "./phone";

// The admin's add/edit account form (pages/admin/AccountForm.jsx): checks and the starting values.
// The server checks the same things (backend/src/controllers/user.controller.js).

// Letters only (ñ and accents too), words separated by one space:
// "Dela Cruz", "Ma Clara". No numbers, periods, hyphens or other symbols.
const namePattern = /^\p{L}[\p{L}\p{M}]*(?: \p{L}[\p{L}\p{M}]*)*$/u;

// Letters without accents, lower case, for the made-up-name checks.
const plainLetters = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// A name problem, or "". Besides the characters above, it refuses names that
// are not real, like "ssssss": the same letter 3 times in a row, or a word of
// 4 or more letters with no vowel (short ones like "Ng" are real surnames).
export const nameError = (value, max = 50) => {
  if (value.length > max) return `Maximum ${max} characters.`;
  if (!namePattern.test(value)) return "Letters only.";
  const plain = plainLetters(value);
  if (/(\p{L})\1\1/u.test(plain)) return "Invalid name.";
  if (plain.split(/\s+/).some((word) => word.length >= 4 && !/[aeiouy]/.test(word))) return "Invalid name.";
  return "";
};

// While typing (or pasting) a name: only letters (ñ and accents too) and
// single spaces between words stay; numbers, symbols, a leading space and a
// second space in a row never appear.
export const nameCharactersOnly = (value) =>
  value.replace(/[^\p{L}\p{M} ]/gu, "").replace(/ {2,}/g, " ").replace(/^ /, "");

// "  juan   dela cruz " -> "Juan Dela Cruz". Only first letters are raised,
// so "McDonald" stays as typed.
export const tidyName = (value) =>
  value.trim().replace(/\s+/g, " ").replace(/(^|\s)(\p{Ll})/gu, (match, before, letter) => before + letter.toUpperCase());

// A student's or teacher's first temporary password, as the server makes it:
// last name (letters only, no spaces or accents, first letter capital) and
// LRN or Employee ID. "Dela Cruz" + 136512090001 -> "Delacruz136512090001".
export function personalTemporaryPassword(lastName, number) {
  const letters = String(lastName ?? "").normalize("NFD").replace(/[^A-Za-z]/g, "").toLowerCase();
  return `${letters.charAt(0).toUpperCase()}${letters.slice(1)}${String(number ?? "").toUpperCase()}`;
}

const phoneError = (digits, label) => (!digits ? `${label} is required.` : !meetsPhoneRule(digits) ? "Invalid mobile number." : "");

// The form's fields from top to bottom: the first one with a problem gets the focus.
export const accountFieldOrder = ["firstName", "lastName", "lrn", "employeeId", "advisory", "username", "emailName", "contactNumber", "guardianName", "guardianContact", "address"];

// Every problem with the form, by field ({} when it can be saved).
export function accountErrors(user) {
  const errors = {};
  const first = user.firstName.trim();
  const last = user.lastName.trim();
  errors.firstName = first ? nameError(first) : "First name is required.";
  errors.lastName = last ? nameError(last) : "Last name is required.";
  if (!/^[A-Za-z0-9._-]{3,30}$/.test(user.username.trim())) errors.username = user.username.trim() ? "Invalid username." : "Username is required.";
  if (!/^[A-Za-z0-9._-]+$/.test(user.emailName.trim())) errors.emailName = user.emailName.trim() ? "Invalid email address." : "School email is required.";
  // A new student needs an LRN, a new teacher an Employee ID (their temporary
  // password is built from it); older accounts may have none yet.
  if (user.role === "Student") {
    if (!user.lrn) errors.lrn = user.dbId ? "" : "LRN is required.";
    else if (user.lrn.length !== 12) errors.lrn = "LRN must be 12 digits.";
  }
  if (user.role === "Teacher") {
    const employeeId = user.employeeId ?? "";
    if (!employeeId) errors.employeeId = user.dbId ? "" : "Employee ID is required.";
    else if (!/^[A-Z0-9]{4,20}$/.test(employeeId)) errors.employeeId = "Employee ID: 4 to 20 letters and numbers.";
  }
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
    employeeId: (user.employeeId ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20),
    contactNumber: localMobile(user.contactNumber),
    guardianName: user.guardianName ?? "",
    guardianContact: localMobile(user.guardianContact),
    address: user.address ?? "",
  };
}
