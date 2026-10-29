// The Super Admin (System Owner) is invisible to everyone else: other admins,
// teachers and students never see the account, its name or its logins.
// Where the Super Admin did something others need to see (an announcement,
// an account created), it reads "System".

// A person's name in a query, for the users row `alias` (may be a LEFT JOIN).
// showOwner: the viewer is the Super Admin, who sees real names.
export const personName = (alias, showOwner) => {
    // The full name: middle name and suffix when the account has them
    // (CONCAT_WS skips the NULLs an account without them keeps).
    const name = `CONCAT_WS(' ', ${alias}.first_name, ${alias}.middle_name, ${alias}.last_name, ${alias}.suffix)`;
    return showOwner
        ? name
        : `IF(EXISTS (SELECT 1 FROM user_profiles op WHERE op.user_id = ${alias}.user_id AND op.is_owner = 1), 'System', ${name})`;
};
