// Whether a student may hand in an assignment now, given its deadline, its
// late-work setting and the student's extension row (assignment_extensions,
// migration 072), if any. Returns { open, late, message }: `late` = after the
// class deadline; `message` says why it is not open.
export function submissionWindow(assignment, extension, now = Date.now()) {
    const late = Boolean(assignment.due_date) && new Date(assignment.due_date).getTime() < now;
    if (extension?.status === "closed") {
        return { open: false, late, message: "Your teacher closed this assignment for you." };
    }
    if (!late || assignment.allow_late) return { open: true, late, message: "" };
    if (extension?.status === "approved" && extension.open_until) {
        if (new Date(extension.open_until).getTime() >= now) return { open: true, late, message: "" };
        return { open: false, late, message: "Your extra time for this assignment has ended." };
    }
    return { open: false, late, message: "Past due. Late submissions not accepted. You can ask your teacher for more time." };
}

export const extensionColumns = "extension_id, assignment_id, student_id, status, reason, open_until, teacher_note, requested_at, decided_at";
