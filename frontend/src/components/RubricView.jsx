import { levelDescription, rubricLevelLabels } from "../utils/rubric";

// The points a level covers: Excellent its own points, each lower level from
// its points up to just under the level above, Beginning from 0.
function levelRange(criterion, index) {
  const levels = criterion.levels;
  if (index === 0) return String(levels[0].points);
  const low = index === levels.length - 1 ? 0 : levels[index].points;
  const high = Math.max(low, levels[index - 1].points - 1);
  return low === high ? String(low) : `${low}–${high}`;
}

// The rubric as a table, like a printed grading rubric: one row per
// criterion, a column per level (what it looks like and its points), and the
// criterion's points. Teachers grade by it; students see what is expected.
export function RubricTable({ rubric, title = "Grading rubric" }) {
  if (!rubric?.criteria?.length) return null;
  const total = rubric.criteria.reduce((sum, criterion) => sum + criterion.points, 0);
  return (
    <div className="rounded-xl border border-stone-200 bg-white">
      <p className="border-b border-stone-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-school-red">{title}</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead className="bg-stone-50 text-stone-700">
            <tr>
              <th className="border-b border-stone-200 px-3 py-2 font-semibold">Criteria</th>
              {rubricLevelLabels.map((label) => (
                <th key={label} className="border-b border-l border-stone-200 px-3 py-2 font-semibold">{label}</th>
              ))}
              <th className="border-b border-l border-stone-200 px-3 py-2 text-right font-semibold">Points</th>
            </tr>
          </thead>
          <tbody className="align-top text-stone-700">
            {rubric.criteria.map((criterion, index) => (
              <tr key={index}>
                <th scope="row" className="border-b border-stone-100 px-3 py-2 font-semibold text-stone-900">{criterion.name}</th>
                {criterion.levels.map((level, levelIndex) => (
                  <td key={levelIndex} className="border-b border-l border-stone-100 px-3 py-2">
                    <span className="block">{levelDescription(criterion, levelIndex)}</span>
                    <span className="mt-1 block font-semibold text-stone-500">{levelRange(criterion, levelIndex)} pts</span>
                  </td>
                ))}
                <td className="border-b border-l border-stone-100 px-3 py-2 text-right font-semibold text-stone-900">{criterion.points}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={rubricLevelLabels.length + 1} className="px-3 py-2 text-right font-semibold text-stone-900">Total</td>
              <td className="border-l border-stone-100 px-3 py-2 text-right font-bold text-stone-900">{total}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// The teacher's score sheet with a rubric: the points for each criterion,
// typed like the Points column of a printed rubric, added up into the score.
export function RubricScoreSheet({ rubric, points, score, maxPoints, onChange }) {
  return (
    <div className="mt-5">
      <p className="text-xs text-stone-500">Type the points for each criterion. Use the grading rubric beside the work as your guide.</p>
      <div className="mt-2 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
        {rubric.criteria.map((criterion, index) => {
          const value = points[index];
          const invalid = value !== "" && (!Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > criterion.points);
          return (
            <label key={index} className="flex items-center gap-3 px-3 py-2">
              <span className="min-w-0 flex-1 text-sm font-semibold text-stone-800">{criterion.name}</span>
              <input
                type="number"
                min="0"
                max={criterion.points}
                step="0.5"
                value={value}
                onChange={(event) => onChange(index, event.target.value)}
                aria-label={`${criterion.name} points, out of ${criterion.points}`}
                className={`w-16 rounded-lg border bg-white px-2 py-1.5 text-center text-sm font-bold text-stone-900 outline-none ${
                  invalid ? "border-school-red ring-2 ring-school-red/20" : "border-stone-300 focus:border-school-red"
                }`}
              />
              <span className="w-10 shrink-0 text-sm font-semibold text-stone-500">/ {criterion.points}</span>
            </label>
          );
        })}
        <p className="flex items-center justify-between bg-stone-50 px-3 py-2.5 text-sm font-semibold text-stone-700">
          Total score
          <span className="font-black text-stone-900">
            {score === null ? "—" : score} <span className="font-semibold text-stone-500">/ {maxPoints}</span>
          </span>
        </p>
      </div>
    </div>
  );
}

// A graded rubric: the points given for each criterion and the level they reach.
export function RubricBreakdown({ scores }) {
  if (!scores?.length) return null;
  return (
    <div className="rounded-xl border border-stone-200 bg-white">
      <p className="border-b border-stone-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-school-red">Rubric breakdown</p>
      <ul className="divide-y divide-stone-100">
        {scores.map((row, index) => (
          <li key={index} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
            <span className="min-w-0">
              <span className="block font-semibold text-stone-800">{row.name}</span>
              <span className="block text-xs text-stone-500">{row.level}</span>
            </span>
            <span className="shrink-0 font-semibold text-stone-700">{row.points} / {row.max}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
