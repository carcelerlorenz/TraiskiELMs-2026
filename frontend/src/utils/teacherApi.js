import API from "./api";
import { formatDate, formatDateTime, schoolTimeZone } from "./dateTime";
import { enrolledSubjects } from "../data/courseData";
import { apiErrorMessage } from "./adminApi";
import { readFileAsDataUrl } from "./sharedApi";
import { gradeTotals, workStatus } from "./grading";
import { competencyKey, masteryLevel, masteryThresholds } from "./mastery";
import { currentGradingPeriod, gradingPeriods } from "./gradingPeriods";
import { quizPayload } from "./quiz";

// Teacher portal <-> backend. `buildTeacherData` turns the /teacher/overview
// payload into the same shapes the teacher pages used to import from the
// mock data files (teacherSubjects, getClassAssignments, ...).

export { currentGradingPeriod, gradingPeriods, knownGradingPeriod } from "./gradingPeriods";

export { masteryThresholds } from "./mastery";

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

const formatDue = formatDate;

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
  return Boolean(submission.file_name || submission.submission_text || submission.quiz_answers);
}

const joinedAfterDeadline = (student, assignment) =>
  Boolean(student.enrolledAt && assignment.due_date) && new Date(student.enrolledAt) > new Date(assignment.due_date);

// A student's row in assignment_extensions: the teacher opened the
// assignment again for them (until their own deadline) or closed it for them.
function toExtension(row) {
  if (!row) return null;
  return {
    status: row.status,
    note: row.teacher_note ?? "",
    openUntil: row.open_until ?? null,
    openUntilText: row.open_until ? formatDateTime(row.open_until) : "",
    // Opened and not over yet: the work is not missing, just not due.
    open: row.status === "open" && Boolean(row.open_until) && new Date(row.open_until) > new Date(),
  };
}

