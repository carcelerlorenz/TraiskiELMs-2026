import { schoolDomain } from "./accountHelpers";
import { localMobile, meetsPhoneRule } from "./phone";

// The admin's add/edit account form (pages/admin/AccountForm.jsx): checks and the starting values.

// Letters (ñ and accents too), spaces, hyphens, periods and apostrophes.
export const notNameCharacters = /[^\p{L}\p{M} .'-]/gu;
const namePattern = /^\p{L}[\p{L}\p{M} .'-]*$/u;

// Letters without accents, lower case, for the made-up-name checks.
const plainLetters = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// A name problem, or "". Besides letters only, it refuses names that are not
// real, like "ssssss": the same letter 3 times in a row, or a word of 4 or
// more letters with no vowel (short ones like "Ng" are real surnames).
export const nameError = (value) => {
  if (!namePattern.test(value)) return /[^\p{L}\p{M} .'-]/u.test(value) ? "Remove numbers and symbols (letters only)." : "Start with a letter.";
  const plain = plainLetters(value);
  if (/(\p{L})\1\1/u.test(plain)) return "This doesn't look like a real name (the same letter 3 times in a row).";
  if (plain.split(/[\s.'-]+/).some((word) => word.length >= 4 && !/[aeiouy]/.test(word))) return "This doesn't look like a real name. Check the spelling.";
  return "";
};

const phoneError = (digits) => (!digits ? "Required." : !meetsPhoneRule(digits) ? "10 digits starting with 9, like 917 123 4567." : "");

// Every problem with the form, by field ({} when it can be saved).

export function accountErrors(user) {
  const errors = {};
  const first = user.firstName.trim();
  const last = user.lastName.trim();
  if (!first) errors.firstName = "Enter the first name.";
  else if (nameError(first)) errors.firstName = nameError(first);
  if (!last) errors.lastName = "Enter the last name.";
  else if (nameError(last)) errors.lastName = nameError(last);
  if (!/^[A-Za-z0-9._-]{3,100}$/.test(user.username.trim())) errors.username = "3 or more letters or numbers; dots, dashes and underscores are allowed, no spaces.";
  if (!/^[A-Za-z0-9._-]+$/.test(user.emailName.trim())) errors.emailName = "Letters, numbers, dots, dashes and underscores only.";
  if (user.role === "Student" && user.lrn && user.lrn.length !== 12) errors.lrn = `The LRN has 12 digits (${user.lrn.length} entered).`;
  // Contact details are required: every account's mobile number, and for a
  // student also the guardian and home address.
  if (phoneError(user.contactNumber)) errors.contactNumber = phoneError(user.contactNumber);
  if (user.codeEmail?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.codeEmail.trim())) errors.codeEmail = "Enter a valid email, like name@gmail.com.";
  if (user.role === "Student") {
    if (phoneError(user.guardianContact)) errors.guardianContact = phoneError(user.guardianContact);
    const guardian = user.guardianName.trim();
    if (!guardian) errors.guardianName = "Required.";
    else if (nameError(guardian)) errors.guardianName = nameError(guardian);
    if (!user.address.trim()) errors.address = "Required.";
  }
  return errors;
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
    codeEmail: user.codeEmail ?? "",
    guardianName: user.guardianName ?? "",
    guardianContact: localMobile(user.guardianContact),
    address: user.address ?? "",
  };
}
