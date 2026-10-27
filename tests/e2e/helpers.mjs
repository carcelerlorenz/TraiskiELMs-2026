// Shared by the browser tests.

// Test accounts (usernames starting with zz.audit.) have agreed to the current
// Privacy Notice, so the tests go straight to what they check;
// consent.e2e.mjs tests the agreement step itself.
export async function agreeToPrivacy(db) {
    const info = await fetch("http://localhost:4000/api/auth/privacy").then((response) => response.json());
    await db.query(
        `UPDATE user_profiles p JOIN users u ON u.user_id = p.user_id
         SET p.privacy_version = ?, p.privacy_accepted_at = NOW()
         WHERE u.username LIKE 'zz.audit.%' AND (p.privacy_version IS NULL OR p.privacy_version <> ?)`,
        [info.data.version, info.data.version]
    );
}
