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

// Work the To-do can still count: the seeded assignments are all past their
// deadline, and the To-do leaves those to the teacher, so a test that needs
// pending work posts its own. Returns the ids to delete afterwards.
export async function addOpenAssignments(db, className, titles, daysAhead = 7) {
    const [[template]] = await db.query(
        `SELECT a.subject_id, a.class_id, a.created_by, a.grading_period
         FROM assignments a JOIN classes c ON c.class_id = a.class_id
         WHERE c.name = ? AND a.status = 'visible' LIMIT 1`,
        [className]
    );
    if (!template) throw new Error(`no assignment to copy in ${className}`);
    const ids = [];
    for (const title of titles) {
        const [made] = await db.query(
            `INSERT INTO assignments (subject_id, class_id, created_by, title, description, due_date, max_points, grading_period, submission_type)
             VALUES (?, ?, ?, ?, 'Posted by a browser test.', NOW() + INTERVAL ? DAY, 20, ?, 'text')`,
            [template.subject_id, template.class_id, template.created_by, title, daysAhead, template.grading_period]
        );
        ids.push(made.insertId);
    }
    return ids;
}

export async function removeAssignments(db, ids) {
    if (!ids?.length) return;
    await db.query("DELETE FROM submissions WHERE assignment_id IN (?)", [ids]);
    await db.query("DELETE FROM assignments WHERE assignment_id IN (?)", [ids]);
}

// Restoring anything archived asks for the admin's 6-digit restore PIN
// (backend utils/restorePin.js). Test admins get this one; restore-pin.e2e.mjs
// tests creating, entering and locking it.
export const testRestorePin = "482916";
export async function giveRestorePins(db, bcrypt) {
  const hash = await bcrypt.hash(testRestorePin, 10);
  await db.query(
    `UPDATE user_profiles p JOIN users u ON u.user_id = p.user_id
     SET p.restore_pin_hash = ?, p.restore_pin_set_at = NOW(), p.restore_pin_failures = 0, p.restore_pin_locked_until = NULL
     WHERE u.username LIKE 'zz.audit.%' AND u.role = 'admin'`,
    [hash]
  );
}

// The restore window: type the PIN and press Restore.
export async function restoreWithPin(page) {
  const dialog = page.getByRole("dialog");
  await dialog.locator("#restore-pin").fill(testRestorePin);
  await dialog.getByRole("button", { name: "Restore", exact: true }).click();
}
