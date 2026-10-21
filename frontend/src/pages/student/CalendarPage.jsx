import { useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
} from "lucide-react";
import { useStudentData } from "../../contexts/studentData";
import { eventKindOrder, eventKindStyles } from "../../utils/calendarEvents";
import useCurrentTime from "../../hooks/useCurrentTime";
import {
  getMonthMeta,
  getSchoolDateParts,
  shiftMonth,
} from "../../utils/dateTime";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
// Exams first, then quizzes and the rest.
const byImportance = (a, b) => eventKindOrder.indexOf(a.kind) - eventKindOrder.indexOf(b.kind);

function CalendarPage({ initialSelectedDate, onBack }) {
  const { calendarEvents: allEvents } = useStudentData();
  const calendarEvents = [...allEvents].sort(byImportance);
  const currentTime = useCurrentTime();
  const today = getSchoolDateParts(currentTime);
  const initialMonthOffset = initialSelectedDate
    ? (initialSelectedDate.year - today.year) * 12 +
      initialSelectedDate.monthIndex -
      today.monthIndex
    : 0;
  const [calendarOffset, setCalendarOffset] = useState(initialMonthOffset);
  const [selection, setSelection] = useState(() =>
    initialSelectedDate
      ? {
          monthKey: `${initialSelectedDate.year}-${initialSelectedDate.monthIndex}`,
          day: initialSelectedDate.day,
        }
      : null,
  );
  const safeCalendarOffset = Number.isInteger(calendarOffset)
    ? calendarOffset
    : initialMonthOffset;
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
  const leadingDays = Array(month.firstWeekday).fill(null);
  const monthDays = Array.from({ length: month.days }, (_, index) => index + 1);
  const selectedEvents = calendarEvents.filter(
    (event) =>
      event.date?.getFullYear() === month.year &&
      event.date?.getMonth() === month.monthIndex &&
      event.date?.getDate() === selectedDay,
  );
  const taskDateCount = new Set(
    calendarEvents
      .filter(
        (event) =>
          event.date?.getFullYear() === month.year &&
          event.date?.getMonth() === month.monthIndex,
      )
      .map((event) => event.date.getDate()),
  ).size;
  const selectedDate = new Date(month.year, month.monthIndex, selectedDay);
  const selectedDateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(selectedDate);

  const changeMonth = (amount) => {
    setCalendarOffset((current) =>
      (Number.isInteger(current) ? current : initialMonthOffset) + amount,
    );
    setSelection(null);
  };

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
            Academic Calendar
          </h1>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-4 py-4 sm:px-6 sm:py-5">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-amber-50 text-school-red">
                <CalendarDays className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-stone-500">
                  Month view
                </p>
                <h2 className="text-xl font-bold text-stone-900">
                  {month.name} {month.year}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
                className="grid h-9 w-9 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-amber-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                aria-label="Next month"
                className="grid h-9 w-9 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-amber-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <span className="hidden rounded-full bg-school-gold/15 px-3 py-1.5 text-xs font-bold text-school-red sm:inline-flex">
                {taskDateCount} {taskDateCount === 1 ? "date" : "dates"} with something scheduled
              </span>
            </div>
          </div>

          <div className="p-2 sm:p-5">
            <div>
              <div className="grid grid-cols-7 border-b border-stone-200 text-center text-xs font-bold uppercase tracking-wider text-stone-400">
                {weekdays.map((weekday) => (
                  <div key={weekday} className="py-2 sm:py-3">
                    {weekday}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-0.5 pt-2 sm:gap-1.5">
                {leadingDays.map((_, index) => (
                  <div
                    key={`blank-${index}`}
                    className="min-h-14 rounded-lg border border-transparent p-1.5 text-xs text-stone-300 sm:min-h-24 sm:rounded-xl sm:p-3 sm:text-sm"
                  />
                ))}

                {monthDays.map((day) => {
                  const dayEvents = calendarEvents.filter(
                    (event) =>
                      event.date?.getFullYear() === month.year &&
                      event.date?.getMonth() === month.monthIndex &&
                      event.date?.getDate() === day,
                  );
                  const isSelected = selectedDay === day;

                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelection({ monthKey, day })}
                      className={`group min-h-14 overflow-hidden rounded-lg border p-1.5 text-left transition sm:min-h-24 sm:rounded-xl sm:p-3 ${
                        isSelected
                          ? "border-school-red bg-school-red text-white shadow-md"
                          : "border-stone-200 bg-stone-50 text-stone-700 hover:border-school-red hover:bg-amber-50"
                      }`}
                      aria-pressed={isSelected}
                      aria-label={`Select ${month.name} ${day}, ${month.year}${dayEvents.length ? `, ${dayEvents.length} scheduled` : ""}`}
                    >
                      <span className="text-xs font-bold sm:text-sm">{day}</span>

                      {dayEvents.length > 0 && (
                        <span className="mt-1 flex gap-0.5 sm:hidden" aria-hidden="true">
                          {dayEvents.slice(0, 3).map((event) => (
                            <span
                              key={`${event.id}-marker`}
                              className={`h-1.5 w-1.5 rounded-full ${isSelected ? "bg-white" : event.kind === "exam" ? "bg-school-red" : event.kind === "assignment" ? "bg-school-gold" : "bg-violet-500"}`}
                            />
                          ))}
                        </span>
                      )}

                      {dayEvents.length > 0 && (
                        <span className="mt-3 hidden space-y-1.5 sm:block">
                          {dayEvents.slice(0, 2).map((event) => (
                            <span
                              key={event.id}
                              className={`block truncate rounded-md px-2 py-1 text-xs font-bold ${
                                isSelected
                                  ? "bg-white/15 text-white"
                                  : eventKindStyles[event.kind]
                              }`}
                            >
                              {event.title}
                            </span>
                          ))}
                          {dayEvents.length > 2 && (
                            <span className={`block text-xs font-bold ${isSelected ? "text-white/80" : "text-stone-400"}`}>
                              +{dayEvents.length - 2} more
                            </span>
                          )}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </article>

        <aside className="self-start overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="bg-school-red px-5 py-5 text-white">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-200">
              Selected date
            </p>
            <h2 className="mt-1 text-xl font-bold">{selectedDateLabel}</h2>
            <p className="mt-1 text-sm text-red-100">
              {selectedEvents.length === 0
                ? "Nothing scheduled"
                : `${selectedEvents.length} ${selectedEvents.length === 1 ? "item" : "items"} scheduled`}
            </p>
          </div>

          {selectedEvents.length > 0 ? (
            <div className="divide-y divide-stone-100">
              {selectedEvents.map((event) => (
                <div key={event.id} className="p-5">
                  <div className="flex gap-3">
                    <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${eventKindStyles[event.kind]}`}>
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold leading-5 text-stone-900">
                        {event.title}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-stone-500">
                        {event.course}
                      </p>
                      {event.notes && (
                        <p className="mt-2 whitespace-pre-line text-xs leading-5 text-stone-600">
                          {event.notes}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {event.time && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-600">
                            <Clock3 className="h-3.5 w-3.5" />
                            {event.time}
                          </span>
                        )}
                        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${eventKindStyles[event.kind]}`}>
                          {event.type}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-6 py-12 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-amber-50 text-school-red">
                <CalendarDays className="h-5 w-5" />
              </div>
              <p className="mt-4 font-bold text-stone-800">
                Nothing scheduled this day
              </p>
              <p className="mt-1 text-sm leading-6 text-stone-500">
                Select a marked date to see its assignment and quiz deadlines.
              </p>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}

export default CalendarPage;
