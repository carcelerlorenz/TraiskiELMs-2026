import "dotenv/config";

// The Super Admin (System Owner) and admins log in with the password alone:
// no authenticator app to link, no login code, no "Set up later". Students
// and teachers follow OTP_CHANNEL. SUPERADMIN_REQUIRE_OTP=true and
// ADMIN_REQUIRE_OTP=true in .env (default false) put them under OTP_CHANNEL
// too. Always decided on the server from the account's role.
const envTrue = (name) => String(process.env[name] ?? "false").trim().toLowerCase() === "true";
export const superAdminRequiresCode = envTrue("SUPERADMIN_REQUIRE_OTP");
export const adminRequiresCode = envTrue("ADMIN_REQUIRE_OTP");

export const passwordOnly = (role, isOwner) => role === "admin" && !(isOwner ? superAdminRequiresCode : adminRequiresCode);
