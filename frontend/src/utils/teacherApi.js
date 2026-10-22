import API from "./api";
import { formatSchoolDate, schoolTimeZone } from "./dateTime";
import { enrolledSubjects } from "../data/courseData";
import { apiErrorMessage } from "./adminApi";
import { readFileAsDataUrl } from "./sharedApi";

// Teacher portal <-> backend. `buildTeacherData` turns the /teacher/overview
// payload into the same shapes the teacher pages used to import from the
// mock data files (teacherSubjects, getClassAssignments, ...).

export const gradingPeriods = [
  "Prelim",
  "Midterm",
  "Pre-final",
  "Final",
];

export const masteryThresholds = {
  mastered: 85,
  proficient: 75,
  developing: 60,
};

export { apiErrorMessage };

const subjectImages = Object.fromEntries(
  enrolledSubjects.map((subject) => [subject.name.toLowerCase(), subject.image]),
);

function subjectImage(subjectId, name) {
  return (
    subjectImages[name.toLowerCase()] ??
    enrolledSubjects[subjectId % enrolledSubjects.length].image
  );
}

const formatDue = (value) =>
  formatSchoolDate(new Date(value), { month: "short", day: "numeric", year: "numeric" });

const formatDateTime = (value) =>
  formatSchoolDate(new Date(value), {
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

// yyyy-mm-ddThh:mm in school time, for <input type="datetime-local">.
export function toDateTimeInput(value) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: schoolTimeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(value))
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

// The datetime-local value is school (Manila, UTC+8) time; send it with that offset.
const fromDateTimeInput = (value) => `${value}:00+08:00`;

function hasStudentWork(submission) {
  return Boolean(submission.file_name || submission.submission_text);
}

const joinedAfterDeadline = (student, assignment) =>
  Boolean(student.enrolledAt && assignment.due_date) && new Date(student.enrolledAt) > new Date(assignment.due_date);

function toSubmission(student, record, assignment) {
  if (!record) {
    const beforeDeadline = Boolean(assignment.due_date) && new Date(assignment.due_date) > new Date();
    return {
      id: student.user_id,
      name: student.name,
      status: beforeDeadline ? "Not submitted" : "Missing",
      isLate: false,
      submittedAt: "-",
      fileName: null,
      filePath: null,
      text: "",
      grade: null,
      feedback: "",
    };
  }

  const turnedIn = hasStudentWork(record);
  // Saved when the work was submitted, so a later deadline change does not
  // change it; older rows fall back to comparing with today's deadline.
  const isLate = turnedIn && (record.late === null || record.late === undefined
    ? new Date(record.submitted_at) > new Date(assignment.due_date)
    : Boolean(record.late));
  const graded = record.status === "checked";
  return {
    id: student.user_id,
    submissionId: record.submission_id,
    name: student.name,
    // A grade entered without student work (e.g. from the gradebook) counts as graded.
    status: graded ? "Graded" : isLate ? "Late" : "Submitted",
    isLate,
    submittedAt: turnedIn ? formatDateTime(record.submitted_at) : "-",
    submittedAtTime: turnedIn ? new Date(record.submitted_at).getTime() : 0,
    fileName: record.file_name ?? null,
    filePath: record.file_path ?? null,
    text: record.submission_text ?? "",
    grade: record.score === null ? null : Number(record.score),
    feedback: record.feedback ?? "",
  };
}

function summarizeAssignment(assignment, submissions) {
  const submitted = submissions.filter((item) => !["Missing", "Not submitted"].includes(item.status)).length;
  const graded = submissions.filter((item) => item.status === "Graded").length;
  return {
    ...assignment,
    submissions,
    submitted,
    missing: submissions.filter((item) => item.status === "Missing").length,
    late: submissions.filter((item) => item.isLate).length,
    graded,
    ungraded: submitted - graded,
  };
}

function getMasteryStatus(percentage) {
  if (percentage >= masteryThresholds.mastered) return "Mastered";
  if (percentage >= masteryThresholds.proficient) return "Proficient";
  if (percentage >= masteryThresholds.developing) return "Developing";
  return "Needs Improvement";
}

export function getStudentAverage(student, assessments) {
  const graded = student.scores.reduce(
    (summary, score, index) =>
      score === null
        ? summary
        : {
            earned: summary.earned + score,
            possible: summary.possible + assessments[index].maxScore,
          },
    { earned: 0, possible: 0 },
  );
  return graded.possible ? Math.round((graded.earned / graded.possible) * 100) : null;
}

export function buildTeacherData(overview) {
  const rosterByClass = {};
  for (const row of overview.roster) {
    (rosterByClass[row.class_id] ??= []).push({
      user_id: row.user_id,
      name: `${row.first_name} ${row.last_name}`.trim(),
      firstName: row.first_name ?? "",
      lastName: row.last_name ?? "",
      lrn: row.lrn ?? "",
      enrolledAt: row.enrolled_at ?? null,
    });
  }

  const submissionsByAssignment = {};
  for (const row of overview.submissions) {
    (submissionsByAssignment[row.assignment_id] ??= {})[row.student_id] = row;
  }

  // Given assignments drive every class page; pre-made ones (not given yet:
  // no deadline, hidden from students) wait in their module until given.
  const assignmentsByClass = {};
  const premadeByClass = {};
  const assignmentById = {};
  for (const row of overview.assignments) {
    if (!row.assigned_at) {
      const premade = {
        id: row.assignment_id,
        classId: row.class_id,
        moduleId: row.module_id,
        title: row.title,
        description: row.description ?? "",
        maxPoints: row.max_points,
        gradingPeriod: row.grading_period,
        competency: row.competency ?? "",
        given: false,
      };
      (premadeByClass[row.class_id] ??= []).push(premade);
      assignmentById[row.assignment_id] = premade;
      continue;
    }
    const roster = rosterByClass[row.class_id] ?? [];
    const records = submissionsByAssignment[row.assignment_id] ?? {};
    const assignment = summarizeAssignment(
      {
        id: row.assignment_id,
        classId: row.class_id,
        title: row.title,
        description: row.description ?? "",
        due: formatDue(row.due_date),
        dueDate: row.due_date,
        maxPoints: row.max_points,
        gradingPeriod: row.grading_period,
        competency: row.competency ?? "",
        adminStatus: row.status,
        moduleId: row.module_id,
        allowLate: row.allow_late === undefined ? true : Boolean(row.allow_late),
        given: true,
      },
      // A student who joined after the deadline was never given it (students
      // do not see it either), so they are left off unless they have work.
      roster
        .filter((student) => records[student.user_id] || !joinedAfterDeadline(student, row))
        .map((student) => toSubmission(student, records[student.user_id], row)),
    );
    (assignmentsByClass[row.class_id] ??= []).push(assignment);
    assignmentById[row.assignment_id] = assignment;
  }

  // Each module's lesson pages, in order (module_lessons rows).
  const sectionsByModule = {};
  for (const row of overview.lessons ?? []) {
    (sectionsByModule[row.module_id] ??= []).push({
      id: row.lesson_id,
      title: row.title,
      kind: row.kind,
      questionCount: Number(row.question_count ?? 0),
      assignmentId: row.assignment_id,
      // Knowledge checks: timer (minutes) and deadline, or null.
      timeLimitMinutes: row.time_limit_minutes ?? null,
      dueAt: row.due_at ?? null,
      maxAttempts: row.max_attempts ?? null,
      // The linked assignment (given or pre-made); null if archived.
      assignment: row.assignment_id ? assignmentById[row.assignment_id] ?? null : null,
    });
  }

  const materialsByModule = {};
  for (const row of overview.materials ?? []) {
    (materialsByModule[row.module_id] ??= []).push({ id: row.material_id, title: row.title, name: row.file_name, size: row.file_size });
  }
  const modulesByClass = {};
  for (const row of overview.modules) {
    const list = (modulesByClass[row.class_id] ??= []);
    list.push({
      id: row.module_id,
      number: list.length + 1,
      title: row.title,
      description: row.description ?? "",
      lessons: Array.isArray(row.lessons) ? row.lessons : [],
      sections: sectionsByModule[row.module_id] ?? [],
      handout: row.handout_name ? { name: row.handout_name, size: row.handout_size } : null,
      // The teacher's own files (PowerPoints, extra handouts).
      materials: materialsByModule[row.module_id] ?? [],
      gradingPeriod: row.grading_period ?? gradingPeriods[0],
      published: Boolean(row.published),
      adminStatus: row.status,
    });
  }

  const announcementsByClass = {};
  for (const row of overview.announcements) {
    (announcementsByClass[row.class_id] ??= []).push({
      id: row.announcement_id,
      title: row.title,
      message: row.content,
      createdAt: new Date(row.created_at).getTime(),
      postedAt: formatDue(row.created_at),
    });
  }

  const subjectsById = new Map();
  for (const row of overview.classes) {
    if (!subjectsById.has(row.subject_id)) {
      subjectsById.set(row.subject_id, {
        id: row.subject_id,
        name: row.subject_name,
        code: row.subject_code,
        image: subjectImage(row.subject_id, row.subject_name),
        sections: [],
      });
    }
    const assignments = assignmentsByClass[row.class_id] ?? [];
    subjectsById.get(row.subject_id).sections.push({
      id: row.class_id,
      name: row.name,
      students: (rosterByClass[row.class_id] ?? []).length,
      pending: assignments.reduce((total, item) => total + item.ungraded, 0),
      schedule: row.schedule || "Schedule to be announced",
    });
  }

  const teacherSubjects = [...subjectsById.values()].map((subject) => ({
    ...subject,
    studentCount: subject.sections.reduce((total, section) => total + section.students, 0),
    pendingCount: subject.sections.reduce((total, section) => total + section.pending, 0),
  }));

  const getClassAssignments = (subject, section) => assignmentsByClass[section.id] ?? [];
  const getClassModules = (subject, section) => modulesByClass[section?.id] ?? [];
  const getModulesByClassId = (classId) => modulesByClass[classId] ?? [];
  const archivedModulesByClass = {};
  for (const row of overview.archivedModules ?? []) {
    (archivedModulesByClass[row.class_id] ??= []).push({ id: row.module_id, title: row.title, gradingPeriod: row.grading_period, archivedAt: row.updated_at });
  }
  const getClassArchivedModules = (section) => archivedModulesByClass[section?.id] ?? [];
  const getClassPremade = (section) => premadeByClass[section?.id] ?? [];
  const getClassAnnouncements = (subject, section) => announcementsByClass[section.id] ?? [];
  const getClassRoster = (section) => rosterByClass[section.id] ?? [];

  // Grading periods the teacher has hidden from a class's students.
  const hiddenTerms = new Set((overview.hiddenTerms ?? []).map((row) => `${row.class_id}:${row.grading_period}`));
  const isTermHidden = (section, period) => hiddenTerms.has(`${section.id}:${period}`);

  // Who finished a module: each student's lessons done (same rules as the
  // student's own progress) and when they pressed "Finish module".
  const progressByLessonStudent = Object.fromEntries(
    (overview.lessonProgress ?? []).map((row) => [`${row.lesson_id}:${row.student_id}`, row]),
  );
  const finishedByModuleStudent = Object.fromEntries(
    (overview.moduleCompletions ?? []).map((row) => [`${row.module_id}:${row.student_id}`, row.finished_at]),
  );
  const getModuleProgress = (section, module) => {
    // Activities count once their assignment is given, as students see them.
    const lessons = module.sections.filter((lesson) => !lesson.assignmentId || lesson.assignment?.given);
    return getClassRoster(section).map((student) => {
      const done = lessons.filter((lesson) => {
        const progress = progressByLessonStudent[`${lesson.id}:${student.user_id}`];
        if (lesson.kind === "activity" && lesson.assignment) {
          const status = lesson.assignment.submissions.find((item) => item.id === student.user_id)?.status;
          return status === "Submitted" || status === "Late" || status === "Graded";
        }
        if (lesson.kind === "quiz" && lesson.questionCount > 0) return (progress?.attempts ?? 0) > 0;
        return Boolean(progress?.completed_at);
      }).length;
      const finishedAt = finishedByModuleStudent[`${module.id}:${student.user_id}`] ?? null;
      return {
        id: student.user_id,
        name: student.name,
        lastName: student.lastName,
        done,
        total: lessons.length,
        finishedAt,
        status: finishedAt ? "Finished" : done === 0 ? "Not started" : done === lessons.length ? "Not finished yet" : "In progress",
      };
    });
  };

  const findSection = (subjectId, sectionId) => {
    const subject = teacherSubjects.find((item) => item.id === subjectId);
    const section = subject?.sections.find((item) => item.id === sectionId);
    return subject && section ? { subject, section } : null;
  };

  const getTeacherScheduleForDate = (date = new Date()) => {
    const weekday = new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      timeZone: schoolTimeZone,
    }).format(date);
    return teacherSubjects
      .flatMap((subject) =>
        subject.sections.map((section) => {
          const [days = "", time = ""] = section.schedule.split("•");
          return {
            time: time.trim(),
            subject: subject.name,
            section: section.name,
            subjectData: subject,
            sectionData: section,
            matchesDay: days.includes(weekday),
          };
        }),
      )
      .filter((item) => item.matchesDay && item.time)
      .sort(
        (a, b) =>
          new Date(`2000-01-01 ${a.time}`).getTime() -
          new Date(`2000-01-01 ${b.time}`).getTime(),
      );
  };

  // Recent student work for the dashboard's submission queue.
  const teacherSubmissions = teacherSubjects
    .flatMap((subject) =>
      subject.sections.flatMap((section) =>
        getClassAssignments(subject, section).flatMap((assignment) =>
          assignment.submissions
            .filter((submission) => submission.submittedAtTime)
            .map((submission) => ({
              id: `${assignment.id}:${submission.id}`,
              student: submission.name,
              activity: assignment.title,
              subject: subject.name,
              section: section.name,
              submittedAt: submission.submittedAt,
              timestamp: submission.submittedAtTime,
              status: submission.status === "Graded"
                ? "Graded"
                : submission.isLate ? "Late" : "Ungraded",
              subjectData: subject,
              sectionData: section,
              assignmentId: assignment.id,
            })),
        ),
      ),
    )
    .sort((a, b) => b.timestamp - a.timestamp);

  const allAssignments = Object.values(assignmentsByClass).flat();
  const totalSlots = allAssignments.reduce((total, item) => total + item.submissions.length, 0);
  const teacherDashboardStats = {
    activeClasses: teacherSubjects.reduce((total, subject) => total + subject.sections.length, 0),
    totalStudents: teacherSubjects.reduce((total, subject) => total + subject.studentCount, 0),
    toGrade: teacherSubjects.reduce((total, subject) => total + subject.pendingCount, 0),
    submissionRate: totalSlots
      ? Math.round((allAssignments.reduce((total, item) => total + item.submitted, 0) / totalSlots) * 100)
      : 0,
  };

  // Gradebook: the class's assignments in one grading period, scored per student.
  const getGradebookData = (subject, section, period) => {
    const assignments = getClassAssignments(subject, section).filter(
      (assignment) => assignment.gradingPeriod === period,
    );
    const assessments = assignments.map((assignment) => ({
      id: assignment.id,
      name: assignment.title,
      maxScore: assignment.maxPoints,
      competency: assignment.competency,
    }));
    const students = getClassRoster(section).map((student) => ({
      id: student.user_id,
      name: student.name,
      lrn: student.lrn,
      scores: assignments.map(
        (assignment) =>
          assignment.submissions.find((submission) => submission.id === student.user_id)?.grade ?? null,
      ),
    }));
    return { assessments, students };
  };

  // Mastery: assignments grouped by the learning competency the teacher set on them.
  const getMasteryData = (subject, section, period = gradingPeriods[0]) => {
    const { assessments, students } = getGradebookData(subject, section, period);
    const competencies = [
      ...new Set(assessments.map((assessment) => assessment.competency || "General")),
    ];

    return competencies.map((name) => {
      const indexes = assessments
        .map((assessment, index) => ((assessment.competency || "General") === name ? index : -1))
        .filter((index) => index >= 0);
      const studentPercentages = students.map((student) => {
        const result = indexes.reduce(
          (summary, index) =>
            student.scores[index] === null
              ? summary
              : {
                  earned: summary.earned + student.scores[index],
                  possible: summary.possible + assessments[index].maxScore,
                },
          { earned: 0, possible: 0 },
        );
        return result.possible ? Math.round((result.earned / result.possible) * 100) : null;
      });
      const graded = studentPercentages.filter((value) => value !== null);
      // No graded work yet: there is nothing to measure, which is not 0%.
      const percentage = graded.length
        ? Math.round(graded.reduce((total, value) => total + value, 0) / graded.length)
        : null;

      return {
        id: `${section.id}-${name}`,
        name,
        percentage,
        status: percentage === null ? "No grades yet" : getMasteryStatus(percentage),
        linkedAssessments: indexes.map((index) => assessments[index]),
        students: students.map((student, index) => ({
          id: student.id,
          name: student.name,
          percentage: studentPercentages[index],
          status: studentPercentages[index] === null ? "No grades yet" : getMasteryStatus(studentPercentages[index]),
        })),
        studentsBelowMastery: studentPercentages.filter(
          (value) => value !== null && value < masteryThresholds.proficient,
        ).length,
        studentsWithEvidence: graded.length,
        totalStudents: students.length,
      };
    });
  };

  return {
    teacherSubjects,
    teacherSubmissions,
    teacherDashboardStats,
    findSection,
    getClassAssignments,
    getClassModules,
    getClassArchivedModules,
    getModulesByClassId,
    getClassPremade,
    getClassAnnouncements,
    getClassRoster,
    isTermHidden,
    getModuleProgress,
    getTeacherScheduleForDate,
    getGradebookData,
    getMasteryData,
  };
}

