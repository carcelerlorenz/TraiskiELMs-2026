// Archiving in Classes & Subjects: a class, a section (every active class with
// that name) or a subject (with its active classes). Nothing is deleted: the
// rows become inactive with who and when, and classes.archived_via records
// how, so a restore brings back exactly what was archived and nothing else.
// An inactive class is closed to teachers and students (the server checks
// c.status = 'active'); its grades and submissions stay saved.
// Each function takes a connection inside the caller's transaction and
// returns "" or a message for the admin.

// Announcements follow their class: archived (hidden from the history, kept)
// while it is inactive, back when it is active again.
async function syncAnnouncements(db) {
    await db.query("UPDATE announcements a JOIN classes c ON c.class_id = a.class_id SET a.archived_at = COALESCE(a.archived_at, NOW()) WHERE c.status = 'inactive'");
    await db.query("UPDATE announcements a JOIN classes c ON c.class_id = a.class_id SET a.archived_at = NULL WHERE c.status = 'active' AND a.archived_at IS NOT NULL");
}

const archiveClassesSql = `UPDATE classes SET status = 'inactive', archived_at = NOW(), archived_by = ?, archived_via = ?`;

export async function archiveClass(db, classId, userId) {
    const [result] = await db.query(`${archiveClassesSql} WHERE class_id = ? AND status = 'active'`, [userId, "class", classId]);
    await syncAnnouncements(db);
    return result.affectedRows ? "" : "Class already archived.";
}

export async function archiveSection(db, name, userId) {
    const [result] = await db.query(`${archiveClassesSql} WHERE name = ? AND status = 'active'`, [userId, "section", name]);
    await syncAnnouncements(db);
    return result.affectedRows ? "" : `${name} has no active classes.`;
}

export async function archiveSubject(db, subjectId, userId) {
    const [result] = await db.query(
        "UPDATE subjects SET status = 'inactive', archived_at = NOW(), archived_by = ? WHERE subject_id = ? AND status = 'active'",
        [userId, subjectId]
    );
    if (!result.affectedRows) return "Subject already archived.";
    await db.query(`${archiveClassesSql} WHERE subject_id = ? AND status = 'active'`, [userId, "subject", subjectId]);
    await syncAnnouncements(db);
    return "";
}

// A class can't come back next to an active class of the same section and subject.
async function duplicateOf(db, classIds) {
    const [rows] = await db.query(
        `SELECT c.name, s.subject_name FROM classes c
         JOIN subjects s ON s.subject_id = c.subject_id
         JOIN classes other ON other.subject_id = c.subject_id AND LOWER(TRIM(other.name)) = LOWER(TRIM(c.name))
              AND other.class_id <> c.class_id AND other.status = 'active'
         WHERE c.class_id IN (?) LIMIT 1`,
        [classIds]
    );
    return rows[0] ? `${rows[0].name} already has ${rows[0].subject_name}. Archive that class first.` : "";
}

const restoreClassesSql = "UPDATE classes SET status = 'active', archived_at = NULL, archived_by = NULL, archived_via = NULL WHERE class_id IN (?)";

export async function restoreClass(db, classId) {
    const [[row]] = await db.query(
        `SELECT c.class_id, c.archived_via, s.status AS subject_status FROM classes c
         JOIN subjects s ON s.subject_id = c.subject_id WHERE c.class_id = ? AND c.status = 'inactive'`,
        [classId]
    );
    if (!row || row.archived_via !== "class") return "Archived class not found.";
    if (row.subject_status !== "active") return "Its subject is archived. Restore the subject first.";
    const duplicate = await duplicateOf(db, [classId]);
    if (duplicate) return duplicate;
    await db.query(restoreClassesSql, [[classId]]);
    await syncAnnouncements(db);
    return "";
}

// Classes whose subject was archived later wait for their subject instead.
export async function restoreSection(db, name) {
    const [rows] = await db.query(
        `SELECT c.class_id, s.status AS subject_status FROM classes c
         JOIN subjects s ON s.subject_id = c.subject_id
         WHERE c.name = ? AND c.status = 'inactive' AND c.archived_via = 'section'`,
        [name]
    );
    if (!rows.length) return "Archived section not found.";
    const ready = rows.filter((row) => row.subject_status === "active").map((row) => row.class_id);
    const waiting = rows.filter((row) => row.subject_status !== "active").map((row) => row.class_id);
    if (ready.length) {
        const duplicate = await duplicateOf(db, ready);
        if (duplicate) return duplicate;
        await db.query(restoreClassesSql, [ready]);
    }
    if (waiting.length) await db.query("UPDATE classes SET archived_via = 'subject' WHERE class_id IN (?)", [waiting]);
    await syncAnnouncements(db);
    return "";
}

export async function restoreSubject(db, subjectId) {
    const [result] = await db.query(
        "UPDATE subjects SET status = 'active', archived_at = NULL, archived_by = NULL WHERE subject_id = ? AND status = 'inactive'",
        [subjectId]
    );
    if (!result.affectedRows) return "Archived subject not found.";
    const [rows] = await db.query("SELECT class_id FROM classes WHERE subject_id = ? AND status = 'inactive' AND archived_via = 'subject'", [subjectId]);
    if (rows.length) {
        const ids = rows.map((row) => row.class_id);
        const duplicate = await duplicateOf(db, ids);
        if (duplicate) return duplicate;
        await db.query(restoreClassesSql, [ids]);
    }
    await syncAnnouncements(db);
    return "";
}
