import { ChevronDown } from "lucide-react";
import ModuleCover from "./ModuleCover";

// Module card shared by the student and teacher module lists.
// extras: shown under the description; controls: buttons beside the arrow.
export default function ModuleCard({
  id,
  cover,
  coverLabel,
  number,
  title,
  period,
  description,
  extras = null,
  controls = null,
  sectionCount,
  expanded,
  onToggle,
  muted = false,
  children,
}) {
  return (
    <article
      id={id}
      className={`scroll-mt-28 overflow-hidden rounded-xl border bg-white ${muted ? "border-dashed border-stone-300 opacity-70" : "border-stone-200"}`}
    >
      <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-4">
        <ModuleCover src={cover} label={coverLabel} className="h-32 w-full sm:h-24 sm:w-36" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-stone-900 sm:text-base">
            {number}. {title}
          </p>
          {period && <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-school-red">{period}</p>}
          {description && <p className="mt-1 line-clamp-2 text-sm text-stone-500">{description}</p>}
          {extras}
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 sm:flex-nowrap">
          {controls}
          <button
            type="button"
            aria-expanded={expanded}
            aria-label={`${expanded ? "Hide" : "Show"} the sections of ${title}`}
            onClick={onToggle}
            className="flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold text-stone-500 hover:bg-amber-50"
          >
            <span className="hidden sm:inline">
              {sectionCount} {sectionCount === 1 ? "section" : "sections"}
            </span>
            <ChevronDown className={`h-5 w-5 text-school-red transition ${expanded ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>
      {expanded && children}
    </article>
  );
}

export function PeriodHeading({ period, count, note = null }) {
  return (
    <h3 className="flex flex-wrap items-baseline gap-x-2 px-1 pt-2 text-sm font-black uppercase tracking-wider text-school-red first:pt-0">
      {period}
      <span className="text-xs font-semibold normal-case tracking-normal text-stone-500">
        {count} {count === 1 ? "module" : "modules"}
        {note}
      </span>
    </h3>
  );
}
