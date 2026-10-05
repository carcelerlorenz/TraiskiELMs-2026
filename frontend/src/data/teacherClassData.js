import { getSchoolCalendarDate } from "../utils/dateTime";
import { courseAssignments } from "./assignmentData";

const teacherMockToday = getSchoolCalendarDate();

function relativeTeacherDate(daysFromToday, options = {}) {
  const date = new Date(teacherMockToday);
  date.setDate(date.getDate() + daysFromToday);
  return new Intl.DateTimeFormat("en-US", {
    month: options.longMonth ? "long" : "short",
    day: "numeric",
    ...(options.includeYear ? { year: "numeric" } : {}),
  }).format(date);
}

const studentNames = [
  "Andrea Santos",
  "Miguel Reyes",
  "Bea Villanueva",
  "Juan Cruz",
  "Mika Torres",
  "Joshua Cruz",
  "Nicole Ramos",
  "Luis Navarro",
  "Carlo Mendoza",
  "Angela Flores",
  "Paolo Garcia",
  "Sofia Castillo",
  "Daniel Bautista",
  "Rina Mercado",
  "Gabriel Aquino",
  "Faith Ramirez",
  "Marco Villanueva",
  "Liza Navarro",
  "Noel Santos",
  "Trisha Mendoza",
  "Adrian Velasco",
  "Camille Reyes",
  "Nathan Cruz",
  "Jasmine Garcia",
  "Patrick Flores",
  "Elaine Ramos",
  "Vincent Torres",
  "Hannah Lim",
  "Kevin Dizon",
  "Alyssa Fernandez",
  "Jerome Pascual",
  "Clarisse Tan",
];

const subjectAssignments = {
  ORALCOM: [
    "Speech Outline",
    "Impromptu Speech",
    "Audience Analysis Worksheet",
  ],
  GENMATH: [
    "Functions Problem Set",
    "Graphing Performance Task",
    "Quarter Skills Check",
  ],
  ELS: [
    "Earth Systems Activity",
    "Mineral Identification Report",
    "Ecosystem Analysis",
  ],
  PERDEV: [
    "Personal Growth Journal",
    "Career Reflection",
    "Wellness Action Plan",
  ],
};

const assignmentConfigs = [
  {
    due: relativeTeacherDate(3, { includeYear: true }),
    missing: 4,
    late: 3,
    graded: 20,
  },
  {
    due: relativeTeacherDate(7, { includeYear: true }),
    missing: 2,
    late: 2,
    graded: 22,
  },
  {
    due: relativeTeacherDate(12, { includeYear: true }),
    missing: 5,
    late: 1,
    graded: 18,
  },
];

const subjectModuleTopics = {
  ORALCOM: [
    [
      "Communication Foundations",
      "Models, elements, and purposes of communication",
    ],
    [
      "Speech Context and Styles",
      "Applying appropriate language in different situations",
    ],
    [
      "Effective Speech Delivery",
      "Organization, confidence, voice, and audience awareness",
    ],
  ],
  GENMATH: [
    [
      "Functions and Their Graphs",
      "Representing and evaluating real-life functions",
    ],
    ["Rational Functions", "Equations, inequalities, domains, and ranges"],
    [
      "Financial Mathematics",
      "Interest, annuities, and practical applications",
    ],
  ],
  ELS: [
    [
      "Earth Systems",
      "Interactions among the geosphere, atmosphere, and hydrosphere",
    ],
    ["Earth Materials", "Minerals, rocks, and internal processes"],
    ["Life Processes", "Cells, organisms, ecosystems, and biodiversity"],
  ],
  PERDEV: [
    ["Knowing Oneself", "Self-awareness, strengths, and areas for growth"],
    [
      "Adolescent Development",
      "Developmental tasks and responsible decision-making",
    ],
    [
      "Career and Well-being",
      "Goals, relationships, stress, and future planning",
    ],
  ],
};

function summarizeAssignment(assignment, submissions) {
  const submitted = submissions.filter(
    (item) => item.status !== "Missing",
  ).length;
  const missing = submissions.filter(
    (item) => item.status === "Missing",
  ).length;
  const late = submissions.filter((item) => item.isLate).length;
  const graded = submissions.filter((item) => item.status === "Graded").length;

  return {
    ...assignment,
    submissions,
    submitted,
    missing,
    late,
    graded,
    ungraded: submitted - graded,
  };
}

