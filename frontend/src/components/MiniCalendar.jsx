import { useState } from "react";
import useCurrentTime from "../hooks/useCurrentTime";
import { getMonthMeta, getSchoolDateParts, shiftMonth } from "../utils/dateTime";

// The small month calendar on the dashboards. Days in `markedDates`
// ("year-monthIndex-day") get a dot; clicking a day opens the full calendar.
export default function MiniCalendar({ markedDates, onOpenDay }) {
  const currentTime = useCurrentTime(60_000);
  const schoolDate = getSchoolDateParts(currentTime);
  const [calendarOffset, setCalendarOffset] = useState(0);
  const calendarView = shiftMonth(schoolDate.year, schoolDate.monthIndex, calendarOffset);
  const calendar = getMonthMeta(calendarView.year, calendarView.monthIndex);
  const calendarCells = [
    ...Array(calendar.firstWeekday).fill(null),
    ...Array.from({ length: calendar.days }, (_, index) => index + 1),
  ];

  return (
    <article className="rounded-2xl border border-stone-200 bg-stone-50 p-4 shadow-sm">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
          Schedule
        </p>
        <h2 className="mt-1 text-lg font-semibold text-stone-900">
          Calendar
        </h2>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setCalendarOffset((current) => current - 1)}
          aria-label="Previous month"
          className="grid h-8 w-8 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-50"
        >
          ‹
        </button>
        <p className="font-semibold text-stone-800">
          {calendar.name} {calendar.year}
        </p>
        <button
          type="button"
          onClick={() => setCalendarOffset((current) => current + 1)}
          aria-label="Next month"
          className="grid h-8 w-8 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-50"
        >
          ›
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold text-stone-400">
        {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
          <span key={`${day}-${index}`} className="py-2">
            {day}
          </span>
        ))}

        {calendarCells.map((day, index) =>
          day ? (
            <button
              key={day}
              type="button"
              onClick={() => onOpenDay({ year: calendar.year, monthIndex: calendar.monthIndex, day })}
              aria-label={`Open calendar for ${calendar.name} ${day}, ${calendar.year}`}
              className={`relative grid h-7 place-items-center rounded-md text-[11px] transition-colors duration-200 ${
                schoolDate.day === day &&
                schoolDate.monthIndex === calendar.monthIndex &&
                schoolDate.year === calendar.year
                  ? "bg-school-red font-bold text-white"
                  : "text-stone-700 hover:bg-school-red hover:text-white"
              }`}
            >
              {day}
              {markedDates.has(`${calendar.year}-${calendar.monthIndex}-${day}`) && (
                <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-school-gold" />
              )}
            </button>
          ) : (
            <span key={`blank-${index}`} className="h-7" />
          ),
        )}
      </div>
    </article>
  );
}
