import { ageFrom, schoolDomain, suffixOptions } from "./accountHelpers";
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
export const accountFieldOrder = ["firstName", "middleName", "lastName", "suffix", "lrn", "employeeId", "advisory", "position", "birthdate", "sex", "username", "emailName", "gmail", "contactNumber", "guardianName", "guardianContact", "address"];

// How old a student or a teacher can be. A birthdate outside this is almost
// always a typo or the wrong year picked. Students have a minimum only: an
// older student (a returning learner) is fine.
export const ageLimits = { Student: [10, 100], Teacher: [18, 100], Admin: [18, 100], "Super Admin": [18, 100] };

// The administrator roles the form offers the Super Admin: an Admin, or a
// Super Admin (an administrator who is also a System Owner). Both get a
// random temporary password instead of last name + ID.
export const isAdminRole = (role) => role === "Admin" || role === "Super Admin";

// What an administrator account is called (they have no name of their own):
// the position, or the username when there is none. The server does the same.
export const adminDisplayName = (user) => (user.position ?? "").trim().replace(/\s+/g, " ") || (user.username ?? "").trim();

// Every problem with the form, by field ({} when it can be saved).
export function accountErrors(user) {
  const errors = {};
  // Administrators are not asked for a name, a birthdate or sex: the account
  // is shown by its position, or its username.
  const admin = isAdminRole(user.role);
  const first = user.firstName.trim();
  const last = user.lastName.trim();
  const middle = (user.middleName ?? "").trim();
  if (!admin) {
    errors.firstName = first ? nameError(first) : "First name is required.";
    errors.lastName = last ? nameError(last) : "Last name is required.";
    // "No middle name (N/A)" ticked: nothing is stored and the field is fine
    // empty. Otherwise it has to be filled in.
    if (user.noMiddleName) {
      errors.middleName = "";
    } else {
      errors.middleName = middle ? nameError(middle) : "Enter a middle name or select N/A.";
    }
    // A suffix must be chosen, even if the choice is N/A, so the admin cannot
    // pass over it without looking.
    if (user.suffix === undefined || user.suffix === null) {
      errors.suffix = "Select a suffix or N/A.";
    } else if (user.suffix !== "" && !suffixOptions.includes(user.suffix)) {
      errors.suffix = "Select a suffix or N/A.";
    }
  }
  // Birthdate, with the age worked out from it (never typed in, never stored).
  const birthdate = (user.birthdate ?? "").trim();
  const age = ageFrom(birthdate);
  const [minAge, maxAge] = ageLimits[user.role] ?? ageLimits.Admin;
  if (admin) {
    // Nothing to check.
  } else if (!birthdate) {
    errors.birthdate = "Birthdate is required.";
  } else if (age === null) {
    errors.birthdate = "Invalid birthdate.";
  } else if (new Date(birthdate).getTime() > Date.now()) {
    errors.birthdate = "Birthdate cannot be in the future.";
  } else if (age > maxAge) {
    errors.birthdate = "Invalid birthdate.";
  } else if (age < minAge) {
    errors.birthdate = `Must be at least ${minAge} years old.`;
  }
  if (!admin && !["Male", "Female"].includes(user.sex ?? "")) errors.sex = "Select male or female.";
  // The personal Gmail an account is recovered with: the school's own domain
  // receives no mail, so this is the only address that can reach the person.
  // Optional for students and teachers (they add their own at login, after
  // linking the app); required for administrators.
  const gmail = (user.gmail ?? "").trim().toLowerCase();
  if (!gmail && admin) {
    errors.gmail = "Personal Gmail is required.";
  } else if (gmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gmail)) {
    errors.gmail = "Invalid email address.";
  } else if (gmail && !gmail.endsWith("@gmail.com")) {
    errors.gmail = "Must end in @gmail.com.";
  }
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
  // An administrator's position, optional ("ICT Coordinator").
  const position = (user.position ?? "").trim();
  if (admin && position.length > 80) errors.position = "Maximum 80 characters.";
  else if (admin && position && !/^[\p{L}\p{M}0-9 .,&()/-]+$/u.test(position)) errors.position = "Letters, numbers and . , & ( ) / - only.";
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

// A new account before anything is typed (Add account and Batch registration).
export const emptyAccount = {
  name: "",
  firstName: "",
  middleName: "",
  lastName: "",
  // undefined, not "": the suffix list opens on "Select suffix" so N/A has to
  // be chosen on purpose.
  suffix: undefined,
  noMiddleName: false,
  birthdate: "",
  sex: "",
  gmail: "",
  email: "",
  username: "",
  password: "",
  role: "Student",
  advisory: "",
  position: "",
  lrn: "",
  status: "Active",
  contactNumber: "",
  address: "",
  guardianName: "",
  guardianContact: "",
};

// A new account's form starts from this; an existing account is turned into it.
export function toAccountDraft(user) {
  const [emailName, domain = ""] = (user.email ?? "").split("@");
  return {
    ...user,
    firstName: user.firstName ?? "",
    middleName: user.middleName ?? "",
    lastName: user.lastName ?? "",
    // Saved with nothing means N/A was chosen, so the form shows it that way.
    noMiddleName: Boolean(user.dbId) && !(user.middleName ?? "").trim(),
    suffix: user.dbId ? user.suffix ?? "" : undefined,
    birthdate: user.birthdate ?? "",
    sex: user.sex ? `${user.sex.charAt(0).toUpperCase()}${user.sex.slice(1).toLowerCase()}` : "",
    gmail: user.gmail ?? "",
    username: user.username ?? "",
    emailName: emailName ?? "",
    // An older account with a non-school email: shown so the admin knows it changes.
    oldEmail: user.dbId && domain && domain.toLowerCase() !== schoolDomain ? user.email : "",
    lrn: (user.lrn ?? "").replace(/\D/g, "").slice(0, 12),
    employeeId: (user.employeeId ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20),
    position: user.position ?? "",
    // Set when the chosen advisory section's adviser is to be replaced.
    replaceAdviser: false,
    contactNumber: localMobile(user.contactNumber),
    guardianName: user.guardianName ?? "",
    guardianContact: localMobile(user.guardianContact),
    address: user.address ?? "",
  };
}
