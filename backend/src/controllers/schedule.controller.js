import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { classMeetingRange } from "../utils/gradingPeriods.js";
import { classesTaughtBy } from "../utils/classAccess.js";
import { logActivity } from "../utils/activityLog.js";
import { refreshClassSchedule } from "../utils/scheduleText.js";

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
                    CONCAT_WS(' ', t.first_name, t.middle_name, t.last_name, t.suffix) AS teacher
             FROM schedule_slots sl
             LEFT JOIN classes c ON c.class_id = sl.class_id
             LEFT JOIN subjects s ON s.subject_id = c.subject_id
             LEFT JOIN users t ON t.user_id = c.teacher_id
             WHERE ${where}
             ORDER BY sl.weekday, sl.starts_at`,
            params
        );
        const [sections] = await pool.query(
            `SELECT sec.name, sec.grade_level, sec.room, CONCAT_WS(' ', a.first_name, a.middle_name, a.last_name, a.suffix) AS adviser
             FROM sections sec LEFT JOIN users a ON a.user_id = sec.adviser_id ORDER BY sec.name`
        );
        res.json({ success: true, data: { slots, sections, range: classMeetingRange() } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get schedule error:", error);
        res.status(500).json({ success: false, message: "Failed to load the schedule." });
    }
}


// ---- Admin and Super Admin: manage the schedule (Classes & Subjects > Schedule) ----

const kinds = ["class", "asynchronous", "break"];
const timeOf = (value) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(value ?? "")) ? String(value) : null);

// GET /api/admin/schedule?section=EDISON: that section's slots, its classes
// (for the class and teacher choice) and every section.
export async function getSectionSchedule(req, res) {
    try {
        const [sections] = await pool.query("SELECT name, grade_level, room FROM sections ORDER BY name");
        // No section asked (or "", as the page sends on first opening): the
        // first one, which is also what the page's list shows selected.
        const section = String(req.query.section || sections[0]?.name || "");
        const [slots] = await pool.query(
            `SELECT sl.slot_id AS id, sl.section, sl.room, sl.weekday, TIME_FORMAT(sl.starts_at, '%H:%i') AS start, TIME_FORMAT(sl.ends_at, '%H:%i') AS end,
                    sl.kind, sl.class_id, s.subject_name AS subject, s.subject_code AS code, CONCAT_WS(' ', t.first_name, t.middle_name, t.last_name, t.suffix) AS teacher
             FROM schedule_slots sl
             LEFT JOIN classes c ON c.class_id = sl.class_id
             LEFT JOIN subjects s ON s.subject_id = c.subject_id
             LEFT JOIN users t ON t.user_id = c.teacher_id
             WHERE sl.section = ? ORDER BY sl.weekday, sl.starts_at`,
            [section]
        );
        const [classes] = await pool.query(
            `SELECT c.class_id, s.subject_name AS subject, CONCAT_WS(' ', t.first_name, t.middle_name, t.last_name, t.suffix) AS teacher
             FROM classes c JOIN subjects s ON s.subject_id = c.subject_id LEFT JOIN users t ON t.user_id = c.teacher_id
             WHERE c.name = ? AND c.status = 'active' ORDER BY s.subject_name`,
            [section]
        );
        res.json({ success: true, data: { section, sections, slots, classes } });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get section schedule error:", error);
        res.status(500).json({ success: false, message: "Failed to load the schedule." });
    }
}

// Checks a slot and returns { slot } to save or { message } to refuse:
// the times, the class, then the three conflicts (section, teacher, room).
async function checkSlot(body, slotId = 0) {
    const weekday = Number(body.weekday);
    const start = timeOf(body.start);
    const end = timeOf(body.end);
    const kind = body.kind;
    if (!Number.isInteger(weekday) || weekday < 1 || weekday > 5) return { message: "Choose a day, Monday to Friday." };
    if (!start || !end) return { message: "Start and end times are required." };
    if (end <= start) return { message: "End time must be after start time." };
    if (!kinds.includes(kind)) return { message: "Choose a type." };
    const [[section]] = await pool.query("SELECT name FROM sections WHERE name = ?", [body.section]);
    if (!section) return { message: "Section not found." };

    let classRow = null;
    if (kind !== "break") {
        [[classRow]] = await pool.query("SELECT class_id, teacher_id FROM classes WHERE class_id = ? AND name = ? AND status = 'active'", [body.class_id, section.name]);
        if (!classRow) return { message: "Choose a subject (class) of this section." };
    }
    const room = String(body.room ?? "").trim().slice(0, 50) || null;
    if (kind !== "break" && !room) return { message: "Room is required." };

    const overlap = "sl.weekday = ? AND sl.starts_at < ? AND sl.ends_at > ? AND sl.slot_id <> ?";
    const at = [weekday, end, start, slotId];
    const [[sameSection]] = await pool.query(`SELECT 1 AS found FROM schedule_slots sl WHERE sl.section = ? AND ${overlap} LIMIT 1`, [section.name, ...at]);
    if (sameSection) return { message: "Section already has a class at this time." };
    if (classRow?.teacher_id) {
        const [[sameTeacher]] = await pool.query(
            `SELECT 1 AS found FROM schedule_slots sl JOIN classes c ON c.class_id = sl.class_id
             WHERE c.teacher_id = ? AND sl.kind <> 'break' AND ${overlap} LIMIT 1`,
            [classRow.teacher_id, ...at]
        );
        if (sameTeacher) return { message: "Teacher already has a class at this time." };
    }
    if (room) {
        const [[sameRoom]] = await pool.query(`SELECT 1 AS found FROM schedule_slots sl WHERE sl.room = ? AND sl.kind <> 'break' AND ${overlap} LIMIT 1`, [room, ...at]);
        if (sameRoom) return { message: "Room is already in use at this time." };
    }
    return { slot: { section: section.name, room, weekday, start, end, kind, classId: classRow?.class_id ?? null } };
}

const dayLabels = ["", "Mon", "Tue", "Wed", "Thu", "Fri"];
async function describe(slot) {
    let subject = "Break";
    if (slot.classId) {
        const [[row]] = await pool.query("SELECT s.subject_name FROM classes c JOIN subjects s ON s.subject_id = c.subject_id WHERE c.class_id = ?", [slot.classId]);
        subject = row?.subject_name ?? "Class";
    }
    return `${slot.section} ${dayLabels[slot.weekday]} ${slot.start}-${slot.end} ${subject}`;
}

// POST /api/admin/schedule
export async function addSlot(req, res) {
    try {
        const checked = await checkSlot(req.body);
        if (!checked.slot) return res.status(400).json({ success: false, message: checked.message });
        const { slot } = checked;
        await pool.query(
            "INSERT INTO schedule_slots (section, room, weekday, starts_at, ends_at, kind, class_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [slot.section, slot.room, slot.weekday, slot.start, slot.end, slot.kind, slot.classId]
        );
        await refreshClassSchedule(pool, slot.classId);
        await logActivity(req, "Schedule slot added", await describe(slot), "Class");
        res.status(201).json({ success: true, message: "Slot added." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Add slot error:", error);
        res.status(500).json({ success: false, message: "Failed to add the slot." });
    }
}

// PUT /api/admin/schedule/:id
export async function updateSlot(req, res) {
    try {
        const [[existing]] = await pool.query("SELECT slot_id, class_id FROM schedule_slots WHERE slot_id = ?", [req.params.id]);
        if (!existing) return res.status(404).json({ success: false, message: "Slot not found." });
        const checked = await checkSlot(req.body, existing.slot_id);
        if (!checked.slot) return res.status(400).json({ success: false, message: checked.message });
        const { slot } = checked;
        await pool.query(
            "UPDATE schedule_slots SET section = ?, room = ?, weekday = ?, starts_at = ?, ends_at = ?, kind = ?, class_id = ?, label = NULL WHERE slot_id = ?",
            [slot.section, slot.room, slot.weekday, slot.start, slot.end, slot.kind, slot.classId, existing.slot_id]
        );
        await refreshClassSchedule(pool, existing.class_id);
        if (slot.classId !== existing.class_id) await refreshClassSchedule(pool, slot.classId);
        await logActivity(req, "Schedule slot edited", await describe(slot), "Class");
        res.json({ success: true, message: "Slot saved." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Update slot error:", error);
        res.status(500).json({ success: false, message: "Failed to save the slot." });
    }
}

// DELETE /api/admin/schedule/:id
export async function deleteSlot(req, res) {
    try {
        const [[existing]] = await pool.query(
            "SELECT slot_id, section, weekday, TIME_FORMAT(starts_at, '%H:%i') AS start, TIME_FORMAT(ends_at, '%H:%i') AS end, class_id FROM schedule_slots WHERE slot_id = ?",
            [req.params.id]
        );
        if (!existing) return res.status(404).json({ success: false, message: "Slot not found." });
        const text = await describe({ section: existing.section, weekday: existing.weekday, start: existing.start, end: existing.end, classId: existing.class_id });
        await pool.query("DELETE FROM schedule_slots WHERE slot_id = ?", [existing.slot_id]);
        await refreshClassSchedule(pool, existing.class_id);
        await logActivity(req, "Schedule slot deleted", text, "Class");
        res.json({ success: true, message: "Slot deleted." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Delete slot error:", error);
        res.status(500).json({ success: false, message: "Failed to delete the slot." });
    }
}
