import { enrolledSubjects } from "./courseData";
import { schoolTimeZone } from "../utils/dateTime";

const subjectImages = Object.fromEntries(
  enrolledSubjects.map((subject) => [subject.name, subject.image]),
);

export const teacherSubjects = [
  {
    id: "oral-communication",
    name: "Oral Communication",
    code: "ORALCOM",
    image: subjectImages["Oral Communication"],
    sections: [
      {
        id: "oral-11a",
        name: "STEM 11-A",
        students: 32,
        pending: 2,
        schedule: "Mon & Wed • 9:30 AM",
      },
      {
        id: "oral-11b",
        name: "STEM 11-B",
        students: 31,
        pending: 2,
        schedule: "Tue & Thu • 10:00 AM",
      },
      {
        id: "oral-11c",
        name: "STEM 11-C",
        students: 30,
        pending: 1,
        schedule: "Wed & Fri • 1:00 PM",
      },
    ],
  },
  {
    id: "general-mathematics",
    name: "General Mathematics",
    code: "GENMATH",
    image: subjectImages["General Mathematics"],
    sections: [
      {
        id: "math-11a",
        name: "STEM 11-A",
        students: 32,
        pending: 2,
        schedule: "Tue & Thu • 8:00 AM",
      },
      {
        id: "math-11b",
        name: "STEM 11-B",
        students: 31,
        pending: 1,
        schedule: "Mon & Wed • 11:00 AM",
      },
    ],
  },
  {
    id: "earth-life-science",
    name: "Earth and Life Science",
    code: "ELS",
    image: subjectImages["Earth and Life Science"],
    sections: [
      {
        id: "els-11a",
        name: "STEM 11-A",
        students: 32,
        pending: 3,
        schedule: "Wed & Fri • 2:00 PM",
      },
      {
        id: "els-11c",
        name: "STEM 11-C",
        students: 30,
        pending: 3,
        schedule: "Tue & Thu • 1:00 PM",
      },
    ],
  },
  {
    id: "personal-development",
    name: "Personal Development",
    code: "PERDEV",
    image: subjectImages["Personal Development"],
    sections: [
      {
        id: "perdev-11a",
        name: "STEM 11-A",
        students: 32,
        pending: 4,
        schedule: "Mon & Fri • 2:00 PM",
      },
    ],
  },
].map((subject) => ({
  ...subject,
  studentCount: subject.sections.reduce(
    (total, section) => total + section.students,
    0,
  ),
  pendingCount: subject.sections.reduce(
    (total, section) => total + section.pending,
    0,
  ),
}));

export const teacherSubmissions = [
  {
    id: 1,
    student: "Andrea Santos",
    activity: "Speech Outline",
    subject: "Oral Communication",
    section: "STEM 11-A",
    submittedAt: "Aug 28, 8:42 AM",
    timestamp: 6,
    status: "Ungraded",
  },
  {
    id: 2,
    student: "Miguel Reyes",
    activity: "Audience Analysis",
    subject: "Oral Communication",
    section: "STEM 11-A",
    submittedAt: "Aug 28, 8:28 AM",
    timestamp: 5,
    status: "Resubmitted",
  },
  {
    id: 3,
    student: "Bea Villanueva",
    activity: "Functions Problem Set",
    subject: "General Mathematics",
    section: "STEM 11-B",
    submittedAt: "Aug 27, 4:15 PM",
    timestamp: 4,
    status: "Ungraded",
  },
  {
    id: 4,
    student: "Joshua Cruz",
    activity: "Earth Systems Activity",
    subject: "Earth and Life Science",
    section: "STEM 11-C",
    submittedAt: "Aug 27, 2:05 PM",
    timestamp: 3,
    status: "Late",
  },
  {
    id: 5,
    student: "Mika Torres",
    activity: "Personal Growth Journal",
    subject: "Personal Development",
    section: "STEM 11-A",
    submittedAt: "Aug 26, 6:40 PM",
    timestamp: 2,
    status: "Graded",
  },
  {
    id: 6,
    student: "Carlo Mendoza",
    activity: "Prepared Speech Draft",
    subject: "Oral Communication",
    section: "STEM 11-C",
    submittedAt: "Aug 26, 3:10 PM",
    timestamp: 1,
    status: "Ungraded",
  },
];

export function getTeacherScheduleForDate(date = new Date()) {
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
    .filter((item) => item.matchesDay)
    .sort(
      (a, b) =>
        new Date(`2000-01-01 ${a.time}`).getTime() -
        new Date(`2000-01-01 ${b.time}`).getTime(),
    );
}

export const todaysSchedule = getTeacherScheduleForDate();

export const teacherAttentionItems = [
  { id: 1, label: "8 students have missing submissions", target: "Students" },
  {
    id: 2,
    label: "General Mathematics assignment is due tomorrow",
    target: "Assignments",
  },
  { id: 3, label: "4 late submissions need review", target: "Assignments" },
];

export const teacherDashboardStats = {
  activeClasses: teacherSubjects.reduce(
    (total, subject) => total + subject.sections.length,
    0,
  ),
  totalStudents: teacherSubjects.reduce(
    (total, subject) => total + subject.studentCount,
    0,
  ),
  toGrade: teacherSubjects.reduce(
    (total, subject) => total + subject.pendingCount,
    0,
  ),
  submissionRate: 92,
};
