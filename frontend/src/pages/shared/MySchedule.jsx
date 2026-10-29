import { useMemo, useState } from "react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import useCurrentTime from "../../hooks/useCurrentTime";
import { getSchoolDateParts } from "../../utils/dateTime";
import { clock, inClassRange, sectionLabel, toMinutes, useSchedule, weekdayNames } from "../../utils/schedule";

// My Schedule (students and teachers): the week, Monday to Friday. Each day
// is a column of equal cards, one per period, so nothing is padded out to
// fill an hour; the cards of the same period line up across the week.
// Classes are solid cards, asynchronous time is amber with a dashed border,
// breaks are grey. Today's column is tinted and the class on now is ringed.
// On a phone one day is shown at a time, opening on today.
const weekdays = [1, 2, 3, 4, 5];

const cardStyles = {
  class: "border-stone-200 bg-white text-stone-800",
  asynchronous: "border-dashed border-amber-200 bg-amber-50 text-stone-800",
  break: "border-transparent bg-stone-100 text-stone-500",
};

// A slot's second line: where it is and who teaches it (or, for a teacher,
// which section sits in it).
const slotMeta = (slot, role) => {
  const place = slot.kind === "asynchronous" ? "Asynchronous" : slot.room;
  const who = role === "teacher" ? slot.section : slot.teacher;
  return who ? `${place} · ${who}` : place;
};

const slotTitle = (slot) => (slot.kind === "break" ? "Break" : slot.label || slot.subject);

// A day in the order it happens, each slot carrying the minutes it covers so
// the one on now can be found.
const layOutDay = (slots) =>
  slots
    .map((slot) => ({ ...slot, startMin: toMinutes(slot.start), endMin: toMinutes(slot.end) }))
    .sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);

