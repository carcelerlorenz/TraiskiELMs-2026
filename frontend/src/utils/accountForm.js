import { schoolDomain } from "./accountHelpers";
import { localMobile, meetsPhoneRule } from "./phone";

// The admin's add/edit account form (pages/admin/AccountForm.jsx): checks and the starting values.

// Letters (ñ and accents too), spaces, hyphens, periods and apostrophes.
export const notNameCharacters = /[^\p{L}\p{M} .'-]/gu;
const namePattern = /^\p{L}[\p{L}\p{M} .'-]*$/u;

// Every problem with the form, by field ({} when it can be saved).
const nameError = (value) => {
  if (!namePattern.test(value)) return /[^\p{L}\p{M} .'-]/u.test(value) ? "Remove numbers and symbols (letters only)." : "Start with a letter.";
  return "";
};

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
  if (user.role === "Student") {
    if (!meetsPhoneRule(user.contactNumber)) errors.contactNumber = "10 digits starting with 9, like 917 123 4567.";
    if (!meetsPhoneRule(user.guardianContact)) errors.guardianContact = "10 digits starting with 9, like 917 123 4567.";
    if (user.guardianName.trim() && nameError(user.guardianName.trim())) errors.guardianName = nameError(user.guardianName.trim());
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
    guardianName: user.guardianName ?? "",
    guardianContact: localMobile(user.guardianContact),
    address: user.address ?? "",
  };
}
