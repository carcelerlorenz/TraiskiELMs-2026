import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { EmptyState } from "../UIFeedback";

const badgeStyles = {
  Active: "bg-emerald-50 text-emerald-700",
  Showing: "bg-emerald-50 text-emerald-700",
  Scheduled: "bg-sky-50 text-sky-700",
  Ended: "bg-stone-100 text-stone-600",
  Visible: "bg-emerald-50 text-emerald-700",
  Published: "bg-emerald-50 text-emerald-700",
  Resolved: "bg-emerald-50 text-emerald-700",
  Inactive: "bg-stone-100 text-stone-600",
  Hidden: "bg-amber-100 text-amber-800",
  Locked: "bg-amber-100 text-amber-800",
  "In progress": "bg-amber-100 text-amber-800",
  Open: "bg-red-50 text-school-red",
  Reported: "bg-red-50 text-school-red",
  Archived: "bg-violet-50 text-violet-700",
  "Waiting for approval": "bg-sky-50 text-sky-700",
  Declined: "bg-stone-100 text-stone-600",
  High: "bg-red-50 text-school-red",
  Normal: "bg-stone-100 text-stone-600",
  Student: "bg-violet-50 text-violet-700",
  Teacher: "bg-amber-100 text-amber-800",
  "Super Admin": "bg-red-50 text-school-red",
  Module: "bg-violet-50 text-violet-700",
  Assignment: "bg-amber-100 text-amber-800",
};

export function AdminPageHeader({ eyebrow, title, description, action }) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-school-red text-white shadow-lg">
      <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-school-gold/20" />
      <div className="relative flex flex-col justify-between gap-5 px-4 py-5 sm:px-8 sm:py-7 md:flex-row md:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-100">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{title}</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-red-100">
            {description}
          </p>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="h-1.5 bg-school-gold" />
    </section>
  );
}

export function AdminStatCard({ label, value, icon: Icon, note, onClick }) {
  const Component = onClick ? "button" : "article";
  return (
    <Component
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`flex w-full items-center gap-4 rounded-2xl border border-stone-200 bg-white p-5 text-left shadow-sm ${onClick ? "transition hover:-translate-y-0.5 hover:border-school-gold hover:shadow-md" : ""}`}
    >
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-amber-50 text-school-red">
        <Icon className="h-6 w-6" />
      </span>
      <span className="min-w-0">
        <b className="block text-2xl font-bold text-stone-900">{value}</b>
        <span className="block text-sm font-medium text-stone-600">{label}</span>
        {note && <span className="mt-1 block text-xs text-stone-400">{note}</span>}
      </span>
    </Component>
  );
}

export function AdminStatusBadge({ value }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${badgeStyles[value] ?? "bg-stone-100 text-stone-600"}`}
    >
      {value}
    </span>
  );
}

export function AdminToolbar({
  query,
  onQueryChange,
  placeholder = "Search",
  children,
}) {
  return (
    <div className="grid grid-cols-1 gap-3 border-b border-stone-100 p-4 lg:grid-cols-[minmax(260px,1fr)_auto]">
      <label className="flex min-w-0 items-center gap-3 rounded-xl bg-stone-100 px-4 py-3">
        <Search className="h-4 w-4 shrink-0 text-stone-400" />
        <input maxLength={100}
          aria-label={placeholder}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
      </label>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function AdminModal({ title, eyebrow, onClose, children, footer, wide }) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const frame = window.requestAnimationFrame(() => closeRef.current?.focus());
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus?.();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[80] grid place-items-center bg-stone-950/55 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <section
        ref={dialogRef}
        className={`max-h-[calc(100dvh-1.5rem)] w-full overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-2xl ${wide ? "max-w-4xl" : "max-w-xl"}`}
      >
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-stone-100 bg-white px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
              {eyebrow}
            </p>
            <h2 id={titleId} className="mt-1 text-xl font-semibold text-stone-900">
              {title}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-stone-400 hover:bg-stone-100 hover:text-school-red"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="p-5">{children}</div>
        {footer && (
          <footer className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-stone-100 bg-white px-5 py-4">
            {footer}
          </footer>
        )}
      </section>
    </div>
  );
}

// "Showing 11–20 of 113" with previous / page numbers / next.
export function AdminPagination({ pager, noun = "items" }) {
  if (pager.total <= 0) return null;
  const numbers = [...new Set([1, pager.page - 1, pager.page, pager.page + 1, pager.pages])]
    .filter((value) => value >= 1 && value <= pager.pages)
    .sort((a, b) => a - b);
  const buttonClass = "grid h-9 min-w-9 place-items-center rounded-lg border px-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-5 py-3">
      <p className="text-sm text-stone-500">
        Showing <b className="text-stone-800">{pager.first}–{pager.last}</b> of <b className="text-stone-800">{pager.total}</b> {noun}
      </p>
      {pager.pages > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => pager.setPage(pager.page - 1)} disabled={pager.page === 1} aria-label="Previous page" className={`${buttonClass} border-stone-200 bg-white text-stone-600 hover:bg-amber-50`}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          {numbers.map((number, index) => (
            <span key={number} className="flex items-center gap-1.5">
              {index > 0 && number - numbers[index - 1] > 1 && <span className="px-1 text-stone-400">…</span>}
              <button
                type="button"
                onClick={() => pager.setPage(number)}
                aria-current={number === pager.page ? "page" : undefined}
                className={`${buttonClass} ${number === pager.page ? "border-school-red bg-school-red text-white" : "border-stone-200 bg-white text-stone-600 hover:bg-amber-50"}`}
              >
                {number}
              </button>
            </span>
          ))}
          <button type="button" onClick={() => pager.setPage(pager.page + 1)} disabled={pager.page === pager.pages} aria-label="Next page" className={`${buttonClass} border-stone-200 bg-white text-stone-600 hover:bg-amber-50`}>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </nav>
  );
}

export function AdminEmptyState({ icon, title, text, action }) {
  return <EmptyState icon={icon} title={title} description={text} action={action} />;
}

export const adminFieldClass =
  "mt-2 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-700 outline-none focus:border-school-red";

// A field with something fixed printed beside it: "+63" before a mobile
// number, "@srtvhs.edu.ph" after a school email. The box around both carries
// the background, border and focus ring, exactly as adminFieldClass does for
// a plain field, so the two look the same in light and dark mode. Only
// .bg-white is used for the background: index.css repaints that one class in
// dark mode, and the same colour backs a field the browser fills in.
export const adminAddonClass =
  "grid shrink-0 place-items-center bg-stone-50 px-3 text-sm font-semibold text-stone-500";

// The input itself draws nothing: the box around it does.
export const adminGroupInputClass =
  "min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-stone-700 outline-none placeholder:text-stone-400";

export function AdminFieldGroup({ before, after, invalid = false, className = "", children }) {
  return (
    <span
      className={`mt-2 flex w-full overflow-hidden rounded-xl border bg-white focus-within:border-school-red ${invalid ? "!border-school-red" : "border-stone-200"} ${className}`}
    >
      {before && <span className={`${adminAddonClass} border-r border-stone-200`}>{before}</span>}
      {children}
      {after && <span className={`${adminAddonClass} border-l border-stone-200 font-normal`}>{after}</span>}
    </span>
  );
}

export const adminPrimaryButton =
  "rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-school-red-dark disabled:cursor-not-allowed disabled:bg-stone-300";

export const adminSecondaryButton =
  "rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-600 transition hover:bg-amber-50 hover:text-school-red";
