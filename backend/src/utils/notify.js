import pool from "../config/database.js";

// Sends the same notification to each user. `page`, `courseCode` and
// `courseTab` tell the portal where clicking the notification should lead;
// `classId` and `assignmentId` let a teacher land on that exact class and work.
// Like activity logging, a failure here must never break the request.
export async function notifyUsers(userIds, { title, message, category = "General", page = null, courseCode = null, courseTab = null, classId = null, assignmentId = null }) {
    const recipients = [...new Set(userIds.filter(Boolean).map(Number))];
    if (recipients.length === 0) return;

    try {
        await pool.query(
            `INSERT INTO notifications (user_id, title, message, category, link_page, course_code, course_tab, class_id, assignment_id)
             VALUES ?`,
            [recipients.map((userId) => [userId, title, message, category, page, courseCode, courseTab, classId, assignmentId])]
        );
    } catch (error) {
        console.error("Notification error:", error.message);
    }
}

// A new chat message, told without saying what it says. The bell is read on
// a phone in a classroom, over someone's shoulder, so it carries only who
// wrote: "Juan Dela Cruz — Sent you a message". The message itself is behind
// the conversation, where the person chose to look.
//
// One unread entry per sender, not one per message: a teacher sending five
// lines in a row used to leave five notifications and bury everything else.
// A sender who writes again only moves their entry back to the top; once the
// person has read it (or archived it), the next message starts a new one.
export async function notifyNewMessage(userIds, { title, message }) {
    const recipients = [...new Set(userIds.filter(Boolean).map(Number))];
    if (recipients.length === 0) return;

    try {
        // The newest unread entry this sender already has with each person.
        const [existing] = await pool.query(
            `SELECT user_id, MAX(notification_id) AS notification_id
             FROM notifications
             WHERE user_id IN (?) AND category = 'Message' AND title = ?
               AND is_read = 0 AND archived_at IS NULL AND deleted_at IS NULL
             GROUP BY user_id`,
            [recipients, title]
        );
        if (existing.length > 0) {
            await pool.query(
                "UPDATE notifications SET message = ?, created_at = NOW() WHERE notification_id IN (?)",
                [message, existing.map((row) => row.notification_id)]
            );
        }
        const told = new Set(existing.map((row) => Number(row.user_id)));
        const fresh = recipients.filter((userId) => !told.has(userId));
        if (fresh.length > 0) {
            await pool.query(
                `INSERT INTO notifications (user_id, title, message, category, link_page)
                 VALUES ?`,
                [fresh.map((userId) => [userId, title, message, "Message", "Messages"])]
            );
        }
    } catch (error) {
        console.error("Notification error:", error.message);
    }
}

export async function getClassStudentIds(classId) {
    const [rows] = await pool.query(
        `SELECT e.student_id
         FROM class_enrollments e
         JOIN users u ON u.user_id = e.student_id
         WHERE e.class_id = ? AND u.status = 'active'`,
        [classId]
    );
    return rows.map((row) => row.student_id);
}

// The class's main teacher and co-teachers.
export async function getClassTeacherIds(classId) {
    const [rows] = await pool.query(
        `SELECT teacher_id FROM classes WHERE class_id = ? AND teacher_id IS NOT NULL
         UNION
         SELECT teacher_id FROM class_co_teachers WHERE class_id = ?`,
        [classId, classId]
    );
    return rows.map((row) => row.teacher_id);
}
