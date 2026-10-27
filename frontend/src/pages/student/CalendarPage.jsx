import { useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import CalendarBoard from "../../components/CalendarBoard";
import { useStudentData } from "../../contexts/studentData";
import useCurrentTime from "../../hooks/useCurrentTime";
import { getSchoolDateParts } from "../../utils/dateTime";
import { clock, inClassRange, useSchedule } from "../../utils/schedule";

// The student's deadlines on the calendar's kinds.
const kindOf = { online_quiz: "quiz", assignment: "assignment", exam: "exam" };

// The student's calendar: their section's classes, assignment and online
// quiz deadlines of their subjects, and their own private notes.
function CalendarPage({ initialSelectedDate, onBack }) {
  const { calendarEvents } = useStudentData();
  const today = getSchoolDateParts(useCurrentTime());
  const { slots } = useSchedule();

  // Classes repeat every week between the 2nd Term's dates (utils/schedule).
  const classEvents = useCallback(
    (year, monthIndex) => {
      const days = new Date(year, monthIndex + 1, 0).getDate();
      return slots
        .filter((slot) => slot.kind !== "break")
        .flatMap((slot) =>
          Array.from({ length: days }, (_, index) => index + 1)
            .filter((day) => new Date(year, monthIndex, day).getDay() === slot.weekday && inClassRange(year, monthIndex, day))
            .map((day) => ({
              id: `class-${slot.id}-${year}-${monthIndex}-${day}`,
              year,
              monthIndex,
              day,
              kind: "class",
              chip: slot.code,
              title: slot.label || slot.subject,
              subtitle: [slot.kind === "asynchronous" ? "Asynchronous" : "", slot.room, slot.teacher].filter(Boolean).join(" • "),
              time: `${clock(slot.start)} – ${clock(slot.end)}`,
            })),
        );
    },
    [slots],
  );

  const eventsForMonth = useCallback(
    (year, monthIndex) => [
      ...classEvents(year, monthIndex),
      ...calendarEvents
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
    ],
    [calendarEvents, classEvents],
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
        legendKinds={["class", "assignment", "quiz"]}
        emptyHint="No deadlines."
      />
    </div>
  );
}

export default CalendarPage;
