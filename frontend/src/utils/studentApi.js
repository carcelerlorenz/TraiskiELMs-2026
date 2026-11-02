import API from "./api";
import { formatDate, formatDateTime, getSchoolDateParts, parsePortalDate } from "./dateTime";
import { eventKindLabels } from "./calendarEvents";
import { enrolledSubjects as sampleSubjects } from "../data/courseData";
import { sectionGrade, sectionLabel, schedule } from "./schedule";

// Student portal <-> backend. `buildStudentData` turns /student/overview into
// the shapes the student pages used to import from the mock data files
// (enrolledSubjects, courseAssignments, studentSubmissions, ...).

export const maxAttempts = 2;

const subjectImages = Object.fromEntries(
  sampleSubjects.map((subject) => [subject.name.toLowerCase(), subject.image]),
);
const subjectImage = (subjectId, name) =>
  subjectImages[name.toLowerCase()] ?? sampleSubjects[subjectId % sampleSubjects.length].image;

const formatDue = formatDate;

const fullName = (first, last) => `${first ?? ""} ${last ?? ""}`.trim();

// "EDISON" -> "Grade 11" (older names like "STEM 11-A" still read as Grade 11)
function gradeFromSection(section) {
  const known = sectionGrade(section);
  if (known) return known;
  const match = /\b(11|12)\b/.exec(section ?? "");
  return match ? `Grade ${match[1]}` : "Senior High School";
}

// "STEM 12-Aristotle" -> "Grade 12 STEM"
export function gradeAndStrand(section) {
  // A known section reads "Grade 11 STEM · EDISON".
  if (schedule.sections.some((item) => item.name === section)) return sectionLabel(section);
  const grade = gradeFromSection(section);
  const strand = /^([A-Za-z]+)\s*\d/.exec(section ?? "")?.[1];
  return strand && grade !== "Senior High School" ? `${grade} ${strand.toUpperCase()}` : grade;
}

// One definition of an assignment still to do, used by the dashboard To-do
// and by a subject's Assignments tab so their counts can never drift:
// pending = nothing handed in and nothing graded. "To submit" is still within
// its deadline; "Missing" is past it.
export const isPendingAssignment = (assignment) =>
  assignment?.status === "To submit" || assignment?.status === "Missing";

// Handed in (on time or late) or already graded: never in the To-do.
export const isDoneAssignment = (assignment) => !isPendingAssignment(assignment);

// Past its deadline with nothing handed in: left out of the To-do.
const isOverdueAssignment = (assignment) => assignment?.status === "Missing";

// Every assignment of a subject the student can still act on, soonest
// deadline first: the To-do leaves out the ones past their deadline, which
// are the teacher's to open again.
export const pendingAssignments = (assignments = []) =>
  assignments
    .filter((assignment) => isPendingAssignment(assignment) && !isOverdueAssignment(assignment))
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

// What a student reads for an assignment's status. Nothing handed in reads
// "Not submitted" whether or not the deadline has passed, so the dashboard
// and the Assignments tab say the same thing about the same assignment.
export function studentStatusLabel(status) {
  return status === "To submit" || status === "Missing" ? "Not submitted" : status;
}

// What the Assignments tab prints for one assignment. The assignment's own
// status wins, so work handed in a moment ago reads "Submitted" (or
// "Submitted late") at once; a draft that has not been handed in says so.
export function assignmentStatusLabel(assignment, savedSubmission) {
  if (isDoneAssignment(assignment)) return studentStatusLabel(assignment.status);
  if (assignment.notOpenYet) return `Opens ${assignment.opens}`;
  if (savedSubmission?.status === "Draft saved") return "Draft saved";
  return studentStatusLabel(assignment.status);
}

// DepEd senior high: 75% is the passing grade.
export const passingPercent = 75;

