import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import { useTeacherData } from "../../contexts/teacherData";
import useCurrentTime from "../../hooks/useCurrentTime";
import {
  getMonthMeta,
  getSchoolDateParts,
  parsePortalDate,
  shiftMonth,
} from "../../utils/dateTime";
import { eventKindStyles } from "../../utils/calendarEvents";

const weekdayIndexes = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function TeacherCalendar({ onOpenClass, initialSelectedDate = null }) {
  const { teacherSubjects, getClassAssignments, getClassModules } = useTeacherData();
  const currentTime = useCurrentTime();
  const today = getSchoolDateParts(currentTime);
  // Opened from a day on the dashboard calendar: start on that month and day.
  const [calendarOffset, setCalendarOffset] = useState(() =>
    initialSelectedDate
      ? (initialSelectedDate.year - today.year) * 12 + (initialSelectedDate.monthIndex - today.monthIndex)
      : 0,
  );
  const [selection, setSelection] = useState(() =>
    initialSelectedDate
      ? { monthKey: `${initialSelectedDate.year}-${initialSelectedDate.monthIndex}`, day: initialSelectedDate.day }
      : null,
  );
  const safeCalendarOffset = Number.isInteger(calendarOffset)
    ? calendarOffset
    : 0;
  const calendarView = shiftMonth(
    today.year,
    today.monthIndex,
    safeCalendarOffset,
  );
  const month = getMonthMeta(calendarView.year, calendarView.monthIndex);
  const monthKey = `${month.year}-${month.monthIndex}`;
  const selectedDay =
    selection &&
    typeof selection === "object" &&
    selection.monthKey === monthKey
      ? selection.day
      : safeCalendarOffset === 0
        ? today.day
        : 1;
  const assignmentEvents = useMemo(
    () =>
      teacherSubjects.flatMap((subject) =>
        subject.sections.flatMap((section) =>
          getClassAssignments(subject, section).map((assignment) => {
            const dueDate = parsePortalDate(assignment.due, month.year);
            return {
              id: assignment.id,
              type: "assignment",
              year: dueDate?.getFullYear(),
              monthIndex: dueDate?.getMonth(),
              day: dueDate?.getDate(),
              subject,
              section,
              assignment,
            };
          }),
        ),
      ),
    [getClassAssignments, month.year, teacherSubjects],
  );
  const classEvents = useMemo(
    () =>
      teacherSubjects.flatMap((subject) =>
        subject.sections.flatMap((section) => {
          const [days = "", time = ""] = section.schedule.split("•");
          const scheduledWeekdays = Object.entries(weekdayIndexes)
            .filter(([label]) => days.includes(label))
            .map(([, index]) => index);

          return Array.from({ length: month.days }, (_, index) => index + 1)
            .filter((day) =>
              scheduledWeekdays.includes(
                new Date(month.year, month.monthIndex, day).getDay(),
              ),
            )
            .map((day) => ({
              id: `class-${subject.id}-${section.id}-${month.year}-${month.monthIndex}-${day}`,
              type: "class",
              year: month.year,
              monthIndex: month.monthIndex,
              day,
              time: time.trim(),
              subject,
              section,
            }));
        }),
      ),
    [month.days, month.monthIndex, month.year, teacherSubjects],
  );
  // Online quiz deadlines (knowledge checks with a deadline) in the teacher's modules.
  const quizEvents = useMemo(
    () =>
      teacherSubjects.flatMap((subject) =>
        subject.sections.flatMap((section) =>
          getClassModules(subject, section).flatMap((module) =>
            module.sections
              .filter((lesson) => lesson.kind === "quiz" && lesson.questionCount > 0 && lesson.dueAt)
              .map((lesson) => {
                const due = new Date(lesson.dueAt);
                return {
                  ...getSchoolDateParts(due),
                  id: `quiz-${lesson.id}`,
                  type: "quiz",
                  title: lesson.title,
                  time: due.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" }),
                  subject,
                  section,
                };
              }),
          ),
        ),
      ),
    [getClassModules, teacherSubjects],
  );
  const events = [...quizEvents, ...classEvents, ...assignmentEvents].filter(
    (event) => event.subject && event.section,
  );
  const chipStyle = (event) =>
    event.type === "class" ? "bg-school-red text-white" : event.type === "quiz" ? eventKindStyles.online_quiz : "bg-amber-100 text-stone-800";
  const chipLabel = (event) =>
    event.type === "class" ? event.subject.code : event.type === "quiz" ? event.title : event.assignment.title;
  const selectedEvents = events.filter(
    (event) =>
      event.year === month.year &&
      event.monthIndex === month.monthIndex &&
      event.day === selectedDay,
  );
  const cells = [
    ...Array(month.firstWeekday).fill(null),
    ...Array.from({ length: month.days }, (_, index) => index + 1),
  ];

  const changeMonth = (direction) => {
    setCalendarOffset((current) =>
      (Number.isInteger(current) ? current : 0) + direction,
    );
    setSelection(null);
  };

  return (
    <div className="space-y-5">
      <TeacherPageHeader
        eyebrow="Academic schedule"
        title="Calendar"
        description="View teaching sessions, assignment deadlines and online quiz deadlines, then jump directly to the selected class workspace."
      />
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <article className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => changeMonth(-1)}
              className="grid h-10 w-10 place-items-center rounded-xl border border-stone-200 text-stone-600 hover:bg-amber-50"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="text-center">
              <p className="text-xs font-black uppercase tracking-wider text-school-red">
                {month.year}
              </p>
              <h2 className="text-xl font-black text-stone-900">
                {month.name}
              </h2>
            </div>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => changeMonth(1)}
              className="grid h-10 w-10 place-items-center rounded-xl border border-stone-200 text-stone-600 hover:bg-amber-50"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-7 text-center text-xs font-black uppercase text-stone-400 sm:mt-6 sm:text-xs">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <span key={day} className="py-2">
                {day}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, index) => {
              if (!day) return <span key={`blank-${index}`} />;
              const dayEvents = events.filter(
                (event) =>
                  event.year === month.year &&
                  event.monthIndex === month.monthIndex &&
                  event.day === day,
              );
              return (
                <button
                  key={day}
                  type="button"
                  aria-label={`Select ${month.name} ${day}, ${month.year}${dayEvents.length ? `, ${dayEvents.length} scheduled` : ""}`}
                  onClick={() => setSelection({ monthKey, day })}
                  className={`relative min-h-14 overflow-hidden rounded-lg border p-1.5 text-left transition sm:min-h-24 sm:rounded-xl sm:p-2 ${selectedDay === day ? "border-school-red bg-red-50" : "border-stone-100 hover:border-school-gold hover:bg-amber-50"}`}
                >
                  <b
                    className={`text-sm ${selectedDay === day ? "text-school-red" : "text-stone-700"}`}
                  >
                    {day}
                  </b>
                  {dayEvents.length > 0 && (
                    <span className="mt-1 flex gap-0.5 sm:hidden" aria-hidden="true">
                      {dayEvents.slice(0, 3).map((event) => (
                        <span
                          key={`${event.type}-${event.id}-marker`}
                          className={`h-1.5 w-1.5 rounded-full ${event.type === "class" ? "bg-school-red" : event.type === "quiz" ? "bg-violet-500" : "bg-school-gold"}`}
                        />
                      ))}
                    </span>
                  )}
                  {dayEvents.slice(0, 3).map((event) => (
                    <span
                      key={`${event.type}-${event.id}`}
                      className={`mt-1 hidden truncate rounded px-1.5 py-1 text-xs font-bold sm:block ${chipStyle(event)}`}
                    >
                      {chipLabel(event)}
                    </span>
                  ))}
                  {dayEvents.length > 3 && (
                    <span className="mt-1 hidden text-xs font-bold text-stone-400 sm:block">
                      +{dayEvents.length - 3} more
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </article>
        <aside className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="border-b border-stone-100 p-5">
            <p className="text-xs font-black uppercase tracking-wider text-school-red">
              Selected date
            </p>
            <h2 className="mt-1 text-xl font-black text-stone-900">
              {month.name} {selectedDay}, {month.year}
            </h2>
          </div>
          <div className="space-y-3 p-4">
            {selectedEvents.map((event) => (
              <button
                key={`${event.type}-${event.id}`}
                type="button"
                onClick={() =>
                  onOpenClass(
                    event.subject,
                    event.section,
                    event.type === "class" ? "Overview" : event.type === "quiz" ? "Modules" : "Assignments",
                    event.assignment?.id,
                  )
                }
                className="group flex w-full gap-3 rounded-xl border border-stone-200 p-4 text-left hover:border-school-red/40 hover:bg-amber-50"
              >
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${event.type === "class" ? "bg-red-50 text-school-red" : event.type === "quiz" ? eventKindStyles.online_quiz : "bg-amber-100 text-stone-800"}`}
                >
                  {event.type === "class" ? (
                    <CalendarDays className="h-5 w-5" />
                  ) : (
                    <Clock3 className="h-5 w-5" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-xs font-black uppercase text-school-red">
                    {event.type === "class"
                      ? "Class schedule"
                      : event.type === "quiz"
                        ? "Online quiz deadline"
                        : "Assignment deadline"}
                  </span>
                  <b className="mt-1 block text-sm text-stone-900">
                    {event.type === "class"
                      ? event.subject.name
                      : event.type === "quiz"
                        ? event.title
                        : event.assignment.title}
                  </b>
                  <span className="mt-1 block text-xs text-stone-500">
                    {event.section.name}
                    {event.time
                      ? ` • ${event.time}`
                      : ` • ${event.subject.name}`}
                  </span>
                </span>
                <ChevronRight className="mt-2 h-4 w-4 text-stone-300 group-hover:text-school-red" />
              </button>
            ))}
            {!selectedEvents.length && (
              <div className="py-12 text-center">
                <CalendarDays className="mx-auto h-9 w-9 text-stone-300" />
                <p className="mt-3 text-sm font-bold text-stone-500">
                  No classes or deadlines scheduled.
                </p>
              </div>
            )}
          </div>
        </aside>
      </section>
    </div>
  );
}

export default TeacherCalendar;
