export const gradingPeriods = [
  "First Quarter",
  "Second Quarter",
  "Third Quarter",
  "Fourth Quarter",
];

const studentRoster = [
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

const assessmentCatalog = {
  ORALCOM: [
    ["Speech Outline", 20],
    ["Delivery Quiz", 15],
    ["Prepared Speech", 50],
    ["Audience Analysis", 20],
    ["Quarter Performance", 50],
  ],
  GENMATH: [
    ["Assignment 1", 20],
    ["Quiz 1", 15],
    ["Performance Task", 50],
    ["Quiz 2", 20],
    ["Quarterly Exam", 50],
  ],
  ELS: [
    ["Earth Systems", 20],
    ["Minerals Quiz", 15],
    ["Lab Report", 50],
    ["Ecosystem Quiz", 20],
    ["Quarterly Exam", 50],
  ],
  PERDEV: [
    ["Reflection 1", 20],
    ["Wellness Quiz", 15],
    ["Growth Journal", 50],
    ["Career Quiz", 20],
    ["Portfolio", 50],
  ],
};

const competencyCatalog = {
  GENMATH: [
    ["functions-graphs", "Functions and Their Graphs", [0, 1]],
    ["rational-functions", "Rational Functions", [0, 2]],
    ["inverse-functions", "Inverse Functions", [1, 2]],
    ["exponential-functions", "Exponential Functions", [2, 3]],
    ["logarithmic-functions", "Logarithmic Functions", [3, 4]],
  ],
  ORALCOM: [
    ["communication-models", "Communication Models and Elements", [0, 1]],
    ["speech-context", "Speech Context and Styles", [0, 2]],
    ["communicative-strategies", "Communicative Strategies", [1, 2]],
    ["speech-writing", "Principles of Speech Writing", [2, 3]],
    ["speech-delivery", "Effective Speech Delivery", [3, 4]],
  ],
  ELS: [
    ["earth-subsystems", "Earth's Subsystems", [0, 1]],
    ["minerals-rocks", "Minerals and Rocks", [0, 2]],
    ["geologic-processes", "Geologic Processes", [1, 2]],
    ["cellular-processes", "Cellular Processes", [2, 3]],
    ["ecosystem-interactions", "Ecosystem Interactions", [3, 4]],
  ],
  PERDEV: [
    ["knowing-oneself", "Knowing Oneself", [0, 1]],
    ["adolescent-development", "Adolescent Development", [0, 2]],
    ["managing-stress", "Managing Stress", [1, 2]],
    ["healthy-relationships", "Healthy Relationships", [2, 3]],
    ["career-development", "Career Development", [3, 4]],
  ],
};

const fallbackAssessments = [
  ["Written Activity", 20],
  ["Knowledge Check", 15],
  ["Performance Task", 50],
  ["Unit Quiz", 20],
  ["Quarterly Assessment", 50],
];

const fallbackCompetencies = [
  ["foundational-knowledge", "Foundational Knowledge", [0, 1]],
  ["conceptual-understanding", "Conceptual Understanding", [0, 2]],
  ["applied-skills", "Applied Skills", [1, 2]],
  ["critical-thinking", "Critical Thinking", [2, 3]],
  ["performance-transfer", "Performance and Transfer", [3, 4]],
];

export const masteryThresholds = {
  mastered: 85,
  proficient: 75,
  developing: 60,
};

export function getGradebookData(
  subject,
  section,
  period,
  scoreOverrides = {},
) {
  const assessments = (assessmentCatalog[subject.code] ?? fallbackAssessments).map(
    ([name, maxScore], index) => ({
      id: `${subject.id}-assessment-${index + 1}`,
      name,
      maxScore,
    }),
  );
  const periodIndex = Math.max(0, gradingPeriods.indexOf(period));
  const contextSeed =
    subject.code.length + section.id.length + periodIndex * 5;

  const students = studentRoster.slice(0, section.students).map((name, index) => {
    const studentId = `${section.id}-student-${index + 1}`;
    const scores = assessments.map((assessment, assessmentIndex) => {
      const scoreKey = getGradebookScoreKey(
        subject.id,
        section.id,
        period,
        studentId,
        assessment.id,
      );
      if (Object.hasOwn(scoreOverrides, scoreKey)) {
        return scoreOverrides[scoreKey];
      }

      const pending =
        (index * 3 + assessmentIndex * 7 + contextSeed) % 23 === 0 ||
        (assessmentIndex === assessments.length - 1 && index >= section.students - 2);

      if (pending) return null;

      const studentVariation =
        ((index * 7 + contextSeed * 3) % 17 - 8) / 100;
      const percentage = Math.max(
        0.45,
        Math.min(0.98, 0.9 - assessmentIndex * 0.09 + studentVariation),
      );
      return Math.min(
        assessment.maxScore,
        Math.round(assessment.maxScore * percentage),
      );
    });

    return {
      id: studentId,
      name,
      scores,
    };
  });

  return { assessments, students };
}

// Frontend mock only. The mapping below demonstrates the intended calculation.
// Production mastery should use backend assessment results mapped to the
// school's official learning competencies instead of this sample catalog.
export function getMasteryData(
  subject,
  section,
  period = gradingPeriods[0],
  scoreOverrides = {},
) {
  const { assessments, students } = getGradebookData(
    subject,
    section,
    period,
    scoreOverrides,
  );
  const competencyDefinitions =
    competencyCatalog[subject.code] ?? fallbackCompetencies;

  return competencyDefinitions.map(([slug, name, assessmentIndexes]) => {
    const linkedAssessments = assessmentIndexes
      .map((index) => assessments[index])
      .filter(Boolean);
    const studentPercentages = students.map((student) => {
      const result = assessmentIndexes.reduce(
        (summary, assessmentIndex) => {
          const score = student.scores[assessmentIndex];
          const assessment = assessments[assessmentIndex];
          if (score === null || !assessment) return summary;
          return {
            earned: summary.earned + score,
            possible: summary.possible + assessment.maxScore,
          };
        },
        { earned: 0, possible: 0 },
      );

      return result.possible
        ? Math.round((result.earned / result.possible) * 100)
        : null;
    });
    const gradedPercentages = studentPercentages.filter(
      (percentage) => percentage !== null,
    );
    const percentage = gradedPercentages.length
      ? Math.round(
          gradedPercentages.reduce((total, value) => total + value, 0) /
            gradedPercentages.length,
        )
      : 0;

    return {
      id: `${subject.id}-${slug}`,
      name,
      percentage,
      status: getMasteryStatus(percentage),
      linkedAssessments,
      studentsBelowMastery: studentPercentages.filter(
        (value) => value !== null && value < masteryThresholds.proficient,
      ).length,
      studentsWithEvidence: gradedPercentages.length,
      totalStudents: students.length,
    };
  });
}

export function getGradebookScoreKey(
  subjectId,
  sectionId,
  period,
  studentId,
  assessmentId,
) {
  return [subjectId, sectionId, period, studentId, assessmentId].join(":");
}

export function getStudentAverage(student, assessments) {
  const gradedScores = student.scores.reduce(
    (summary, score, index) => {
      if (score === null) return summary;
      return {
        earned: summary.earned + score,
        possible: summary.possible + assessments[index].maxScore,
      };
    },
    { earned: 0, possible: 0 },
  );

  return gradedScores.possible
    ? Math.round((gradedScores.earned / gradedScores.possible) * 100)
    : null;
}

function getMasteryStatus(percentage) {
  if (percentage >= masteryThresholds.mastered) return "Mastered";
  if (percentage >= masteryThresholds.proficient) return "Proficient";
  if (percentage >= masteryThresholds.developing) return "Developing";
  return "Needs Improvement";
}