// One subject's progress for the student's own tracking (Profile): modules
// finished, work submitted, average of graded work and whether it is passing,
// the next deadline, the competency to review and the last activity.
function subjectReport(assignments, modules, progressByLesson) {
  // The teacher's rule (utils/grading and utils/mastery): missing work counts
  // as 0; ungraded and not-yet-due work is not counted.
  const workItems = assignments.map((item) => ({ ...item, status: item.gradeStatus }));
  const average = gradeTotals(workItems).percent;
  const weakest = studentMastery(workItems).find((item) => item.percent !== null && item.percent < passingPercent) ?? null;

  const now = Date.now();
  const open = assignments.filter((item) => item.status === "To submit" || item.status === "Missing");
  const upcoming = open
    .filter((item) => item.dueDate && new Date(item.dueDate).getTime() >= now)
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0] ?? null;

  const times = [
    ...assignments.map((item) => item.submittedAt),
    ...modules.flatMap((module) => module.lessons).flatMap((lesson) => {
      const row = progressByLesson[lesson.id];
      return row ? [row.updated_at, row.opened_at, row.completed_at] : [];
    }),
    ...modules.map((module) => module.finishedAt),
  ]
    .filter(Boolean)
    .map((value) => new Date(value).getTime())
    .filter((value) => !Number.isNaN(value));

  return {
    modulesFinished: modules.filter((module) => module.finishedAt).length,
    modulesTotal: modules.length,
    submitted: assignments.filter((item) => item.status === "Submitted" || item.status === "Graded").length,
    assignmentsTotal: assignments.length,
    notSubmitted: open.length,
    average,
    standing: average === null ? "No grades yet" : average >= passingPercent ? "Passing" : "At risk",
    nextDeadline: upcoming ? { title: upcoming.title, due: upcoming.due, dueDate: upcoming.dueDate } : null,
    weakest,
    lastActivity: times.length ? Math.max(...times) : null,
  };
}

