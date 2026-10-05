import { getSchoolCalendarDate } from "../utils/dateTime";

const mockToday = getSchoolCalendarDate();

function relativeDate(daysFromToday, includeYear = true) {
  const date = new Date(mockToday);
  date.setDate(date.getDate() + daysFromToday);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(includeYear ? { year: "numeric" } : {}),
  }).format(date);
}

const assignmentDates = {
  completedStart: relativeDate(-14, false),
  completedDue: relativeDate(-7),
  activeStart: relativeDate(-2, false),
  activeDue: relativeDate(3),
  upcomingStart: relativeDate(5, false),
  upcomingDue: relativeDate(10),
};

const task = (
  id,
  title,
  start,
  due,
  maxScore,
  status = "To submit",
  score = null,
) => ({
  id,
  title,
  start,
  due,
  status,
  score,
  maxScore,
  type: "File upload",
  instructions: `Complete ${title.toLowerCase()} using the instructions discussed in class. Show your work clearly and upload one PDF copy before the deadline.`,
});

export const courseAssignments = {
  ORALCOM: [
    task(1, "Speech Outline", assignmentDates.completedStart, assignmentDates.completedDue, 50, "Graded", 45),
    task(2, "Audience Analysis Worksheet", assignmentDates.activeStart, assignmentDates.activeDue, 100),
    task(
      3,
      "Prepared Speech Performance",
      assignmentDates.upcomingStart,
      assignmentDates.upcomingDue,
      75,
      "Upcoming",
    ),
  ],
  GENMATH: [
    task(1, "Functions Problem Set", assignmentDates.completedStart, assignmentDates.completedDue, 50, "Graded", 44),
    task(2, "Graphing Worksheet", assignmentDates.activeStart, assignmentDates.activeDue, 100),
    task(
      3,
      "Business Math Performance Task",
      assignmentDates.upcomingStart,
      assignmentDates.upcomingDue,
      75,
      "Upcoming",
    ),
  ],
  ELS: [
    task(1, "Earth Systems Activity", assignmentDates.completedStart, assignmentDates.completedDue, 40, "Graded", 36),
    task(2, "Mineral Identification Report", assignmentDates.activeStart, assignmentDates.activeDue, 100),
    task(3, "Ecosystem Investigation", assignmentDates.upcomingStart, assignmentDates.upcomingDue, 80, "Upcoming"),
  ],
  PERDEV: [
    task(1, "Personal Timeline", assignmentDates.completedStart, assignmentDates.completedDue, 50, "Graded", 47),
    task(2, "Self-Concept Reflection", assignmentDates.activeStart, assignmentDates.activeDue, 60),
    task(3, "Career Development Plan", assignmentDates.upcomingStart, assignmentDates.upcomingDue, 100, "Upcoming"),
  ],
  PRECAL: [
    task(
      1,
      "Conic Sections Worksheet",
      assignmentDates.completedStart,
      assignmentDates.completedDue,
      50,
      "Graded",
      45,
    ),
    task(2, "Circle Equations Practice", assignmentDates.completedStart, assignmentDates.completedDue, 75, "Graded", 68),
    task(3, "Parabola Problem Set", assignmentDates.activeStart, assignmentDates.activeDue, 100),
    task(4, "Ellipse and Hyperbola Quiz", assignmentDates.activeStart, assignmentDates.activeDue, 100),
    task(5, "Analytic Geometry Task", assignmentDates.upcomingStart, assignmentDates.upcomingDue, 75, "Upcoming"),
  ],
  GENBIO1: [
    task(1, "Cell Structure Lab Report", assignmentDates.completedStart, assignmentDates.completedDue, 50, "Graded", 46),
    task(2, "Microscopy Activity", assignmentDates.activeStart, assignmentDates.activeDue, 100),
    task(
      3,
      "Cell Transport Investigation",
      assignmentDates.upcomingStart,
      assignmentDates.upcomingDue,
      75,
      "Upcoming",
    ),
  ],
};

export const deadlineDates = [
  assignmentDates.activeDue.replace(/,\s*\d{4}$/, ""),
  assignmentDates.upcomingDue.replace(/,\s*\d{4}$/, ""),
];
