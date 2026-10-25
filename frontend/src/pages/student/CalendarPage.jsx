import { useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import CalendarBoard from "../../components/CalendarBoard";
import { useStudentData } from "../../contexts/studentData";
import useCurrentTime from "../../hooks/useCurrentTime";
import { getSchoolDateParts } from "../../utils/dateTime";

// The student's deadlines on the calendar's kinds.
const kindOf = { online_quiz: "quiz", assignment: "assignment", exam: "exam" };

// The student's calendar: assignment and online quiz deadlines of their
// subjects, and their own private notes.
function CalendarPage({ initialSelectedDate, onBack }) {
  const { calendarEvents } = useStudentData();
  const today = getSchoolDateParts(useCurrentTime());

  const eventsForMonth = useCallback(
    (year, monthIndex) =>
      calendarEvents
        .filter((event) => event.date?.getFullYear() === year && event.date?.getMonth() === monthIndex)
        .map((event) => ({
          id: event.id,
          year,
          monthIndex,
          day: event.date.getDate(),
          kind: kindOf[event.kind] ?? "assignment",
          chip: event.title,
          title: event.title,
          // The status only when it adds something ("Assignment (graded)").
          subtitle: [event.course, ["Assignment due", "Online quiz"].includes(event.type) ? "" : event.type].filter(Boolean).join(" • "),
          time: event.time,
        })),
    [calendarEvents],
  );

  return (
    <div className="space-y-5">
      <section className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-stone-200 bg-white text-stone-600 shadow-sm transition hover:border-school-red hover:bg-school-red hover:text-white"
          aria-label="Back to dashboard"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-school-red">
            Schedule
          </p>
          <h1 className="mt-1 text-2xl font-bold text-stone-900 sm:text-3xl">
            Academic calendar
          </h1>
        </div>
      </section>

      <CalendarBoard
        today={{ year: today.year, monthIndex: today.monthIndex, day: today.day }}
        initialDate={initialSelectedDate && { year: initialSelectedDate.year, monthIndex: initialSelectedDate.monthIndex, day: initialSelectedDate.day }}
        eventsForMonth={eventsForMonth}
        legendKinds={["assignment", "quiz"]}
        emptyHint="No deadlines this day."
      />
    </div>
  );
}

export default CalendarPage;
