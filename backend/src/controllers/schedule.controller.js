import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { classMeetingRange } from "../utils/gradingPeriods.js";
import { classesTaughtBy } from "../utils/classAccess.js";

// GET /api/schedule (student, teacher): the signed-in person's weekly
// schedule, the sections (for "Grade 11 STEM · EDISON") and the dates the
// classes repeat between (the 2nd Term).
// A student gets the classes they are enrolled in and their section's
// breaks; a teacher gets the classes they teach or co-teach.
export async function getMySchedule(req, res) {
    try {
        const { role, user_id } = req.user;
        let where = "1 = 0";
        let params = [];
        if (role === "student") {
            where = `(sl.class_id IN (SELECT e.class_id FROM class_enrollments e JOIN classes c ON c.class_id = e.class_id AND c.status = 'active' WHERE e.student_id = ?)
                      OR (sl.kind = 'break' AND sl.section IN (SELECT c.name FROM class_enrollments e JOIN classes c ON c.class_id = e.class_id AND c.status = 'active' WHERE e.student_id = ?)))`;
            params = [user_id, user_id];
        } else if (role === "teacher") {
            where = `sl.class_id IN (SELECT class_id FROM classes WHERE status = 'active' AND class_id IN ${classesTaughtBy})`;
            params = [user_id, user_id];
        }
        const [slots] = await pool.query(
            `SELECT sl.slot_id AS id, sl.section, sl.room, sl.weekday, TIME_FORMAT(sl.starts_at, '%H:%i') AS start, TIME_FORMAT(sl.ends_at, '%H:%i') AS end,
                    sl.kind, sl.label, sl.class_id, s.subject_name AS subject, s.subject_code AS code,
                    CONCAT(t.first_name, ' ', t.last_name) AS teacher
             FROM schedule_slots sl
             LEFT JOIN classes c ON c.class_id = sl.class_id
             LEFT JOIN subjects s ON s.subject_id = c.subject_id
             LEFT JOIN users t ON t.user_id = c.teacher_id
             WHERE ${where}
             ORDER BY sl.weekday, sl.starts_at`,
            params
        );
        const [sections] = await pool.query(
            `SELECT sec.name, sec.grade_level, sec.room, CONCAT(a.first_name, ' ', a.last_name) AS adviser
             FROM sections sec LEFT JOIN users a ON a.user_id = sec.adviser_id ORDER BY sec.name`
        );
        res.json({ success: true, data: { slots, sections, range: classMeetingRange() } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get schedule error:", error);
        res.status(500).json({ success: false, message: "Failed to load the schedule." });
    }
}