function toSubmission(student, record, assignment, previousAttempts = [], extensionRow = null) {
  const extension = toExtension(extensionRow);
  if (!record) {
    const beforeDeadline = Boolean(assignment.due_date) && new Date(assignment.due_date) > new Date();
    return {
      id: student.user_id,
      name: student.name,
      extension,
      status: beforeDeadline || extension?.open ? "Not submitted" : "Missing",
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
    extension,
    // A grade entered without student work (e.g. from the gradebook) counts as graded.
    status: graded ? "Graded" : isLate ? "Late" : "Submitted",
    isLate,
    submittedAt: turnedIn ? formatDateTime(record.submitted_at) : "-",
    submittedAtTime: turnedIn ? new Date(record.submitted_at).getTime() : 0,
    fileName: record.file_name ?? null,
    filePath: record.file_path ?? null,
    fileSize: record.file_size ?? null,
    text: record.submission_text ?? "",
    attempts: record.attempts ?? 0,
    // Earlier attempts, kept when the student submitted again.
    previousAttempts,
    grade: record.score === null ? null : Number(record.score),
    rubricScores: record.rubric_scores ?? null,
    // A quiz: what the student answered and the points each answer earned.
    quizAnswers: record.quiz_answers ?? null,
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

// A student's gradebook average, by the shared rule in utils/grading.
export function getStudentAverage(student, assessments) {
  return gradeTotals(
    student.cells.map((cell, index) => ({ ...cell, maxScore: assessments[index].maxScore })),
  ).percent;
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

  const extensionsByAssignment = {};
  for (const row of overview.extensions ?? []) {
    (extensionsByAssignment[row.assignment_id] ??= {})[row.student_id] = row;
  }

  const attemptsBySubmission = {};
  for (const row of overview.attempts ?? []) {
    (attemptsBySubmission[row.submission_id] ??= []).push({
      attemptNo: row.attempt_no,
      text: row.submission_text ?? "",
      fileName: row.file_name ?? null,
      fileSize: row.file_size ?? null,
      submittedAt: row.submitted_at ? formatDateTime(row.submitted_at) : "-",
      late: Boolean(row.late),
    });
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
        submissionType: row.submission_type ?? "text_file",
        rubric: row.rubric ?? null,
        kind: row.kind ?? "activity",
        quiz: row.quiz ?? null,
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
        // When students can start submitting (null = as soon as given).
        opensAt: row.opens_at ?? null,
        opens: row.opens_at ? formatDateTime(row.opens_at) : "",
        maxPoints: row.max_points,
        gradingPeriod: row.grading_period,
        competency: row.competency ?? "",
        submissionType: row.submission_type ?? "text_file",
        rubric: row.rubric ?? null,
        kind: row.kind ?? "activity",
        quiz: row.quiz ?? null,
        adminStatus: row.status,
        moduleId: row.module_id,
        allowLate: row.allow_late === undefined ? true : Boolean(row.allow_late),
        given: true,
      },
      // A student who joined after the deadline was never given it (students
      // do not see it either), so they are left off unless they have work.
      roster
        .filter((student) => records[student.user_id] || !joinedAfterDeadline(student, row))
        .map((student) => toSubmission(
          student,
          records[student.user_id],
          row,
          attemptsBySubmission[records[student.user_id]?.submission_id] ?? [],
          extensionsByAssignment[row.assignment_id]?.[student.user_id],
        )),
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
      // The sources of the module's materials, one per line.
      references: row.reference_list ? row.reference_list.split("\n") : [],
      lessons: Array.isArray(row.lessons) ? row.lessons : [],
      sections: sectionsByModule[row.module_id] ?? [],
      handout: row.handout_name ? { name: row.handout_name, size: row.handout_size } : null,
      // The teacher's own files (PowerPoints, extra handouts).
      materials: materialsByModule[row.module_id] ?? [],
      gradingPeriod: row.grading_period ?? gradingPeriods[0],
      published: Boolean(row.published),
      adminStatus: row.status,
      position: row.position,
      // Set when the teacher uploaded a cover picture (changes with it).
      coverVersion: row.cover_version ?? null,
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
      due: assignment.due,
      // Graded on the grading page (a level per criterion), not typed here.
      hasRubric: Boolean(assignment.rubric),
    }));
    const students = getClassRoster(section).map((student) => {
      // One cell per assignment: its state (see workStatus) and the score.
      const cells = assignments.map((assignment) => {
        const record = assignment.submissions.find((submission) => submission.id === student.user_id);
        // Only handed-in work can be graded (the pencil shows for it alone).
        return { status: workStatus(record), score: record?.grade ?? null, turnedIn: Boolean(record?.submittedAtTime) };
      });
      return {
        id: student.user_id,
        name: student.name,
        lrn: student.lrn,
        cells,
        scores: cells.map((cell) => cell.score),
      };
    });
    return { assessments, students };
  };

  // Mastery (utils/mastery): the class's competencies in one grading period.
  // A competency's class percent averages the students with counted work in
  // it; overall class mastery averages the competencies. Built from the
  // gradebook, so it changes as soon as a grade is saved.
  const getMasteryData = (subject, section, period = currentGradingPeriod()) => {
    const { assessments, students } = getGradebookData(subject, section, period);
    const groups = new Map();
    const untagged = [];
    assessments.forEach((assessment, index) => {
      const key = competencyKey(assessment.competency);
      if (!key) {
        untagged.push(assessment);
        return;
      }
      if (!groups.has(key)) groups.set(key, { key, name: assessment.competency.trim(), indexes: [] });
      groups.get(key).indexes.push(index);
    });

    const competencies = [...groups.values()].map(({ key, name, indexes }) => {
      const rows = students
        .map((student) => {
          const items = indexes.map((index) => ({ ...student.cells[index], maxScore: assessments[index].maxScore }));
          const { percent } = gradeTotals(items);
          return {
            id: student.id,
            name: student.name,
            // Joined after every linked activity was due: not part of it.
            assigned: items.some((item) => item.status !== "notAssigned"),
            percentage: percent,
            level: masteryLevel(percent),
          };
        })
        .filter((row) => row.assigned);
      const counted = rows.filter((row) => row.percentage !== null);
      const percentage = counted.length
        ? Math.round(counted.reduce((total, row) => total + row.percentage, 0) / counted.length)
        : null;
      return {
        id: `${section.id}-${key}`,
        key,
        name,
        percentage,
        level: masteryLevel(percentage),
        linkedAssessments: indexes.map((index) => assessments[index]),
        students: rows,
        studentsCounted: counted.length,
        totalStudents: rows.length,
        studentsBelow: counted.filter((row) => row.percentage < masteryThresholds.proficient).length,
        // Fewer than half the students counted: the percent may still change a lot.
        thin: counted.length > 0 && counted.length < rows.length / 2,
      };
    });
    const measured = competencies.filter((item) => item.percentage !== null);
    const overall = measured.length
      ? Math.round(measured.reduce((total, item) => total + item.percentage, 0) / measured.length)
      : null;
    // Students with at least one counted (graded or missing) competency activity.
    const studentsWithGrades = new Set(
      competencies.flatMap((item) => item.students.filter((row) => row.percentage !== null).map((row) => row.id)),
    ).size;
    return { competencies, untagged, overall, studentsWithGrades, students: students.map(({ id, name }) => ({ id, name })) };
  };

  // Learning competencies already used in each subject (by any teacher), one
  // spelling each, for the assignment form's list.
  const competenciesBySubject = {};
  for (const row of overview.competencies ?? []) {
    const key = competencyKey(row.competency);
    if (!key) continue;
    const list = (competenciesBySubject[row.subject_id] ??= new Map());
    if (!list.has(key)) list.set(key, row.competency.trim());
  }
  const getSubjectCompetencies = (subjectId) =>
    [...(competenciesBySubject[subjectId]?.values() ?? [])].sort((a, b) => a.localeCompare(b));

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
    getSubjectCompetencies,
  };
}