export function gradeClassSubmission(
  assignments,
  { assignmentId, submissionId, score, feedback },
) {
  return assignments.map((assignment) => {
    if (assignment.id !== assignmentId) return assignment;

    const submissions = assignment.submissions.map((submission) =>
      submission.id === submissionId
        ? { ...submission, status: "Graded", grade: score, feedback }
        : submission,
    );

    return summarizeAssignment(assignment, submissions);
  });
}

function makeSubmissions(studentCount, config, assignmentIndex, title) {
  const statuses = Array(studentCount).fill("Submitted");

  if (assignmentIndex === 0 && studentCount === 32) {
    [3, 29, 30, 31].forEach((index) => {
      statuses[index] = "Missing";
    });
    [1, 23, 24].forEach((index) => {
      statuses[index] = "Late";
    });
    [2, ...Array.from({ length: 19 }, (_, index) => index + 4)].forEach(
      (index) => {
        statuses[index] = "Graded";
      },
    );
  } else {
    const firstMissingIndex = studentCount - config.missing;
    const firstLateIndex = firstMissingIndex - config.late;
    statuses.fill("Missing", firstMissingIndex);
    statuses.fill("Late", firstLateIndex, firstMissingIndex);
    statuses.fill("Graded", 0, config.graded);
  }

  const filePrefix = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return studentNames.slice(0, studentCount).map((name, index) => {
    const status = statuses[index];
    const isMissing = status === "Missing";
    const isLate = status === "Late";
    const isGraded = status === "Graded";
    const submittedAt =
      index === 0
        ? `${relativeTeacherDate(0, { longMonth: true })}, 8:32 AM`
        : index === 1
          ? "Yesterday"
          : index % 2
            ? `${relativeTeacherDate(-1, { longMonth: true })}, 4:15 PM`
            : `${relativeTeacherDate(-1, { longMonth: true })}, 2:45 PM`;

    return {
      id: index + 1,
      name,
      status,
      isLate,
      submittedAt: isMissing ? "-" : submittedAt,
      fileName: isMissing
        ? null
        : `${filePrefix}-${name.toLowerCase().replaceAll(" ", "-")}.pdf`,
      grade: isGraded ? (index === 2 ? 95 : 84 + (index % 13)) : null,
      feedback: "",
    };
  });
}

export function getClassAssignments(subject, section) {
  const linkedAssignments = courseAssignments[subject.code];
  const titles = linkedAssignments?.map((assignment) => assignment.title) ?? subjectAssignments[subject.code] ?? [
    "Written Activity",
    "Performance Task",
    "Quarter Assessment",
  ];

  return titles.map((title, index) => {
    const config = assignmentConfigs[index];
    const missing = Math.min(config.missing, Math.max(1, section.students - 1));
    const late = Math.min(config.late, Math.max(0, section.students - missing));
    const graded = Math.min(config.graded, section.students - missing - late);
    const submissions = makeSubmissions(
      section.students,
      { missing, late, graded },
      index,
      title,
    );
    return summarizeAssignment(
      {
        id: `${subject.id}-${section.id}-${index + 1}`,
        title,
        due: linkedAssignments?.[index]?.due ?? config.due,
        maxPoints: linkedAssignments?.[index]?.maxScore ?? 100,
      },
      submissions,
    );
  });
}

export function getClassModules(subject) {
  const topics = subjectModuleTopics[subject.code] ?? [
    ["Course Foundations", "Introduction to the subject and its core concepts"],
    ["Guided Learning", "Lessons, examples, and practice activities"],
    ["Application and Review", "Performance tasks and assessment preparation"],
  ];

  return topics.map(([title, description], index) => ({
    id: `${subject.id}-module-${index + 1}`,
    number: index + 1,
    title,
    description,
    published: index < 2,
    lessons: [
      `${index + 1}.1 Lesson Guide`,
      `${index + 1}.2 Learning Activity`,
      `${index + 1}.3 Knowledge Check`,
    ],
  }));
}

export function getClassAnnouncements(subject, section) {
  const now = Date.now();
  return [
    {
      id: `${subject.id}-${section.id}-announcement-1`,
      title: "Welcome to the class workspace",
      message: `Please review the first ${subject.name} module and check the posted deadlines.`,
      postedAt: "Just now",
      createdAt: now - 45 * 60_000,
    },
    {
      id: `${subject.id}-${section.id}-announcement-2`,
      title: "Assignment reminder",
      message:
        "Bring your notes next meeting and submit pending work before the deadline.",
      postedAt: "Yesterday",
      createdAt: now - 24 * 60 * 60_000,
    },
  ];
}
