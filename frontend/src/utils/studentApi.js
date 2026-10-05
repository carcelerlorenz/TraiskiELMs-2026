import API from "./api";
import { formatSchoolDate } from "./dateTime";
import { enrolledSubjects as sampleSubjects } from "../data/courseData";

// Student portal <-> backend. `buildStudentData` turns /student/overview into
// the shapes the student pages used to import from the mock data files
// (enrolledSubjects, courseAssignments, studentSubmissions, ...).

export const maxAttempts = 2;

const subjectImages = Object.fromEntries(
  sampleSubjects.map((subject) => [subject.name.toLowerCase(), subject.image]),
);
const subjectImage = (subjectId, name) =>
  subjectImages[name.toLowerCase()] ?? sampleSubjects[subjectId % sampleSubjects.length].image;

const formatDue = (value) =>
  formatSchoolDate(new Date(value), { month: "short", day: "numeric", year: "numeric" });
const formatShort = (value) =>
  formatSchoolDate(new Date(value), { month: "short", day: "numeric" });

const fullName = (first, last) => `${first ?? ""} ${last ?? ""}`.trim();

// "STEM 11-A" -> "Grade 11"
function gradeFromSection(section) {
  const match = /\b(11|12)\b/.exec(section ?? "");
  return match ? `Grade ${match[1]}` : "Senior High School";
}

