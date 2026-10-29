import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Info } from "lucide-react";

// An ⓘ button with a short explanation. It opens on hover, keyboard focus or
// a tap, and is drawn on <body> (fixed), so no card can cut it off. It stays
// on screen and closes on Escape, a tap elsewhere, or scrolling.
// label: what the button is for (screen readers); children: the text.
const margin = 8;
const width = 280;

export default function InfoTip({ label, children }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef(null);
  const tipRef = useRef(null);

  useLayoutEffect(() => {
    if (!open || !tipRef.current || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const tip = tipRef.current;
    const left = Math.min(Math.max(margin, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - margin);
    const below = rect.bottom + 6;
    const top = below + tip.offsetHeight <= window.innerHeight - margin ? below : Math.max(margin, rect.top - 6 - tip.offsetHeight);
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
    tip.style.visibility = "visible";
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpen(false);
    const key = (event) => event.key === "Escape" && close();
    const pointer = (event) => {
      if (!buttonRef.current?.contains(event.target) && !tipRef.current?.contains(event.target)) close();
    };
    document.addEventListener("keydown", key);
    document.addEventListener("mousedown", pointer);
    document.addEventListener("touchstart", pointer);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("mousedown", pointer);
      document.removeEventListener("touchstart", pointer);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="inline-grid h-5 w-5 shrink-0 place-items-center rounded-full align-middle text-stone-400 hover:text-school-red focus:text-school-red"
      >
        <Info className="h-4 w-4" />
      </button>
      {open && createPortal(
        <div
          ref={tipRef}
          role="tooltip"
          style={{ position: "fixed", top: 0, left: 0, width, visibility: "hidden" }}
          className="z-[95] rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs leading-5 text-stone-700 shadow-xl"
        >
          {children}
        </div>,
        document.body,
      )}
    </>
  );
}