function MySchedule({ role = "student" }) {
  const { slots, sections } = useSchedule();
  const currentTime = useCurrentTime();
  const now = getSchoolDateParts(currentTime);
  const today = new Date(now.year, now.monthIndex, now.day).getDay();
  const nowMinutes = now.hour * 60 + now.minute;
  // Marking the class on now only means something on a school day inside
  // the dates these weekly classes repeat between.
  const todayHasClasses = weekdays.includes(today) && inClassRange(now.year, now.monthIndex, now.day);
  const [openDay, setOpenDay] = useState(() => (weekdays.includes(today) ? today : 1));

  // One pass over the week: every day in order, and the number of periods the
  // busiest day has, which is how many rows the grid gets.
  const week = useMemo(() => {
    const byDay = new Map(weekdays.map((weekday) => [weekday, []]));
    for (const slot of slots) {
      byDay.get(slot.weekday)?.push(slot);
    }
    return new Map([...byDay].map(([weekday, daySlots]) => [weekday, layOutDay(daySlots)]));
  }, [slots]);
  const rowCount = Math.max(1, ...[...week.values()].map((day) => day.length));

  const mine = useMemo(() => [...new Set(slots.map((slot) => slot.section))], [slots]);
  const room = sections.find((section) => mine.includes(section.name))?.room;

  const legend = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-stone-600" aria-label="Legend">
      <span className="flex items-center gap-1.5"><i className="h-2.5 w-4 rounded border border-stone-300 bg-white" />Class</span>
      <span className="flex items-center gap-1.5"><i className="h-2.5 w-4 rounded border border-dashed border-amber-200 bg-amber-50" />Asynchronous</span>
      <span className="flex items-center gap-1.5"><i className="h-2.5 w-4 rounded bg-stone-100" />Break</span>
    </div>
  );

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
          {/* The colours the week's cards use. */}
          <section className="flex rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
            {legend}
          </section>

          {/* Desktop: the week to scale, the same hour on the same line. */}
          <section className="hidden overflow-hidden rounded-2xl border border-stone-200 bg-[#fffaf2] shadow-sm md:block" aria-label="Weekly timetable">
            <div className="grid grid-cols-5 border-b border-stone-200 bg-white">
              {weekdays.map((weekday) => (
                <h2
                  key={weekday}
                  className={`flex items-center justify-between gap-1 border-l border-stone-100 px-3 py-3 text-base font-extrabold first:border-l-0 ${today === weekday ? "text-school-red" : "text-stone-900"}`}
                >
                  <span className="truncate">{weekdayNames[weekday]}</span>
                  {today === weekday && (
                    <span className="shrink-0 rounded-full bg-school-red px-2 py-0.5 text-[11px] font-semibold text-white">Today</span>
                  )}
                </h2>
              ))}
            </div>

            {/* One grid for the whole week: a day per column, a period per
                row, so the cards of a period are the same height across the
                days and no card is padded out to fill its hour. */}
            <div
              className="grid grid-cols-5 gap-2 p-2"
              style={{ gridTemplateRows: `repeat(${rowCount}, auto)` }}
            >
              {/* Today's column, tinted behind its own cards only. */}
              {weekdays.includes(today) && week.get(today).length > 0 && (
                <div
                  aria-hidden="true"
                  className="-m-1 rounded-xl bg-red-50/70"
                  style={{ gridColumn: today, gridRow: `1 / ${week.get(today).length + 1}` }}
                />
              )}

              {weekdays.map((weekday) =>
                week.get(weekday).map((slot, index) => {
                  const isToday = todayHasClasses && today === weekday;
                  const isNow = isToday && slot.startMin <= nowMinutes && nowMinutes < slot.endMin;
                  const isPast = isToday && slot.endMin <= nowMinutes;
                  return (
                    <article
                      key={slot.id}
                      className={`min-w-0 rounded-xl border px-3 py-2 shadow-sm ${cardStyles[slot.kind]} ${
                        isNow ? "ring-2 ring-school-red" : ""
                      } ${isPast ? "opacity-60" : ""}`}
                      style={{ gridColumn: weekday, gridRow: index + 1 }}
                    >
                      <p className="truncate text-[11px] font-semibold tabular-nums">
                        {clock(slot.start)} – {clock(slot.end)}
                      </p>
                      <p className="break-words text-sm font-bold leading-snug">{slotTitle(slot)}</p>
                      {slot.kind !== "break" && (
                        <p className="mt-0.5 truncate text-xs text-stone-500">{slotMeta(slot, role)}</p>
                      )}
                    </article>
                  );
                }),
              )}
            </div>
          </section>

          {/* Phone: one day at a time, opening on today. Full-width cards,
              tabs big enough for a thumb, and a dot under today. */}
          <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm md:hidden" aria-label="Daily timetable">
            <div role="tablist" aria-label="Day" className="flex gap-1 border-b border-stone-100 p-2">
              {weekdays.map((weekday) => (
                <button
                  key={weekday}
                  type="button"
                  role="tab"
                  aria-selected={openDay === weekday}
                  aria-label={today === weekday ? `${weekdayNames[weekday]}, today` : weekdayNames[weekday]}
                  onClick={() => setOpenDay(weekday)}
                  className={`flex flex-1 flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-sm font-bold ${
                    openDay === weekday
                      ? "bg-school-red text-white"
                      : today === weekday
                        ? "text-school-red hover:bg-amber-50"
                        : "text-stone-600 hover:bg-amber-50"
                  }`}
                >
                  {weekdayNames[weekday].slice(0, 3)}
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      today !== weekday ? "bg-transparent" : openDay === weekday ? "bg-white" : "bg-school-red"
                    }`}
                  />
                </button>
              ))}
            </div>

            {week.get(openDay).length ? (
              <ul className="space-y-2 p-3">
                {week.get(openDay).map((slot) => {
                  const isNow = todayHasClasses && today === openDay && slot.startMin <= nowMinutes && nowMinutes < slot.endMin;
                  return (
                    <li
                      key={slot.id}
                      className={`rounded-xl border px-3.5 py-2.5 ${cardStyles[slot.kind]} ${isNow ? "ring-2 ring-school-red" : ""}`}
                    >
                      <p className="flex items-center gap-2 text-xs font-semibold tabular-nums">
                        {clock(slot.start)} – {clock(slot.end)}
                        {isNow && (
                          <span className="rounded-full bg-school-red px-2 py-0.5 text-[11px] font-bold text-white">Now</span>
                        )}
                      </p>
                      <p className="break-words text-base font-bold leading-snug">{slotTitle(slot)}</p>
                      {slot.kind !== "break" && (
                        <p className="mt-0.5 break-words text-sm text-stone-500">{slotMeta(slot, role)}</p>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-4 py-8 text-center text-sm text-stone-500">
                No classes on {weekdayNames[openDay]}.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default MySchedule;
