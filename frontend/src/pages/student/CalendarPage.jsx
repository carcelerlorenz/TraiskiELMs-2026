import { useCallback, useMemo } from "react";
import { ArrowLeft } from "lucide-react";
import CalendarBoard from "../../components/CalendarBoard";
import { useStudentData } from "../../contexts/studentData";
import useCurrentTime from "../../hooks/useCurrentTime";
import { getSchoolDateParts } from "../../utils/dateTime";
import { clock, inClassRange, useSchedule } from "../../utils/schedule";

// The student's deadlines on the calendar's kinds.
const kindOf = { online_quiz: "quiz", assignment: "assignment", exam: "exam" };

// Where every kind of calendar item goes, in one place, so the month grid,
// the week view, the agenda and the "Selected date" panel all agree:
//   class          the subject, on its Modules tab
//   assignment     that assignment inside its subject
//   online quiz    the quiz's lesson inside its subject
//   personal note  handled by the calendar itself (it opens for editing)
// Anything with no subject to open gets no destination, and the calendar
// shows its details instead of a dead card.
function calendarItemLink(event, subjectByCode) {
  const subject = subjectByCode.get(event.code);
  if (!subject) return null;
  if (event.assignmentId) return { subject, tab: "Assignments", open: { assignmentId: event.assignmentId } };
  if (event.lessonId) return { subject, tab: "Modules", open: { lessonId: event.lessonId } };
  if (event.kind === "class") return { subject, tab: "Modules", open: null };
  return null;
}

// The student's calendar: their section's classes, assignment and online
// quiz deadlines of their subjects, and their own private notes.
function CalendarPage({ initialSelectedDate, onNavigate, onBack }) {
  const { calendarEvents, enrolledSubjects } = useStudentData();
  const today = getSchoolDateParts(useCurrentTime());
  const { slots } = useSchedule();
  const subjectByCode = useMemo(
    () => new Map(enrolledSubjects.map((subject) => [subject.code, subject])),
    [enrolledSubjects],
  );

  // Classes repeat every week between the 2nd Term's dates (utils/schedule).
  const classEvents = useCallback(
    (year, monthIndex) => {
      const days = new Date(year, monthIndex + 1, 0).getDate();
      return slots
        .filter((slot) => slot.kind !== "break")
        .flatMap((slot) =>
          Array.from({ length: days }, (_, index) => index + 1)
            .filter((day) => new Date(year, monthIndex, day).getDay() === slot.weekday && inClassRange(year, monthIndex, day))
            .map((day) => {
              const time = `${clock(slot.start)} – ${clock(slot.end)}`;
              const subtitle = [slot.kind === "asynchronous" ? "Asynchronous" : "", slot.room, slot.teacher].filter(Boolean).join(" • ");
              const link = calendarItemLink({ kind: "class", code: slot.code }, subjectByCode);
              return {
                id: `class-${slot.id}-${year}-${monthIndex}-${day}`,
                year,
                monthIndex,
                day,
                kind: "class",
                chip: slot.code,
                title: slot.label || slot.subject,
                subtitle,
                time,
                // "BIO2 – Biology 2 · 7:00 – 9:00 AM · Room 2A"
                tooltip: [`${slot.code} – ${slot.label || slot.subject}`, time, slot.room].filter(Boolean).join(" · "),
                onOpen: link && onNavigate
                  ? () => onNavigate("Modules", link.subject, link.tab, link.open)
                  : undefined,
                // Nothing to open (a subject this student is not in): the
                // calendar shows what it knows instead of a dead card.
                details: link ? null : { title: slot.label || slot.subject, lines: [subtitle, time].filter(Boolean) },
              };
            }),
        );
    },
    [slots, subjectByCode, onNavigate],
  );

  const eventsForMonth = useCallback(
    (year, monthIndex) => [
      ...classEvents(year, monthIndex),
      ...calendarEvents
        .filter((event) => event.date?.getFullYear() === year && event.date?.getMonth() === monthIndex)
        .map((event) => {
          const link = calendarItemLink(event, subjectByCode);
          return {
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
            // What hovering its chip in the grid shows.
            tooltip: [event.title, event.course].filter(Boolean).join(" – "),
            onOpen: link && onNavigate
              ? () => onNavigate("Modules", link.subject, link.tab, link.open)
              : undefined,
            details: link ? null : { title: event.title, lines: [event.course, event.type, event.time, event.notes].filter(Boolean) },
          };
        }),
    ],
    [calendarEvents, classEvents, subjectByCode, onNavigate],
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