export const emptyOverview = {
  hiddenTerms: [],
  materials: [],
  lessonProgress: [],
  moduleCompletions: [],
  classes: [],
  roster: [],
  assignments: [],
  submissions: [],
  modules: [],
  lessons: [],
  announcements: [],
};

export const teacherRequests = {
  overview: () => API.get("/teacher/overview").then((response) => response.data.data),
  profile: () => API.get("/auth/me").then((response) => response.data.data),
  saveProfile: (profile) =>
    API.put("/auth/me", {
      contact_number: profile.phone,
      office_hours: profile.officeHours,
      bio: profile.bio,
      ...(profile.avatar !== undefined && { avatar: profile.avatar || null }),
    }, { timeout: 5 * 60_000 }).then((response) => response.data.data),

  createAssignment: (classId, form) =>
    API.post(`/teacher/classes/${classId}/assignments`, assignmentPayload(form)),
  updateAssignment: (assignmentId, form) =>
    API.put(`/teacher/assignments/${assignmentId}`, assignmentPayload(form)),
  archiveAssignment: (assignmentId) => API.patch(`/teacher/assignments/${assignmentId}/archive`),
  setTermHidden: (classId, period, hidden) =>
    API.put(`/teacher/classes/${classId}/hidden-terms/${encodeURIComponent(period)}`, { hidden }),
  giveAssignment: (assignmentId, { dueDate, maxPoints, allowLate }) =>
    API.patch(`/teacher/assignments/${assignmentId}/give`, {
      due_date: fromDateTimeInput(dueDate),
      max_points: Number(maxPoints),
      allow_late: allowLate !== false,
    }),
  // minutes: a whole number or null; dueDate: a datetime-local value or "".
  saveQuizSettings: (lessonId, { minutes, dueDate, attempts }) =>
    API.patch(`/teacher/lessons/${lessonId}/quiz-settings`, {
      time_limit_minutes: minutes,
      due_at: dueDate ? fromDateTimeInput(dueDate) : null,
      max_attempts: attempts ?? null,
    }),
  takeBackAssignment: (assignmentId) => API.patch(`/teacher/assignments/${assignmentId}/take-back`),
  // One request for all the students: { sent, skipped } (skipped = blocked chats).
  messageStudents: (assignmentId, studentIds, body) =>
    API.post(`/teacher/assignments/${assignmentId}/message`, { student_ids: studentIds, body }).then((response) => response.data.data),
  // basedOn: the grade time this teacher saw (null if ungraded), so the server
  // can refuse when another teacher graded it in the meantime.
  saveGrade: (assignmentId, studentId, score, feedback, basedOn) =>
    API.put(`/teacher/assignments/${assignmentId}/grades/${studentId}`, { score, feedback, based_on: basedOn ?? null }),

  createModule: (classId, form) => API.post(`/teacher/classes/${classId}/modules`, modulePayload(form)),
  updateModule: (moduleId, changes) => API.put(`/teacher/modules/${moduleId}`, changes),
  archiveModule: (moduleId) => API.patch(`/teacher/modules/${moduleId}/archive`),
  restoreModule: (moduleId) => API.patch(`/teacher/modules/${moduleId}/restore`),
  lesson: (lessonId) => API.get(`/teacher/lessons/${lessonId}`).then((response) => response.data.data),
  // The caller checks the size first (see maxUploadBytes in sharedApi).
  saveHandout: async (moduleId, file) => {
    const data = await readFileAsDataUrl(file);
    return API.put(
      `/teacher/modules/${moduleId}/handout`,
      { file: { name: file.name, type: file.type, data } },
      { timeout: 5 * 60_000 },
    );
  },
  removeHandout: (moduleId) => API.delete(`/teacher/modules/${moduleId}/handout`),
  addMaterial: async (moduleId, title, file) => {
    const data = await readFileAsDataUrl(file);
    return API.post(
      `/teacher/modules/${moduleId}/materials`,
      { title, file: { name: file.name, type: file.type, data } },
      { timeout: 5 * 60_000 },
    );
  },
  removeMaterial: (materialId) => API.delete(`/teacher/materials/${materialId}`),

  postAnnouncement: (section, title, message) =>
    API.post("/announcements", {
      title,
      content: message,
      audience: section.name,
      class_id: section.id,
    }),
  removeAnnouncement: (announcementId) =>
    API.patch(`/announcements/${announcementId}/status`, { status: "hidden" }),

  submitConcern: (concern) => API.post("/support-concerns", concern),
};

// `moduleId` and `give` apply when creating: the module it belongs to, and
// whether to give it now (false keeps it pre-made, with no deadline).
function assignmentPayload(form) {
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    due_date: form.dueDate ? fromDateTimeInput(form.dueDate) : null,
    max_points: Number(form.maxPoints),
    grading_period: form.gradingPeriod,
    competency: form.competency.trim(),
    module_id: form.moduleId ? Number(form.moduleId) : null,
    give: form.give !== false,
    allow_late: form.allowLate !== false,
  };
}

function modulePayload(form) {
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    lessons: form.lessons.split("\n").map((line) => line.trim()).filter(Boolean),
    grading_period: form.gradingPeriod,
    published: Boolean(form.published),
  };
}
