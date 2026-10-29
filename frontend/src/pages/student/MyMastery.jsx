import { useState } from "react";
import { ChevronDown, Info, Target } from "lucide-react";
import { LevelBadge, MasteryBar } from "../../components/MasteryUI";
import { gradeTotals } from "../../utils/grading";
import { levelRanges, masteryLevel, masteryLevels, masteryRuleText, masteryThresholds, studentMastery } from "../../utils/mastery";
import { plural } from "../../utils/plural";

const itemNote = {
  missing: "Missing · counts as 0",
  ungraded: "Waiting for a grade · not counted yet",
  notDue: "Not due yet · not counted yet",
};

// "My Mastery" in a subject: the student's own percent per learning
// competency, by the same rule the teacher's Mastery page uses. Built only
// from this student's assignments (the server sends no one else's work).
export default function MyMastery({ subject, assignments, onOpenPeerLearning }) {
  const [openKey, setOpenKey] = useState(null);
  const [showRule, setShowRule] = useState(false);
  const items = assignments.map((assignment) => ({ ...assignment, status: assignment.gradeStatus }));
  const competencies = studentMastery(items);
  const measured = competencies.filter((item) => item.percent !== null);
  // Like class mastery: the competencies averaged, each counted once.
  const overall = measured.length
    ? Math.round(measured.reduce((total, item) => total + item.percent, 0) / measured.length)
    : null;
  const toReview = measured.filter((item) => item.percent < masteryThresholds.proficient);
  const untagged = items.filter((item) => !String(item.competency ?? "").trim()).length;

  if (!competencies.length) {
    return (
      <div className="px-5 py-12 text-center">
        <Target className="mx-auto h-8 w-8 text-stone-400" />
        <p className="mt-3 font-semibold text-stone-800">No competencies to show yet</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-stone-500">
          Your mastery appears here once your teacher links {subject.name} activities to learning competencies.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-5">
      <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">My mastery in {subject.name}</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{overall === null ? "No grades yet" : `${overall}%`}</p>
          <p className="text-sm text-stone-600">
            {toReview.length
              ? `${plural(toReview.length, "competency", "competencies")} to review`
              : measured.length
                ? `Every graded competency is at ${masteryThresholds.proficient}% or above.`
                : "Your mastery shows once your work is graded."}
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <LevelBadge level={masteryLevel(overall)} />
          <button type="button" onClick={() => setShowRule((current) => !current)} aria-expanded={showRule} className="inline-flex items-center gap-1 text-sm font-semibold text-school-red hover:underline">
            <Info className="h-3.5 w-3.5" /> How is this calculated?
          </button>
        </div>
      </div>

      {showRule && (
        <div className="space-y-2 rounded-xl border border-stone-200 bg-white p-4 text-sm leading-6 text-stone-600">
          <p>{masteryRuleText}</p>
          <p>Your overall mastery averages your competencies; each counts once.</p>
          <p className="flex flex-wrap gap-2">
            {masteryLevels.map((level) => (
              <LevelBadge key={level} level={level}>{level} · {levelRanges[level]}</LevelBadge>
            ))}
          </p>
        </div>
      )}

      {toReview.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-stone-700">
          <p className="font-semibold text-stone-900">Review: {toReview.map((item) => item.name).join(", ")}.</p>
          <p className="mt-1">
            Ask your teacher or check{" "}
            <button type="button" onClick={onOpenPeerLearning} className="font-semibold text-school-red hover:underline">Peer Learning</button>.
          </p>
        </div>
      )}

      <ul className="divide-y divide-stone-100 overflow-hidden rounded-xl border border-stone-200 bg-white">
        {competencies.map((competency) => {
          const open = openKey === competency.key;
          const { earned, possible } = gradeTotals(competency.items);
          return (
            <li key={competency.key}>
              <button
                type="button"
                onClick={() => setOpenKey(open ? null : competency.key)}
                aria-expanded={open}
                className="grid w-full grid-cols-1 gap-2 px-4 py-3.5 text-left hover:bg-amber-50 sm:grid-cols-[minmax(0,1fr)_minmax(140px,220px)_150px_20px] sm:items-center sm:gap-4"
              >
                <span className="min-w-0">
                  <b className="block text-stone-900">{competency.name}</b>
                  <span className="text-sm text-stone-500">
                    {plural(competency.items.length, "activity", "activities")}
                    {possible ? ` · ${earned} of ${plural(possible, "point")}` : ""}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="min-w-0 flex-1"><MasteryBar percent={competency.percent} level={competency.level} label={`${competency.name} mastery`} /></span>
                  <span className="w-11 text-right text-sm font-bold tabular-nums text-stone-900">{competency.percent === null ? "—" : `${competency.percent}%`}</span>
                </span>
                <span><LevelBadge level={competency.level} /></span>
                <ChevronDown className={`hidden h-4 w-4 text-stone-400 transition sm:block ${open ? "rotate-180" : ""}`} />
              </button>
              {open && (
                <ul className="space-y-2 border-t border-stone-100 bg-stone-50 px-4 py-3">
                  {competency.items.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm">
                      <span className="min-w-0">
                        <b className="block text-stone-800">{item.title}</b>
                        <span className="text-xs text-stone-500">Due {item.due}</span>
                      </span>
                      <span className={`text-sm font-semibold ${item.status === "missing" ? "text-school-red" : item.status === "graded" ? "text-stone-900" : "text-stone-500"}`}>
                        {item.status === "graded" ? `${item.score} / ${item.maxScore}` : itemNote[item.status]}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      {untagged > 0 && (
        <p className="text-xs text-stone-500">
          {plural(untagged, "activity", "activities")} without a competency {untagged === 1 ? "is" : "are"} not counted here.
        </p>
      )}
    </div>
  );
}
