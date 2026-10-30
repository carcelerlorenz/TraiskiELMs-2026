import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { getMonthMeta, monthNames } from "../utils/dateTime";

// A date field with TraiSki's own calendar instead of the browser's. The
// browser's picker cannot be styled: every browser draws its own, so the same
// page looks different on Edge, Chrome and Opera, and none of them match the
// rest of the portal. This one is a month grid with a month and a year list,
// in the school's colours, and it reads the same everywhere.
//
// `value` and what `onChange` is given are "YYYY-MM-DD", the same as the
// <input type="date"> it replaces, so callers need no conversion.

const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
// Roughly what the calendar takes up, used only to decide whether it fits
// below the field; the real size follows from its contents.
const pickerWidth = 304;
const pickerHeight = 360;
const pad = (value) => String(value).padStart(2, "0");
const toIso = ({ year, monthIndex, day }) => `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
// "2026-10-29" -> { year: 2026, monthIndex: 9, day: 29 }, or null when empty
// or malformed; a half-typed date must never crash the field.
function fromIso(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ""));
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return { year, monthIndex: month - 1, day };
}
const readable = (parts) =>
  new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" })
    .format(new Date(parts.year, parts.monthIndex, parts.day));

export default function DateField({ id, value, onChange, min = "2000-01-01", max = "2100-12-31", disabled = false, allowClear = true, invalid = false }) {
  const [open, setOpen] = useState(false);
  const [spot, setSpot] = useState({ top: 0, left: 0, width: 0 });
  const wrapRef = useRef(null);
  const popoverRef = useRef(null);
  const buttonRef = useRef(null);

  const selected = fromIso(value);
  const first = fromIso(min);
  const last = fromIso(max);
  const today = useMemo(() => {
    const now = new Date();
    return { year: now.getFullYear(), monthIndex: now.getMonth(), day: now.getDate() };
  }, []);

  // The month on show; it follows the chosen date, or today when there is
  // none. Opening sets it, so the calendar always starts on the month the
  // field holds, however the date was changed while it was shut.
  const [shown, setShown] = useState(() => {
    const start = selected ?? today;
    return { year: start.year, monthIndex: start.monthIndex };
  });
  const toggle = () => {
    setOpen((current) => {
      if (current) return false;
      const start = fromIso(value) ?? today;
      setShown({ year: start.year, monthIndex: start.monthIndex });
      return true;
    });
  };

  // The calendar is drawn on document.body, not inside the field: a modal
  // scrolls its own body, so a calendar living in the form was cut off at the
  // modal's edge after the first row of days. Being on the body means it is
  // placed by hand, against the field, and follows it on a scroll or resize.
  // It goes above the field when there is no room below.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const box = buttonRef.current?.getBoundingClientRect();
      if (!box) return;
      const room = window.innerHeight - box.bottom;
      const goAbove = room < pickerHeight && box.top > room;
      setSpot({
        top: goAbove ? Math.max(8, box.top - pickerHeight - 8) : box.bottom + 8,
        left: Math.min(Math.max(8, box.left), Math.max(8, window.innerWidth - pickerWidth - 8)),
        width: box.width,
      });
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  // A click anywhere else, or Escape, puts the calendar away.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event) => {
      // The calendar sits outside the field in the DOM, so both are checked.
      if (wrapRef.current?.contains(event.target) || popoverRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const month = getMonthMeta(shown.year, shown.monthIndex);
  const years = useMemo(() => {
    const from = first?.year ?? 2000;
    const to = last?.year ?? 2100;
    return Array.from({ length: to - from + 1 }, (_, index) => from + index);
  }, [first?.year, last?.year]);

  // A day outside min/max cannot be chosen.
  const outOfRange = (parts) => {
    const iso = toIso(parts);
    return (first && iso < toIso(first)) || (last && iso > toIso(last));
  };
  // Shows another month. A date already chosen follows at once: only its
  // month or year changes and the day stays (the last day of a shorter
  // month), so changing just the year needs no click on a day.
  const moveTo = (year, monthIndex) => {
    const moved = new Date(year, monthIndex, 1);
    const next = { year: moved.getFullYear(), monthIndex: moved.getMonth() };
    setShown(next);
    if (!selected) return;
    let parts = { ...next, day: Math.min(selected.day, getMonthMeta(next.year, next.monthIndex).days) };
    if (first && toIso(parts) < toIso(first)) parts = first;
    else if (last && toIso(parts) > toIso(last)) parts = last;
    onChange(toIso(parts));
  };
  const shiftMonths = (amount) => moveTo(shown.year, shown.monthIndex + amount);
  const choose = (parts) => {
    onChange(toIso(parts));
    setOpen(false);
    buttonRef.current?.focus();
  };

  const stepButton = "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-stone-600 transition hover:bg-red-50 hover:text-school-red disabled:cursor-not-allowed disabled:opacity-40";
  const pickerSelect = "cursor-pointer rounded-lg border border-stone-200 bg-white px-2 py-1 text-sm font-bold text-stone-800 outline-none focus:border-school-red focus:ring-2 focus:ring-school-red/10";

  return (
    <div ref={wrapRef} className="relative">
      <button
        id={id}
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        className={`mt-1.5 flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold outline-none transition disabled:cursor-not-allowed disabled:opacity-60 ${
          open ? "border-school-red ring-2 ring-school-red/10" : invalid ? "border-school-red" : "border-stone-200 hover:border-school-red"
        } bg-white text-stone-800`}
      >
        <span className={selected ? "" : "font-normal text-stone-400"}>{selected ? readable(selected) : "Pick a date"}</span>
        <CalendarDays className={`h-4 w-4 shrink-0 ${open ? "text-school-red" : "text-stone-400"}`} />
      </button>

      {open && createPortal(
        <div
          ref={popoverRef}
          role="dialog"
          aria-label="Choose a date"
          style={{ top: spot.top, left: spot.left, minWidth: spot.width }}
          className="fixed z-[90] w-76 max-w-[calc(100vw-1rem)] rounded-2xl border border-stone-200 bg-white p-3 shadow-xl"
        >
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Previous month" onClick={() => shiftMonths(-1)} className={stepButton}>
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex flex-1 items-center justify-center gap-1.5">
              <select
                aria-label="Month"
                value={shown.monthIndex}
                onChange={(event) => moveTo(shown.year, Number(event.target.value))}
                className={pickerSelect}
              >
                {monthNames.map((name, index) => <option key={name} value={index}>{name}</option>)}
              </select>
              <select
                aria-label="Year"
                value={shown.year}
                onChange={(event) => moveTo(Number(event.target.value), shown.monthIndex)}
                className={pickerSelect}
              >
                {years.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
            </div>
            <button type="button" aria-label="Next month" onClick={() => shiftMonths(1)} className={stepButton}>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-7 text-center text-[0.7rem] font-black uppercase tracking-wide text-stone-400">
            {weekdays.map((day) => <span key={day} className="py-1">{day}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {Array.from({ length: month.firstWeekday }, (_, index) => <span key={`blank-${index}`} />)}
            {Array.from({ length: month.days }, (_, index) => {
              const parts = { year: month.year, monthIndex: month.monthIndex, day: index + 1 };
              const isSelected = selected && toIso(parts) === toIso(selected);
              const isToday = toIso(parts) === toIso(today);
              const blocked = outOfRange(parts);
              return (
                <button
                  key={parts.day}
                  type="button"
                  disabled={blocked}
                  aria-current={isToday ? "date" : undefined}
                  aria-label={readable(parts)}
                  onClick={() => choose(parts)}
                  className={`grid h-9 place-items-center rounded-lg text-sm font-bold transition disabled:cursor-not-allowed disabled:text-stone-300 ${
                    isSelected
                      ? "bg-school-red text-white"
                      : isToday
                        ? "bg-red-50 text-school-red hover:bg-red-100"
                        : "text-stone-700 hover:bg-red-50 hover:text-school-red"
                  }`}
                >
                  {parts.day}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-stone-100 pt-2">
            <button
              type="button"
              onClick={() => { setShown({ year: today.year, monthIndex: today.monthIndex }); if (!outOfRange(today)) choose(today); }}
              className="rounded-lg px-2 py-1 text-sm font-bold text-school-red hover:underline"
            >
              Today
            </button>
            {allowClear && (
              <button
                type="button"
                onClick={() => { onChange(""); setOpen(false); buttonRef.current?.focus(); }}
                className="rounded-lg px-2 py-1 text-sm font-semibold text-stone-500 hover:text-school-red hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
