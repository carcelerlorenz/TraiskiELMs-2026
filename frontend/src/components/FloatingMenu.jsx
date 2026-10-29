import { useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

// A small menu for a ⋮ button. It is drawn on <body> with fixed positioning,
// so no card with overflow-hidden can cut it off. It lines up with the right
// edge of the button, opens downward, or upward when there is no room below,
// and always stays on screen. It closes on a click elsewhere, Escape,
// scrolling, resizing, or (by the caller) choosing an option.
// anchorRef: the ⋮ button. onClose(): close it. width: in pixels.
const gap = 4;
const margin = 8;

export default function FloatingMenu({ anchorRef, onClose, width = 176, label, children }) {
  const menuRef = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    const menu = menuRef.current;
    const anchor = anchorRef.current;
    if (!menu || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const height = menu.offsetHeight;
    const left = Math.min(Math.max(margin, rect.right - width), window.innerWidth - width - margin);
    const below = rect.bottom + gap;
    const above = rect.top - gap - height;
    const top = below + height <= window.innerHeight - margin || above < margin
      ? Math.min(below, window.innerHeight - height - margin)
      : above;
    menu.style.left = `${left}px`;
    menu.style.top = `${Math.max(margin, top)}px`;
    menu.style.visibility = "visible";
    menu.querySelector("button:not([disabled])")?.focus();
  }, [anchorRef, width]);

  useEffect(() => {
    const close = () => onCloseRef.current();
    const pointer = (event) => {
      if (menuRef.current?.contains(event.target) || anchorRef.current?.contains(event.target)) return;
      close();
    };
    const key = (event) => {
      if (event.key !== "Escape") return;
      close();
      anchorRef.current?.focus();
    };
    // Scrolling anywhere (the list, the page) would leave the menu behind.
    const scroll = (event) => {
      if (!menuRef.current?.contains(event.target)) close();
    };
    document.addEventListener("mousedown", pointer);
    document.addEventListener("touchstart", pointer);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", pointer);
      document.removeEventListener("touchstart", pointer);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", close);
    };
  }, [anchorRef]);

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={label}
      style={{ position: "fixed", top: 0, left: 0, width, visibility: "hidden" }}
      className="z-[95] overflow-hidden rounded-xl border border-stone-200 bg-white p-1.5 shadow-xl"
    >
      {children}
    </div>,
    document.body,
  );
}
