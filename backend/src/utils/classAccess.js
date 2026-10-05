// A teacher handles a class as its main teacher or as a co-teacher.

// SQL condition on a class aliased `c`; pass the teacher's id twice.
export const taughtBy = "(c.teacher_id = ? OR EXISTS (SELECT 1 FROM class_co_teachers ct WHERE ct.class_id = c.class_id AND ct.teacher_id = ?))";

// SQL for the ids of every class the teacher handles; pass the teacher's id twice.
export const classesTaughtBy = "(SELECT class_id FROM classes WHERE teacher_id = ? UNION SELECT class_id FROM class_co_teachers WHERE teacher_id = ?)";
