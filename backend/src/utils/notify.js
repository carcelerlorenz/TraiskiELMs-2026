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
