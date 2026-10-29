import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Clock3 } from "lucide-react";

// A time field with TraiSki's own picker, the companion to DateField. The
// browser's own time picker spins hours and minutes on endless wheels: 59
// rolls round to 00 with nothing to say where the list begins or ends, so
// picking 1:05 PM means scrolling past sixty numbers twice and the panel
// review marked it as a defect. This one lays the choices out flat — hours
// in a column, minutes in fives, AM and PM as two buttons — so every option
// is on screen at once and nothing loops.
//
// `value` and what `onChange` is given are 24-hour "HH:MM" (or "" for none),
// the same as the <input type="time"> it replaces.

const pad = (value) => String(value).padStart(2, "0");
const hours = Array.from({ length: 12 }, (_, index) => index + 1);
const minutes = Array.from({ length: 12 }, (_, index) => index * 5);
const pickerWidth = 288;
const pickerHeight = 330;

// "13:05" -> { hour: 1, minute: 5, meridiem: "PM" }, or null when not a time.
function fromValue(value) {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(value ?? ""));
  if (!match) return null;
  const hour24 = Number(match[1]);
  const minute = Number(match[2]);
  if (hour24 > 23 || minute > 59) return null;
  return {
    hour: hour24 % 12 === 0 ? 12 : hour24 % 12,
    minute,
    meridiem: hour24 < 12 ? "AM" : "PM",
  };
}
const toValue = ({ hour, minute, meridiem }) => {
  const hour24 = meridiem === "AM" ? (hour === 12 ? 0 : hour) : hour === 12 ? 12 : hour + 12;
  return `${pad(hour24)}:${pad(minute)}`;
};
const readable = (parts) => `${parts.hour}:${pad(parts.minute)} ${parts.meridiem}`;

export default function TimeField({ id, value, onChange, disabled = false }) {
  const [open, setOpen] = useState(false);
  const [spot, setSpot] = useState({ top: 0, left: 0, width: 0 });
  const wrapRef = useRef(null);
  const popoverRef = useRef(null);
  const buttonRef = useRef(null);

  const chosen = fromValue(value);
  // What the picker works on while it is open: the time in the field, or a
  // sensible starting point when it is empty.
  const [draft, setDraft] = useState(() => chosen ?? { hour: 8, minute: 0, meridiem: "AM" });

  const toggle = () => {
    setOpen((current) => {
      if (current) return false;
      setDraft(fromValue(value) ?? { hour: 8, minute: 0, meridiem: "AM" });
      return true;
    });
  };

  // Drawn on document.body so a modal's scrolling body cannot cut it off.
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

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event) => {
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

  // Every change saves at once, so the picker can simply be clicked away.
  const change = (part) => {
    const next = { ...draft, ...part };
    setDraft(next);
    onChange(toValue(next));
  };

  const cellClass = (active) =>
    `rounded-lg py-1.5 text-sm font-bold transition ${
      active ? "bg-school-red text-white" : "text-stone-700 hover:bg-red-50 hover:text-school-red"
    }`;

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
          open ? "border-school-red ring-2 ring-school-red/10" : "border-stone-200 hover:border-school-red"
        } bg-white text-stone-800`}
      >
        <span className={chosen ? "" : "font-normal text-stone-400"}>{chosen ? readable(chosen) : "No time"}</span>
        <Clock3 className={`h-4 w-4 shrink-0 ${open ? "text-school-red" : "text-stone-400"}`} />
      </button>

      {open && createPortal(
        <div
          ref={popoverRef}
          role="dialog"
          aria-label="Choose a time"
          style={{ top: spot.top, left: spot.left, minWidth: spot.width }}
          className="fixed z-[90] w-72 max-w-[calc(100vw-1rem)] rounded-2xl border border-stone-200 bg-white p-3 shadow-xl"
        >
          <div className="flex gap-3">
            <div className="flex-1">
              <p className="pb-1 text-[0.7rem] font-black uppercase tracking-wide text-stone-400">Hour</p>
              <div className="grid grid-cols-3 gap-0.5">
                {hours.map((hour) => (
                  <button key={hour} type="button" onClick={() => change({ hour })} className={cellClass(draft.hour === hour)}>
                    {hour}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1">
              <p className="pb-1 text-[0.7rem] font-black uppercase tracking-wide text-stone-400">Minute</p>
              <div className="grid grid-cols-3 gap-0.5">
                {minutes.map((minute) => (
                  <button key={minute} type="button" onClick={() => change({ minute })} className={cellClass(draft.minute === minute)}>
                    {pad(minute)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-100 pt-2">
            <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1">
              {["AM", "PM"].map((meridiem) => (
                <button
                  key={meridiem}
                  type="button"
                  onClick={() => change({ meridiem })}
                  className={`rounded-lg px-3 py-1 text-sm font-bold transition ${
                    draft.meridiem === meridiem ? "bg-school-red text-white" : "text-stone-600 hover:bg-stone-100"
                  }`}
                >
                  {meridiem}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => { onChange(""); setOpen(false); buttonRef.current?.focus(); }}
              className="rounded-lg px-2 py-1 text-sm font-semibold text-stone-500 hover:text-school-red hover:underline"
            >
              Clear
            </button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
