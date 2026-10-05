// Turns database errors caused by the request (too-long text, a duplicate, a
// record that no longer exists) into clear 4xx answers instead of a generic
// server error. Returns true when it answered; otherwise the caller answers 500.

const columnLabels = {
    first_name: "First name",
    last_name: "Last name",
    email: "Email",
    username: "Username",
    contact_number: "Contact number",
    guardian_contact: "Guardian contact",
    guardian_name: "Guardian name",
    class_name: "Class or section",
    assignment: "Assignment",
    office_hours: "Consultation hours",
    subject_code: "Subject code",
    subject_name: "Subject name",
    grade_level: "Grade level",
    name: "Name",
    schedule: "Schedule",
    title: "Title",
    competency: "Competency",
    audience: "Audience",
    subject: "Subject",
    category: "Category",
    tags: "Tags",
    reason: "Reason",
};

const duplicateMessages = {
    "users.email": "That email is already used by another account.",
    "users.username": "That username is already taken.",
    "subjects.subject_code": "That subject code already exists.",
    "submissions.uq_submissions_assignment_student": "Your work was already saved. Refresh the page to see it.",
};

export function dbErrorResponse(res, error) {
    if (!error?.code || res.headersSent) return false;

    if (error.code === "ER_DATA_TOO_LONG") {
        const column = error.sqlMessage?.match(/column '([^']+)'/)?.[1];
        const label = columnLabels[column] ?? "One of the fields";
        res.status(400).json({ success: false, message: `${label} is too long. Please shorten it and try again.` });
        return true;
    }
    if (error.code === "ER_DUP_ENTRY") {
        const key = error.sqlMessage?.match(/for key '([^']+)'/)?.[1];
        res.status(409).json({ success: false, message: duplicateMessages[key] ?? "This record already exists. Refresh the page and try again." });
        return true;
    }
    if (error.code === "ER_NO_REFERENCED_ROW_2" || error.code === "ER_NO_REFERENCED_ROW") {
        res.status(400).json({ success: false, message: "A selected item no longer exists. Refresh the page and try again." });
        return true;
    }
    if (["ER_TRUNCATED_WRONG_VALUE", "ER_TRUNCATED_WRONG_VALUE_FOR_FIELD", "ER_WRONG_VALUE", "ER_WARN_DATA_OUT_OF_RANGE", "WARN_DATA_TRUNCATED"].includes(error.code)) {
        res.status(400).json({ success: false, message: "One of the values is not valid. Please check the form and try again." });
        return true;
    }
    return false;
}
