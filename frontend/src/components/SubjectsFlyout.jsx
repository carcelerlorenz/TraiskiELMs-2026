import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

// The student's enrolled subjects, beside the sidebar's Subjects item. Drawn
// on <body> (fixed) and measured against the window each time it opens and on
// every resize or zoom: it starts level with the item, moves up when it would
// run off the bottom, never covers the top bar, and scrolls its list when
// there are more subjects than fit (the "Enrolled" header stays in place above it).
// The sidebar decides when it is open; this closes it on a click elsewhere,
// Escape, Tab, or scrolling outside it.
// anchorRef: the Subjects button. onPointerEnter/Leave: the sidebar's hover timer.
// focusRequest: goes up each time the keyboard asks to move into the list.
// onClose(refocus): refocus puts focus back on the Subjects button.
const gap = 8;
const margin = 8;
const maxWidth = 352;

export default function SubjectsFlyout({ anchorRef, subjects, onChoose, onClose, onPointerEnter, onPointerLeave, focusRequest }) {
  const menuRef = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const place = useCallback(() => {
    const menu = menuRef.current;
    const anchor = anchorRef.current;
    if (!menu || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const sidebar = anchor.closest("aside")?.getBoundingClientRect() ?? rect;
    // Below the top bar (the sidebar starts under it).
    const minTop = Math.max(margin, sidebar.top + margin);
    const left = sidebar.right + gap;
    const width = Math.max(220, Math.min(maxWidth, window.innerWidth - left - margin));
    menu.style.width = `${width}px`;
    menu.style.left = `${Math.min(left, window.innerWidth - width - margin)}px`;
    menu.style.maxHeight = `${Math.max(160, Math.min(560, window.innerHeight - minTop - margin))}px`;
    const height = menu.offsetHeight;
    const top = Math.min(rect.top, window.innerHeight - margin - height);
    menu.style.top = `${Math.max(minTop, top)}px`;
    menu.style.visibility = "visible";
  }, [anchorRef]);

  useLayoutEffect(() => {
    place();
  }, [place, subjects.length]);
  useLayoutEffect(() => {
    if (focusRequest) menuRef.current?.querySelector("button")?.focus();
  }, [focusRequest]);

  useEffect(() => {
    const close = () => onCloseRef.current();
    const pointer = (event) => {
      if (menuRef.current?.contains(event.target) || anchorRef.current?.contains(event.target)) return;
      close();
    };
    const key = (event) => {
      if (event.key === "Escape") onCloseRef.current(true);
    };
    const scroll = (event) => {
      if (!(event.target instanceof Node) || !menuRef.current?.contains(event.target)) close();
    };
    // Zooming the page fires resize too.
    const resize = () => place();
    document.addEventListener("mousedown", pointer);
    document.addEventListener("touchstart", pointer);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", resize);
    return () => {
      document.removeEventListener("mousedown", pointer);
      document.removeEventListener("touchstart", pointer);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", resize);
    };
  }, [anchorRef, place]);

  // Arrow keys move through the subjects; Tab leaves, back to the sidebar
  // (the next Tab goes on to the item after Subjects).
  const onKeyDown = (event) => {
    const items = [...menuRef.current.querySelectorAll("button")];
    const at = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = event.key === "ArrowDown" ? (at + 1) % items.length : (at - 1 + items.length) % items.length;
      items[next]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      items[event.key === "Home" ? 0 : items.length - 1]?.focus();
    } else if (event.key === "Tab") {
      onClose(true);
    }
  };

  return createPortal(
    <div
      ref={menuRef}
      id="subjects-flyout"
      role="menu"
      aria-label="Enrolled subjects"
      onMouseEnter={onPointerEnter}
      onMouseLeave={onPointerLeave}
      onKeyDown={onKeyDown}
      style={{ position: "fixed", top: 0, left: 0, visibility: "hidden" }}
      className="z-[95] flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl"
    >
      <p className="shrink-0 border-b border-stone-100 bg-white px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-school-red">
        Enrolled · <span className="normal-case tracking-normal text-stone-500">{subjects.length} {subjects.length === 1 ? "subject" : "subjects"}</span>
      </p>
      <div data-subject-list className="min-h-0 space-y-0.5 overflow-y-auto overscroll-contain p-1.5">
        {subjects.map((subject) => (
          <button
            key={subject.name}
            type="button"
            role="menuitem"
            onClick={() => onChoose(subject)}
            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-amber-50 focus:bg-amber-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-school-red/40"
          >
            <img src={subject.image} alt="" className="h-9 w-12 shrink-0 rounded-md object-cover" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-stone-800">{subject.name}</span>
              <span className="mt-1 flex items-center gap-2">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200">
                  <span className="block h-full rounded-full bg-school-gold" style={{ width: `${subject.progress}%` }} />
                </span>
                <span className="w-9 text-right text-xs font-semibold text-school-red">{subject.progress}%</span>
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
}
