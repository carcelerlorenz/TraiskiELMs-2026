import TeacherPageHeader from "../../components/TeacherPageHeader";
import useCurrentTime from "../../hooks/useCurrentTime";
import { getSchoolDateParts } from "../../utils/dateTime";
import { clock, sectionLabel, useSchedule, weekdayNames } from "../../utils/schedule";

// My Schedule (students and teachers): the week, Monday to Friday, from the
// school's schedule. Classes are solid cards, asynchronous time is lighter
// with a dashed border, breaks are grey. On a phone the days stack.
const cardStyles = {
  class: "border-stone-200 bg-white text-stone-800",
  asynchronous: "border-dashed border-stone-300 bg-amber-50/60 text-stone-700",
  break: "border-transparent bg-stone-100 text-stone-500",
};

function MySchedule({ role = "student" }) {
  const { slots, sections } = useSchedule();
  const now = getSchoolDateParts(useCurrentTime());
  const today = new Date(now.year, now.monthIndex, now.day).getDay();
  const mine = [...new Set(slots.map((slot) => slot.section))];
  const room = sections.find((section) => mine.includes(section.name))?.room;

  return (
    <div className="space-y-5">
      <TeacherPageHeader
        eyebrow="Schedule"
        title="My Schedule"
        description={
          role === "teacher"
            ? "Your weekly classes, Monday to Friday."
            : `${mine.map(sectionLabel).join(", ") || "Your section"}${room ? ` · ${room}` : ""}. Your weekly classes, Monday to Friday.`
        }
      />

      {!slots.length ? (
        <section className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <p className="font-semibold text-stone-800">No schedule yet</p>
          <p className="mt-1 text-sm text-stone-500">Your classes appear here once the school adds the schedule.</p>
        </section>
      ) : (
        <>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-stone-600" aria-label="Legend">
            <span className="flex items-center gap-2"><i className="h-3 w-5 rounded border border-stone-300 bg-white" />Class</span>
            <span className="flex items-center gap-2"><i className="h-3 w-5 rounded border border-dashed border-stone-300 bg-amber-50" />Asynchronous</span>
            <span className="flex items-center gap-2"><i className="h-3 w-5 rounded bg-stone-100" />Break</span>
          </div>
          <section className="grid grid-cols-1 gap-3 md:grid-cols-5" aria-label="Weekly timetable">
            {[1, 2, 3, 4, 5].map((weekday) => (
              <div key={weekday} className={`min-w-0 rounded-2xl border p-2.5 shadow-sm ${today === weekday ? "border-school-red/40 bg-red-50/40" : "border-stone-200 bg-[#fffaf2]"}`}>
                <h2 className="flex items-center justify-between px-1.5 pb-2 text-sm font-bold text-stone-800">
                  {weekdayNames[weekday]}
                  {today === weekday && <span className="rounded-full bg-school-red px-2 py-0.5 text-[11px] font-semibold text-white">Today</span>}
                </h2>
                <ul className="space-y-2">
                  {slots.filter((slot) => slot.weekday === weekday).map((slot) => (
                    <li key={slot.id} className={`rounded-xl border px-3 py-2 ${cardStyles[slot.kind]}`}>
                      <p className="text-xs font-semibold tabular-nums">{clock(slot.start)} – {clock(slot.end)}</p>
                      {slot.kind === "break" ? (
                        <p className="text-sm font-semibold">Break</p>
                      ) : (
                        <>
                          <p className="break-words text-sm font-semibold leading-snug">{slot.label || slot.subject}</p>
                          <p className="mt-0.5 text-xs text-stone-500">
                            {slot.kind === "asynchronous" ? "Asynchronous" : slot.room}
                            {role === "teacher" ? ` · ${slot.section}` : slot.teacher ? ` · ${slot.teacher}` : ""}
                          </p>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}

export default MySchedule;
