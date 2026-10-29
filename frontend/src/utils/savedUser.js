// The signed-in user saved at login. Used to show the right name while the
// portal data is still loading (e.g. on a slow connection).
export function savedUser() {
  try {
    return JSON.parse(localStorage.getItem("user") ?? "null");
  } catch {
    return null;
  }
}

export function savedUserName() {
  const user = savedUser();
  return user ? `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() : "";
}

export function savedUserFirstName() {
  return savedUser()?.first_name?.trim() ?? "";
}

// The System Owner (super admin): the one admin who manages admin accounts.
export const savedUserIsOwner = () => Boolean(savedUser()?.isOwner);

// The Super Admin and admins log in with the password alone, so theirs needs
// 12 characters (the server checks the same).
export const savedUserMinPasswordLength = () =>
  savedUserIsOwner() || String(savedUser()?.role ?? "").toLowerCase() === "admin" ? 12 : 8;