export function buildStudentData(overview) {
  const now = Date.now();
  const me = overview.me ?? {};
  const submissionByAssignment = Object.fromEntries(
    overview.submissions.map((row) => [row.assignment_id, row]),
  );

  const extensionByAssignment = Object.fromEntries(
    (overview.extensions ?? []).map((row) => [row.assignment_id, row]),
  );

  const toAssignment = (row) => {
    const submission = submissionByAssignment[row.assignment_id];
    const graded = submission?.status === "checked";
    const submitted = submission?.status === "pending";
    const allowLate = row.allow_late === undefined ? true : Boolean(row.allow_late);
    // The teacher opened this assignment again for this student (until their
    // own deadline) or closed it for them (assignment_extensions).
    const extensionRow = extensionByAssignment[row.assignment_id];
    const extension = extensionRow
      ? {
          status: extensionRow.status,
          note: extensionRow.teacher_note ?? "",
          openUntil: extensionRow.open_until ?? null,
          open: extensionRow.status === "open" && new Date(extensionRow.open_until).getTime() > now,
        }
      : null;
    // While opened for them, the student's own deadline counts.
    const overdue = new Date(extension?.open ? extension.openUntil : row.due_date).getTime() < now;
    return {
      id: row.assignment_id,
      classId: row.class_id,
      title: row.title,
      start: formatDue(row.created_at),
      due: formatDue(row.due_date),
      dueDate: row.due_date,
      status: graded
        ? "Graded"
        : submitted
          ? (submission.late ? "Submitted late" : "Submitted")
          : overdue ? "Missing" : "To submit",
      allowLate,
      extension,
      // Given but not open yet (assignments.opens_at): seen, not submittable.
      opensAt: row.opens_at ?? null,
      opens: row.opens_at ? formatDateTime(row.opens_at) : "",
      notOpenYet: Boolean(row.opens_at) && new Date(row.opens_at).getTime() > now,
      // Past the deadline with late work not accepted (and not opened again
      // for them), or closed by the teacher for them: nothing more can be sent.
      closed: (extension?.status === "closed" || (overdue && !allowLate)) && !graded,
      score: graded && submission.score !== null ? Number(submission.score) : null,
      maxScore: row.max_points,
      competency: row.competency ?? "",
      gradingPeriod: row.grading_period ?? "",
      // The grading rule's state (utils/grading): what counts toward averages.
      gradeStatus: graded ? "graded" : submitted ? "ungraded" : overdue ? "missing" : "notDue",
      submittedAt: submitted || graded ? submission.submitted_at : null,
      feedback: graded ? submission.feedback ?? "" : "",
      // A quiz: its questions (no answers), the student's checked answers once
      // taken, and the correct answers once the deadline has passed.
      kind: row.kind ?? "activity",
      quiz: row.quiz ?? null,
      quizResults: submission?.quiz_answers ?? null,
      quizKey: row.quiz_key ?? null,
      // How the work is graded, and once graded the level given per criterion.
      rubric: row.rubric ?? null,
      rubricScores: graded ? submission.rubric_scores ?? null : null,
      submissionType: row.submission_type ?? "text_file",
      type: row.kind === "quiz" ? "Quiz (checked automatically)" : submissionTypeLabels[row.submission_type ?? "text_file"],
      instructions: row.description || "No instructions.",
    };
  };

  // Modules with their lesson pages and this student's progress. A lesson is
  // done once read and marked finished (readings), when its assignment is
  // submitted (activities), or when its quiz is taken (knowledge checks).
  const assignmentById = Object.fromEntries(
    overview.assignments.map((row) => [row.assignment_id, toAssignment(row)]),
  );
  const progressByLesson = Object.fromEntries(
    (overview.lessonProgress ?? []).map((row) => [row.lesson_id, row]),
  );
  const toLesson = (row) => {
    const progress = progressByLesson[row.lesson_id];
    const assignment = row.kind === "activity" && row.assignment_id ? assignmentById[row.assignment_id] ?? null : null;
    const quiz = row.kind === "quiz" && row.question_count > 0;
    const quizDue = quiz && row.due_at ? new Date(row.due_at).getTime() : null;
    const done = assignment
      ? assignment.status === "Submitted" || assignment.status === "Graded"
      : quiz ? (progress?.attempts ?? 0) > 0 : Boolean(progress?.completed_at);
    return {
      id: row.lesson_id,
      moduleId: row.module_id,
      title: row.title,
      kind: row.kind,
      assignment,
      questionCount: row.question_count,
      done,
      submittedAt: assignment ? assignment.submittedAt : quiz ? progress?.completed_at ?? null : null,
      score: assignment
        ? assignment.score === null ? null : `${assignment.score}/${assignment.maxScore}`
        : quiz && progress?.attempts ? `${progress.score}/${progress.total}` : null,
      due: assignment ? assignment.due : quizDue ? formatDue(row.due_at) : null,
      missing: assignment?.status === "Missing" || Boolean(quizDue && quizDue < now && !(progress?.attempts > 0)),
      timeLimitMinutes: quiz ? row.time_limit_minutes ?? null : null,
    };
  };
  const finishedByModule = Object.fromEntries(
    (overview.moduleCompletions ?? []).map((row) => [row.module_id, row.finished_at]),
  );
  const materialsByModule = {};
  for (const row of overview.materials ?? []) {
    (materialsByModule[row.module_id] ??= []).push({ id: row.material_id, title: row.title, name: row.file_name, size: row.file_size });
  }
  const modulesByClass = {};
  for (const row of overview.modules) {
    const lessons = (overview.lessons ?? []).filter((lesson) => lesson.module_id === row.module_id).map(toLesson);
    const done = lessons.filter((lesson) => lesson.done).length;
    const list = (modulesByClass[row.class_id] ??= []);
    list.push({
      id: row.module_id,
      number: list.length + 1,
      title: row.title,
      description: row.description ?? "",
      // The sources the teacher used, shown at the end of the module.
      references: row.reference_list ? row.reference_list.split("\n") : [],
      term: row.grading_period,
      position: row.position,
      // Set when the teacher uploaded a cover picture (changes with it).
      coverVersion: row.cover_version ?? null,
      lessons,
      done,
      percent: lessons.length ? Math.round((done / lessons.length) * 100) : 0,
      nextLesson: lessons.find((lesson) => !lesson.done) ?? lessons[0] ?? null,
      // When the student pressed "Finish module" with every lesson done.
      finishedAt: finishedByModule[row.module_id] ?? null,
      handout: row.handout_name ? { name: row.handout_name, size: row.handout_size } : null,
      // The teacher's own files (PowerPoints, extra handouts).
      materials: materialsByModule[row.module_id] ?? [],
    });
  }

  const subjects = overview.classes.map((row) => {
    const assignments = overview.assignments.filter((item) => item.class_id === row.class_id).map(toAssignment);
    const done = assignments.filter((item) => item.status === "Graded" || item.status === "Submitted").length;
    const lessons = (modulesByClass[row.class_id] ?? []).flatMap((module) => module.lessons);
    const lessonsDone = lessons.filter((lesson) => lesson.done).length;
    const [days = ""] = (row.schedule ?? "").split("•");
    return {
      id: row.class_id,
      classId: row.class_id,
      subjectId: row.subject_id,
      code: row.subject_code,
      name: row.subject_name,
      section: row.name,
      // A subject finished in an earlier school year may have no teacher on record.
      teacher: row.teacher_id
        ? fullName(row.teacher_first_name, row.teacher_last_name)
        : row.status === "active" ? "Teacher to be assigned" : "Completed",
      teacherId: row.teacher_id,
      teacherEmail: row.teacher_email ?? "",
      teacherOfficeHours: row.teacher_office_hours ?? "",
      teacherBio: row.teacher_bio ?? "",
      // Lessons finished when the subject has lesson pages, otherwise work submitted.
      progress: row.status !== "active"
        ? 100
        : lessons.length
          ? Math.round((lessonsDone / lessons.length) * 100)
          : assignments.length ? Math.round((done / assignments.length) * 100) : 0,
      units: sectionLabel(row.name),
      schedule: row.status === "active" ? days.trim() || "Schedule to be announced" : "Completed",
      fullSchedule: row.schedule ?? "",
      image: subjectImage(row.subject_id, row.subject_name),
      enrolledAt: row.enrolled_at,
      active: row.status === "active",
      assignments,
      report: subjectReport(assignments, modulesByClass[row.class_id] ?? [], progressByLesson),
    };
  });

  const enrolledSubjects = subjects.filter((subject) => subject.active);
  const completedSubjects = subjects.filter((subject) => !subject.active);

  const courseAssignments = Object.fromEntries(
    enrolledSubjects.map((subject) => [subject.code, subject.assignments]),
  );

  const attemptsBySubmission = {};
  for (const row of overview.attempts ?? []) {
    (attemptsBySubmission[row.submission_id] ??= []).push({
      attemptNo: row.attempt_no,
      text: row.submission_text ?? "",
      fileName: row.file_name ?? null,
      fileSize: row.file_size ?? null,
      submittedAt: row.submitted_at ? new Date(row.submitted_at).getTime() : null,
      late: Boolean(row.late),
    });
  }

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
        viewedAt: row.teacher_viewed_at ? new Date(row.teacher_viewed_at).getTime() : null,
        text: row.submission_text ?? "",
        attempts: row.attempts,
        updatedAt: row.submitted_at ? new Date(row.submitted_at).getTime() : null,
        late: Boolean(row.late),
        gradedBy: row.status === "checked" ? row.graded_by_name ?? "" : "",
        gradedAt: row.status === "checked" && row.checked_at ? new Date(row.checked_at).getTime() : null,
        previousAttempts: attemptsBySubmission[row.submission_id] ?? [],
      };
    }
  }

  // Everything on the student's calendar: their assignment deadlines and
  // online quiz deadlines.
  const subjectByClass = Object.fromEntries(enrolledSubjects.map((subject) => [subject.classId, subject]));
  const atSchoolTime = (value) => new Date(value).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });
  const calendarEvents = [
    ...(overview.lessons ?? [])
      .filter((row) => row.kind === "quiz" && row.question_count > 0 && row.due_at)
      .flatMap((row) => {
        const module = (overview.modules ?? []).find((item) => item.module_id === row.module_id);
        const subject = module && subjectByClass[module.class_id];
        if (!subject) return [];
        const parts = getSchoolDateParts(new Date(row.due_at));
        return [{
          id: `quiz-${row.lesson_id}`,
          // What the calendar needs to open it.
          lessonId: row.lesson_id,
          date: new Date(parts.year, parts.monthIndex, parts.day),
          time: atSchoolTime(row.due_at),
          title: row.title,
          kind: "online_quiz",
          type: (progressByLesson[row.lesson_id]?.attempts ?? 0) > 0 ? "Online quiz (done)" : eventKindLabels.online_quiz,
          notes: `Answer it in ${module.title} before the deadline.`,
          course: subject.name,
          code: subject.code,
        }];
      }),
    ...enrolledSubjects.flatMap((subject) =>
      subject.assignments.map((assignment) => ({
        id: `assignment-${subject.code}-${assignment.id}`,
        // What the calendar needs to open it: the subject it belongs to and
        // the assignment's own id.
        assignmentId: assignment.id,
        date: parsePortalDate(assignment.due),
        time: assignment.dueDate ? atSchoolTime(assignment.dueDate) : "",
        title: assignment.title,
        kind: "assignment",
        type: assignment.status === "To submit" ? "Assignment due" : `Assignment (${assignment.status.toLowerCase()})`,
        notes: "",
        course: subject.name,
        code: subject.code,
      })),
    ),
  ].filter((event) => event.date && !Number.isNaN(event.date.getTime()));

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

  const getCourseModules = (subject) => modulesByClass[subject?.classId] ?? [];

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
    lrn: me.lrn ?? "",
    section,
    gradeLevel: gradeFromSection(section),
    contactNumber: me.contact_number ?? "",
    address: me.address ?? "",
    avatar: me.avatar ?? "",
    pendingAvatar: me.pending_avatar ?? "",
    pendingAvatarAt: me.pending_avatar_at ?? null,
    avatarReviewNote: me.avatar_review_note ?? "",
  };

  return {
    identity,
    enrolledSubjects,
    completedSubjects,
    courseAssignments,
    studentSubmissions,
    deadlineDates,
    calendarEvents,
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
  lessons: [],
  lessonProgress: [],
  announcements: [],
  classmates: [],
};

