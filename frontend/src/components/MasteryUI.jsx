// Mastery level badge and bar, shared by the teacher's Mastery page and the
// student's My Mastery. The light colours have dark-mode versions.
const levelStyles = {
  Mastered: { badge: "bg-emerald-50 text-emerald-700", bar: "bg-emerald-600" },
  Proficient: { badge: "bg-amber-50 text-amber-800", bar: "bg-school-gold" },
  Developing: { badge: "bg-stone-100 text-stone-700", bar: "bg-amber-700" },
  "Needs Improvement": { badge: "bg-red-50 text-school-red", bar: "bg-school-red" },
  "No grades yet": { badge: "bg-stone-100 text-stone-500", bar: "bg-stone-300" },
};

// A lighter, striped bar for a percent based on too few students.
const thinBar = {
  backgroundImage: "repeating-linear-gradient(135deg, rgb(255 255 255 / 0.45) 0 4px, transparent 4px 8px)",
  opacity: 0.6,
};

export function LevelBadge({ level, children }) {
  return (
    <span className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${levelStyles[level].badge}`}>
      {children ?? level}
    </span>
  );
}

export function MasteryBar({ percent, level, thin = false, label }) {
  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-stone-200"
      role="progressbar"
      aria-label={label}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={percent ?? 0}
    >
      <div className={`h-full rounded-full ${levelStyles[level].bar}`} style={{ width: `${percent ?? 0}%`, ...(thin ? thinBar : {}) }} />
    </div>
  );
}
