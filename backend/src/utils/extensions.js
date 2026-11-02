// Whether a student may hand in an assignment now, given its deadline, its
// late-work setting and the student's row in assignment_extensions
// (migration 072), if any: the teacher opened it again for them until
// open_until, or closed it for them. Returns { open, late, message }:
// `late` = after the class deadline; `message` says why it is not open.
export function submissionWindow(assignment, extension, now = Date.now()) {
    const late = Boolean(assignment.due_date) && new Date(assignment.due_date).getTime() < now;
    if (extension?.status === "closed") {
        return { open: false, late, message: "Your teacher closed this assignment for you." };
    }
    if (extension?.status === "open" && extension.open_until) {
        if (new Date(extension.open_until).getTime() >= now) return { open: true, late, message: "" };
        if (late && !assignment.allow_late) return { open: false, late, message: "The time your teacher gave you for this assignment has ended." };
    }
    if (!late || assignment.allow_late) return { open: true, late, message: "" };
    return { open: false, late, message: "Past due. Late submissions not accepted." };
}

export const extensionColumns = "assignment_id, student_id, status, open_until, teacher_note, decided_at";