export const emptyOverview = {
  competencies: [],
  attempts: [],
  hiddenTerms: [],
  materials: [],
  lessonProgress: [],
  moduleCompletions: [],
  classes: [],
  roster: [],
  assignments: [],
  submissions: [],
  extensions: [],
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
  giveAssignment: (assignmentId, { dueDate, opensAt, maxPoints, allowLate }) =>
    API.patch(`/teacher/assignments/${assignmentId}/give`, {
      due_date: fromDateTimeInput(dueDate),
      opens_at: opensAt ? fromDateTimeInput(opensAt) : null,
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
  // action: open | close | clear for the chosen students; openUntil: a
  // datetime-local value. Resolves to { count, skipped } (skipped: already submitted).
  setExtensions: (assignmentId, studentIds, action, { openUntil, note } = {}) =>
    API.put(`/teacher/assignments/${assignmentId}/extensions`, {
      action,
      student_ids: studentIds,
      ...(action === "open" && { open_until: fromDateTimeInput(openUntil) }),
      ...(note && { note }),
    }).then((response) => response.data.data),
  // One request for all the students: { sent, skipped } (skipped = blocked chats).
  messageStudents: (assignmentId, studentIds, body) =>
    API.post(`/teacher/assignments/${assignmentId}/message`, { student_ids: studentIds, body }).then((response) => response.data.data),
  // basedOn: the grade time this teacher saw (null if ungraded), so the server
  // can refuse when another teacher graded it in the meantime.
  // With a rubric the server splits the score over its criteria.
  saveGrade: (assignmentId, studentId, score, feedback, basedOn) =>
    API.put(`/teacher/assignments/${assignmentId}/grades/${studentId}`, { score, feedback, based_on: basedOn ?? null }),

  createModule: (classId, form) => API.post(`/teacher/classes/${classId}/modules`, modulePayload(form)),
  updateModule: (moduleId, changes) => API.put(`/teacher/modules/${moduleId}`, changes),
  archiveModule: (moduleId) => API.patch(`/teacher/modules/${moduleId}/archive`),
  restoreModule: (moduleId) => API.patch(`/teacher/modules/${moduleId}/restore`),
  lesson: (lessonId) => API.get(`/teacher/lessons/${lessonId}`).then((response) => response.data.data),
  // A module's knowledge-check questions, to add to a quiz.
  quizBank: (moduleId) => API.get(`/teacher/modules/${moduleId}/quiz-bank`).then((response) => response.data.data),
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
  // image: the cropped picture as a data URL (the server resizes it).
  saveCover: (moduleId, image) => API.put(`/teacher/modules/${moduleId}/cover`, { image }, { timeout: 5 * 60_000 }),
  removeCover: (moduleId) => API.delete(`/teacher/modules/${moduleId}/cover`),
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
    opens_at: form.dueDate && form.opensAt ? fromDateTimeInput(form.opensAt) : null,
    max_points: Number(form.maxPoints),
    grading_period: form.gradingPeriod,
    competency: form.competency.trim(),
    submission_type: form.submissionType,
    module_id: form.moduleId ? Number(form.moduleId) : null,
    give: form.give !== false,
    allow_late: form.allowLate !== false,
    // undefined = keep the saved rubric, null = the pre-made one (see utils/rubric).
    ...(form.rubric !== undefined && { rubric: form.rubric }),
    // A quiz: its questions (the points are their total).
    ...(form.kind === "quiz" && { kind: "quiz", quiz: quizPayload(form.quiz) }),
  };
}

function modulePayload(form) {
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    lessons: form.lessons.split("\n").map((line) => line.trim()).filter(Boolean),
    grading_period: form.gradingPeriod,
    published: Boolean(form.published),
    references: form.references,
  };
}