export function buildStudentData(overview) {
  const now = Date.now();
  const me = overview.me ?? {};
  const submissionByAssignment = Object.fromEntries(
    overview.submissions.map((row) => [row.assignment_id, row]),
  );

  const toAssignment = (row) => {
    const submission = submissionByAssignment[row.assignment_id];
    const graded = submission?.status === "checked";
    const submitted = submission?.status === "pending";
    const overdue = new Date(row.due_date).getTime() < now;
    return {
      id: row.assignment_id,
      classId: row.class_id,
      title: row.title,
      start: formatShort(row.created_at),
      due: formatDue(row.due_date),
      dueDate: row.due_date,
      status: graded ? "Graded" : submitted ? "Submitted" : overdue ? "Missing" : "To submit",
      score: graded && submission.score !== null ? Number(submission.score) : null,
      maxScore: row.max_points,
      feedback: graded ? submission.feedback ?? "" : "",
      type: "File upload",
      instructions: row.description || "No instructions were added for this assignment.",
    };
  };

  const subjects = overview.classes.map((row) => {
    const assignments = overview.assignments.filter((item) => item.class_id === row.class_id).map(toAssignment);
    const done = assignments.filter((item) => item.status === "Graded" || item.status === "Submitted").length;
    const [days = ""] = (row.schedule ?? "").split("•");
    return {
      id: row.class_id,
      classId: row.class_id,
      subjectId: row.subject_id,
      code: row.subject_code,
      name: row.subject_name,
      section: row.name,
      teacher: row.teacher_id ? fullName(row.teacher_first_name, row.teacher_last_name) : "Teacher to be assigned",
      teacherId: row.teacher_id,
      teacherEmail: row.teacher_email ?? "",
      teacherOfficeHours: row.teacher_office_hours ?? "",
      teacherBio: row.teacher_bio ?? "",
      progress: row.status === "active"
        ? (assignments.length ? Math.round((done / assignments.length) * 100) : 0)
        : 100,
      units: row.name,
      schedule: row.status === "active" ? days.trim() || "Schedule to be announced" : "Completed",
      fullSchedule: row.schedule ?? "",
      image: subjectImage(row.subject_id, row.subject_name),
      enrolledAt: row.enrolled_at,
      active: row.status === "active",
      assignments,
    };
  });

  const enrolledSubjects = subjects.filter((subject) => subject.active);
  const completedSubjects = subjects.filter((subject) => !subject.active);

  const courseAssignments = Object.fromEntries(
    enrolledSubjects.map((subject) => [subject.code, subject.assignments]),
  );

  // Keyed like the old localStorage record: `${subjectCode}:${assignmentId}`.
  const studentSubmissions = {};
  for (const subject of enrolledSubjects) {
    for (const assignment of subject.assignments) {
      const row = submissionByAssignment[assignment.id];
      if (!row) continue;
      studentSubmissions[`${subject.code}:${assignment.id}`] = {
        submissionId: row.submission_id,
        status: row.status === "checked" ? "Graded" : row.status === "pending" ? "Submitted for grading" : "Draft saved",
        attachmentName: row.file_name ?? "",
        fileSize: row.file_size ?? null,
        text: row.submission_text ?? "",
        attempts: row.attempts,
        updatedAt: row.submitted_at ? new Date(row.submitted_at).getTime() : null,
      };
    }
  }

  // Upcoming due dates that still need work, e.g. ["Oct 5", "Oct 9"].
  const deadlineDates = [
    ...new Set(
      enrolledSubjects
        .flatMap((subject) => subject.assignments)
        .filter((item) => item.status === "To submit")
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
        .map((item) => item.due.replace(/,\s*\d{4}$/, "")),
    ),
  ].slice(0, 6);

  const byClass = (rows, classId) => rows.filter((row) => row.class_id === classId);
  // Current and completed subjects (a completed course still opens read-only).
  const findSubject = (code) => subjects.find((subject) => subject.code === code);

  const getCourseModules = (subject) =>
    byClass(overview.modules, subject?.classId).map((row, index) => ({
      id: row.module_id,
      number: index + 1,
      title: row.title,
      description: row.description ?? "",
      lessons: Array.isArray(row.lessons) ? row.lessons : [],
    }));

  const toAnnouncement = (row) => ({
    id: row.announcement_id,
    title: row.title,
    message: row.content,
    author: row.author_name ?? "School Administration",
    audience: row.audience,
    createdAt: new Date(row.created_at).getTime(),
  });
  const schoolAnnouncements = overview.announcements.filter((row) => !row.class_id).map(toAnnouncement);
  const getCourseAnnouncements = (subject) =>
    byClass(overview.announcements, subject?.classId).map(toAnnouncement);

  const getClassmates = (subject) =>
    byClass(overview.classmates, subject?.classId).map((row) => ({
      id: row.user_id,
      name: fullName(row.first_name, row.last_name),
    }));

  const section = me.class_name || enrolledSubjects[0]?.section || "Not yet enrolled";
  const name = fullName(me.first_name, me.last_name);
  const identity = {
    id: me.user_id ? `USR-${me.user_id}` : "",
    name,
    firstName: me.first_name ?? "",
    initials: name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase(),
    email: me.email ?? "",
    username: me.username ?? "",
    section,
    gradeLevel: gradeFromSection(section),
    contactNumber: me.contact_number ?? "",
    address: me.address ?? "",
    avatar: me.avatar ?? "",
  };

  return {
    identity,
    enrolledSubjects,
    completedSubjects,
    courseAssignments,
    studentSubmissions,
    deadlineDates,
    schoolAnnouncements,
    findSubject,
    getCourseModules,
    getCourseAnnouncements,
    getClassmates,
  };
}

export const emptyStudentOverview = {
  me: null,
  classes: [],
  assignments: [],
  submissions: [],
  modules: [],
  announcements: [],
  classmates: [],
};

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The file could not be read. Please choose it again."));
    reader.readAsDataURL(file);
  });
}

export const maxUploadBytes = 10 * 1024 * 1024;

export const studentRequests = {
  overview: () => API.get("/student/overview").then((response) => response.data.data),

  // action: "draft" | "submit"; file: a File from an <input type="file"> or null to keep the saved one.
  saveSubmission: async (assignmentId, { action, file, text }) => {
    const payload = { action };
    if (text !== undefined) payload.text = text;
    if (file) {
      if (file.size > maxUploadBytes) throw new Error("Files must be 10 MB or smaller.");
      payload.file = { name: file.name, type: file.type, data: await readFileAsDataUrl(file) };
    }
    // Up to 10 MB may take minutes on slow mobile data.
    return API.put(`/student/assignments/${assignmentId}/submission`, payload, { timeout: 5 * 60_000 });
  },

  saveAvatar: (avatar) => API.put("/auth/me", { avatar: avatar || null }, { timeout: 5 * 60_000 }).then((response) => response.data.data),
  submitConcern: (concern) => API.post("/support-concerns", concern),
};
