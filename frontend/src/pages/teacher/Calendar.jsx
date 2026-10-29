import { useCallback } from "react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import CalendarBoard from "../../components/CalendarBoard";
import { useTeacherData } from "../../contexts/teacherData";
import useCurrentTime from "../../hooks/useCurrentTime";
import { getMonthMeta, getSchoolDateParts } from "../../utils/dateTime";
import { inClassRange, useSchedule } from "../../utils/schedule";

const weekdayIndexes = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const atSchoolTime = (value) =>
  new Date(value).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });

// The teacher's calendar: class meetings, assignment and online quiz
// deadlines of their classes, and their own private notes.
function TeacherCalendar({ onOpenClass, initialSelectedDate = null }) {
  const { teacherSubjects, getClassAssignments, getClassModules } = useTeacherData();
  const today = getSchoolDateParts(useCurrentTime());
  // Classes repeat weekly between the 2nd Term's dates; redraws once they load.
  useSchedule();

  const eventsForMonth = useCallback(
    (year, monthIndex) => {
      const month = getMonthMeta(year, monthIndex);
      const inMonth = (parts) => parts.year === year && parts.monthIndex === monthIndex;
      return teacherSubjects.flatMap((subject) =>
        subject.sections.flatMap((section) => {
          const [days = "", time = ""] = section.schedule.split("•");
          const meetingDays = Object.entries(weekdayIndexes)
            .filter(([label]) => days.includes(label))
            .map(([, index]) => index);
          const classes = Array.from({ length: month.days }, (_, index) => index + 1)
            .filter((day) => meetingDays.includes(new Date(year, monthIndex, day).getDay()) && inClassRange(year, monthIndex, day))
            .map((day) => ({
              id: `class-${section.id}-${year}-${monthIndex}-${day}`,
              year,
              monthIndex,
              day,
              kind: "class",
              chip: subject.code,
              title: subject.name,
              subtitle: section.name,
              time: time.trim(),
              sortTime: "00",
              onOpen: () => onOpenClass(subject, section, "Overview"),
            }));
          const assignments = getClassAssignments(subject, section)
            .filter((assignment) => assignment.dueDate)
            .map((assignment) => ({ assignment, parts: getSchoolDateParts(new Date(assignment.dueDate)) }))
            .filter(({ parts }) => inMonth(parts))
            .map(({ assignment, parts }) => ({
              id: `assignment-${assignment.id}`,
              ...parts,
              kind: "assignment",
              chip: assignment.title,
              title: assignment.title,
              subtitle: `${section.name} • ${subject.name}`,
              time: atSchoolTime(assignment.dueDate),
              onOpen: () => onOpenClass(subject, section, "Assignments", assignment.id),
            }));
          const quizzes = getClassModules(subject, section).flatMap((module) =>
            module.sections
              .filter((lesson) => lesson.kind === "quiz" && lesson.questionCount > 0 && lesson.dueAt)
              .map((lesson) => ({ lesson, parts: getSchoolDateParts(new Date(lesson.dueAt)) }))
              .filter(({ parts }) => inMonth(parts))
              .map(({ lesson, parts }) => ({
                id: `quiz-${lesson.id}`,
                year: parts.year,
                monthIndex: parts.monthIndex,
                day: parts.day,
                kind: "quiz",
                chip: lesson.title,
                title: lesson.title,
                subtitle: `${section.name} • ${subject.name}`,
                time: atSchoolTime(lesson.dueAt),
                onOpen: () => onOpenClass(subject, section, "Modules"),
              })),
          );
          return [...classes, ...quizzes, ...assignments];
        }),
      );
    },
    [getClassAssignments, getClassModules, onOpenClass, teacherSubjects],
  );

  return (
    <div className="space-y-5">
      <TeacherPageHeader
        eyebrow="Academic schedule"
        title="Calendar"
        description="Your classes, assignment and online quiz deadlines, and your own private notes. Open an item to go to its class."
      />
      <CalendarBoard
        today={{ year: today.year, monthIndex: today.monthIndex, day: today.day }}
        initialDate={initialSelectedDate && { year: initialSelectedDate.year, monthIndex: initialSelectedDate.monthIndex, day: initialSelectedDate.day }}
        eventsForMonth={eventsForMonth}
        legendKinds={["class", "assignment", "quiz"]}
        emptyHint="No classes or deadlines."
      />
    </div>
  );
}

export default TeacherCalendar;
