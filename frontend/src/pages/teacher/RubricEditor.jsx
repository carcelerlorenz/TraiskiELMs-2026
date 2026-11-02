import { Plus, Trash2 } from "lucide-react";
import { adminFieldClass } from "../../components/admin/AdminUI";
import { limitWhole } from "../../utils/grading";
import {
  defaultLevels,
  levelDescription,
  rubricLevelLabels,
  rubricTemplates,
  rubricTotal,
  scaleRubric,
  templateRubric,
} from "../../utils/rubric";

const smallField =
  "w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm text-stone-900 outline-none focus:border-school-red";

// The assignment form's rubric: the pre-made one (from the activity), a
// ready-made template, the teacher's own, or none. `premade` is the
// assignment's pre-made rubric, if it has one. Any edit makes it the
// teacher's own; the points always follow the assignment's points.
export default function RubricEditor({ rubric, premade, points, onChange }) {
  const source = rubric?.source ?? "none";
  const criteria = rubric?.criteria ?? [];
  const total = rubricTotal(rubric);
  const validPoints = Number.isInteger(points) && points >= 10 && points <= 100;

  const choose = (value) => {
    if (value === "none") onChange({ source: "none", criteria: [] });
    else if (value === "premade") onChange(scaleRubric(premade, points));
    else if (value === "custom") {
      onChange({
        source: "custom",
        criteria: criteria.length
          ? criteria
          : [{ name: "", description: "", points: validPoints ? points : 10, levels: defaultLevels(validPoints ? points : 10) }],
      });
    } else onChange(templateRubric(value, validPoints ? points : 100));
  };

  const edit = (index, changes) =>
    onChange({
      source: "custom",
      criteria: criteria.map((criterion, position) => (position === index ? { ...criterion, ...changes } : criterion)),
    });
  // Typed points: whole numbers, a criterion at most the assignment's points
  // and a level at most its criterion's (limitWhole).
  const maxPoints = validPoints ? points : 100;
  const typed = (value, max, current) => Number(limitWhole(value, max, String(current)) || 0);
  // A criterion's points set its four levels (75%, 50% and 25% below).
  const setPoints = (index, value) => {
    const next = typed(value, maxPoints, criteria[index].points);
    edit(index, { points: next, levels: defaultLevels(next, criteria[index].levels.map((level) => level.description)) });
  };
  const setLevel = (index, levelIndex, changes) =>
    edit(index, {
      ...(levelIndex === 0 && changes.points !== undefined && { points: changes.points }),
      levels: criteria[index].levels.map((level, position) => (position === levelIndex ? { ...level, ...changes } : level)),
    });
  const add = () =>
    onChange({
      source: "custom",
      criteria: [...criteria, { name: "", description: "", points: 5, levels: defaultLevels(5) }],
    });
  const remove = (index) => onChange({ source: "custom", criteria: criteria.filter((_, position) => position !== index) });

  return (
    <div className="space-y-3 rounded-xl border border-stone-200 p-4 sm:col-span-2">
      <label className="block text-sm font-semibold text-stone-700">
        Rubric <span className="font-normal text-stone-500">(how the work is graded)</span>
        <select value={source} onChange={(event) => choose(event.target.value)} className={adminFieldClass}>
          {premade && <option value="premade">Pre-made (from the activity)</option>}
          {rubricTemplates.map((template) => (
            <option key={template.key} value={template.key}>Template: {template.label}</option>
          ))}
          <option value="custom">My own rubric</option>
          <option value="none">No rubric (type a score)</option>
        </select>
        <span className="mt-1 block text-xs font-normal text-stone-500">
          {source === "none"
            ? "You type the score yourself when grading."
            : "When grading, you type the total score and it is split over the criteria by their points. Students see the rubric and their breakdown."}
        </span>
      </label>

      {source !== "none" && (
        <>
          <div className="space-y-3">
            {criteria.map((criterion, index) => (
              <div key={index} className="rounded-lg bg-stone-50 p-3">
                <div className="flex items-start gap-2">
                  <input
                    value={criterion.name}
                    maxLength={150}
                    onChange={(event) => edit(index, { name: event.target.value })}
                    placeholder="Criterion, e.g. Content and ideas"
                    aria-label={`Criterion ${index + 1} name`}
                    className={`${smallField} flex-1 font-semibold`}
                  />
                  <label className="flex shrink-0 items-center gap-1 text-xs text-stone-500">
                    <input
                      inputMode="numeric"
                      maxLength={3}
                      value={criterion.points}
                      onChange={(event) => setPoints(index, event.target.value)}
                      aria-label={`${criterion.name || `Criterion ${index + 1}`} points`}
                      className={`${smallField} w-16 text-center font-semibold`}
                    />
                    pts
                  </label>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    disabled={criteria.length === 1}
                    aria-label={`Remove ${criterion.name || `criterion ${index + 1}`}`}
                    title="Remove this criterion"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-stone-400 hover:bg-white hover:text-school-red disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-semibold text-school-red">
                    Levels: {criterion.levels.map((level, levelIndex) => `${rubricLevelLabels[levelIndex]} ${level.points}`).join(" · ")}
                  </summary>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {criterion.levels.map((level, levelIndex) => (
                      <div key={levelIndex} className="rounded-lg border border-stone-200 bg-white p-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-stone-700">{rubricLevelLabels[levelIndex]}</span>
                          <label className="flex items-center gap-1 text-xs text-stone-500">
                            <input
                              inputMode="numeric"
                              maxLength={3}
                              value={level.points}
                              onChange={(event) =>
                                setLevel(index, levelIndex, {
                                  // Excellent is the criterion's points (up to the assignment's); a lower level up to Excellent.
                                  points: typed(event.target.value, levelIndex === 0 ? maxPoints : criterion.levels[0].points, level.points),
                                })
                              }
                              aria-label={`${criterion.name || `Criterion ${index + 1}`}: ${rubricLevelLabels[levelIndex]} points`}
                              className={`${smallField} w-14 text-center`}
                            />
                            pts
                          </label>
                        </div>
                        <textarea
                          rows="2"
                          maxLength={300}
                          value={level.description}
                          onChange={(event) => setLevel(index, levelIndex, { description: event.target.value })}
                          placeholder={levelDescription({ ...criterion, levels: [] }, levelIndex)}
                          aria-label={`${criterion.name || `Criterion ${index + 1}`}: what ${rubricLevelLabels[levelIndex]} looks like`}
                          className={`${smallField} mt-1.5 resize-none text-xs`}
                        />
                      </div>
                    ))}
                  </div>
                </details>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={add}
              disabled={criteria.length >= 10}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              Add criterion
            </button>
            <span className={`text-sm font-semibold ${validPoints && total !== points ? "text-school-red" : "text-stone-700"}`}>
              Total: {total} / {validPoints ? points : "?"} points
              {validPoints && total !== points && criteria.length <= points && (
                <button
                  type="button"
                  onClick={() => onChange({ ...scaleRubric(rubric, points), source: "custom" })}
                  className="ml-2 rounded-lg bg-school-red px-2.5 py-1 text-xs font-semibold text-white hover:bg-school-red-dark"
                >
                  Fit to {points} points
                </button>
              )}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