import { maxUploadBytes, readFileAsDataUrl, submissionTypeLabels } from "./sharedApi";
import { gradeTotals } from "./grading";
import { studentMastery } from "./mastery";
import { messages } from "./messages.js";

export { maxUploadBytes };

export const studentRequests = {
  overview: () => API.get("/student/overview").then((response) => response.data.data),

  // action: "draft" | "submit"; file: a File from an <input type="file"> or null to keep the saved one.
  // A quiz assignment: checked at once; resolves to { score, total, results }.
  takeQuiz: (assignmentId, answers) =>
    API.post(`/student/assignments/${assignmentId}/quiz`, { answers }).then((response) => response.data.data),
  saveSubmission: async (assignmentId, { action, file, text }) => {
    const payload = { action };
    if (text !== undefined) payload.text = text;
    if (file) {
      if (file.size > maxUploadBytes) throw new Error(messages.fileTooLarge);
      payload.file = { name: file.name, type: file.type, data: await readFileAsDataUrl(file) };
    }
    // Up to 10 MB may take minutes on slow mobile data.
    return API.put(`/student/assignments/${assignmentId}/submission`, payload, { timeout: 5 * 60_000 });
  },

  saveAvatar: (avatar) => API.put("/auth/me", { avatar: avatar || null }, { timeout: 5 * 60_000 }).then((response) => response.data.data),
  submitConcern: (concern) => API.post("/support-concerns", concern),

  lesson: (lessonId) => API.get(`/student/lessons/${lessonId}`).then((response) => response.data.data),
  completeLesson: (lessonId) => API.post(`/student/lessons/${lessonId}/complete`),
  finishModule: (moduleId) => API.post(`/student/modules/${moduleId}/finish`),
  // answers: the chosen choice index for every question, in order.
  startQuiz: (lessonId) => API.post(`/student/lessons/${lessonId}/quiz/start`).then((response) => response.data.data),
  submitQuiz: (lessonId, answers) =>
    API.post(`/student/lessons/${lessonId}/quiz`, { answers }).then((response) => response.data.data),
};
