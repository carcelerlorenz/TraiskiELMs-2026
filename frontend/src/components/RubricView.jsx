import { levelDescription, rubricLevelLabels } from "../utils/rubric";

// The teacher's grading form with a rubric: one level per criterion (four
// buttons each), the chosen level's description, and the total added up.
// "Set all" picks one level for every criterion, to adjust from there.
export function RubricGrading({ rubric, levels, score, maxPoints, onChoose, onChooseAll }) {
  return (
    <div className="mt-5 space-y-4">
      <div>
        <p className="text-xs font-semibold text-stone-500">Set all criteria to</p>
        <div className="mt-1.5 grid grid-cols-4 gap-1">
          {rubricLevelLabels.map((label, level) => (
            <button
              key={label}
              type="button"
              onClick={() => onChooseAll(level)}
              className="rounded-lg border border-dashed border-stone-300 px-1 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-stone-600 hover:border-school-red hover:text-school-red"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {rubric.criteria.map((criterion, index) => {
        const chosen = levels[index];
        return (
          <fieldset key={index}>
            <legend className="flex w-full items-baseline justify-between gap-2 text-sm font-semibold text-stone-800">
              <span>{criterion.name}</span>
              <span className="shrink-0 text-xs font-normal text-stone-500">
                {chosen === null ? `— / ${criterion.points}` : `${criterion.levels[chosen].points} / ${criterion.points}`}
              </span>
            </legend>
            <div className="mt-1.5 grid grid-cols-4 gap-1">
              {criterion.levels.map((level, levelIndex) => (
                <button
                  key={levelIndex}
                  type="button"
                  onClick={() => onChoose(index, levelIndex)}
                  aria-pressed={chosen === levelIndex}
                  title={levelDescription(criterion, levelIndex)}
                  className={`rounded-lg border px-1 py-1.5 text-center transition ${
                    chosen === levelIndex
                      ? "border-school-red bg-school-red text-white"
                      : "border-stone-200 bg-white text-stone-700 hover:border-school-red/50"
                  }`}
                >
                  <span className="block text-sm font-bold">{level.points}</span>
                  <span className="block truncate text-[10px] font-semibold uppercase tracking-wide">{rubricLevelLabels[levelIndex]}</span>
                </button>
              ))}
            </div>
            {chosen !== null && <p className="mt-1 text-xs text-stone-500">{levelDescription(criterion, chosen)}</p>}
          </fieldset>
        );
      })}
      <p className="flex items-center justify-between rounded-lg bg-white px-3 py-2.5 text-sm font-semibold text-stone-700">
        Score (added up)
        <span className="font-black text-stone-900">
          {score === null ? "—" : score} <span className="font-semibold text-stone-500">/ {maxPoints}</span>
        </span>
      </p>
    </div>
  );
}

// What a student (or teacher) sees: the rubric's criteria, and after grading
// the level and points given for each. `scores` is the saved breakdown.
export function RubricBreakdown({ rubric, scores }) {
  const rows = scores?.length
    ? scores.map((item) => ({ name: item.name, max: item.max, level: item.level, points: item.points }))
    : (rubric?.criteria ?? []).map((criterion) => ({ name: criterion.name, max: criterion.points, description: criterion.description }));
  if (!rows.length) return null;
  return (
    <div className="rounded-xl border border-stone-200 bg-white">
      <p className="border-b border-stone-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-school-red">
        {scores?.length ? "Rubric breakdown" : "How your work is graded"}
      </p>
      <ul className="divide-y divide-stone-100">
        {rows.map((row, index) => (
          <li key={index} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
            <span className="min-w-0">
              <span className="block font-semibold text-stone-800">{row.name}</span>
              {row.level && <span className="block text-xs text-stone-500">{row.level}</span>}
              {!row.level && row.description && <span className="block text-xs text-stone-500">{row.description}</span>}
            </span>
            <span className="shrink-0 font-semibold text-stone-700">
              {row.level ? `${row.points} / ${row.max}` : `${row.max} pts`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
