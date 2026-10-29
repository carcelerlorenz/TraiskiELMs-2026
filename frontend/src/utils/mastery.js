import { gradeTotals } from "./grading";

// Mastery, the same for the teacher's Mastery page and the student's
// My Mastery: for each learning competency, a student's percent is points
// earned ÷ points possible on the activities linked to it, by the grading
// rule in utils/grading (missing work counts as 0 after the deadline;
// ungraded and not-yet-due work is not counted).

export const masteryThresholds = {
  mastered: 85,
  proficient: 75,
  developing: 60,
};

export const masteryLevels = ["Mastered", "Proficient", "Developing", "Needs Improvement"];

export function masteryLevel(percent) {
  if (percent === null || percent === undefined) return "No grades yet";
  if (percent >= masteryThresholds.mastered) return "Mastered";
  if (percent >= masteryThresholds.proficient) return "Proficient";
  if (percent >= masteryThresholds.developing) return "Developing";
  return "Needs Improvement";
}

export const levelRanges = {
  Mastered: `${masteryThresholds.mastered}–100%`,
  Proficient: `${masteryThresholds.proficient}–${masteryThresholds.mastered - 1}%`,
  Developing: `${masteryThresholds.developing}–${masteryThresholds.proficient - 1}%`,
  "Needs Improvement": `Below ${masteryThresholds.developing}%`,
};

// "Minerals & Rocks", "minerals and rocks " and "Minerals and Rocks" are the
// same competency. An empty name means the activity is untagged.
export const competencyKey = (name) =>
  String(name ?? "").toLowerCase().replace(/&/g, " and ").replace(/\s+/g, " ").trim();

// One student's mastery per competency. items: [{ competency, status, score,
// maxScore, ... }] (status from workStatus). Untagged items are left out.
// Returns [{ key, name, percent, level, items }] sorted weakest first.
export function studentMastery(items) {
  const groups = new Map();
  for (const item of items) {
    const key = competencyKey(item.competency);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, { key, name: String(item.competency).trim(), items: [] });
    groups.get(key).items.push(item);
  }
  return [...groups.values()]
    .map((group) => {
      const { percent } = gradeTotals(group.items);
      return { ...group, percent, level: masteryLevel(percent) };
    })
    .sort(byWeakest);
}

// Lowest percent first; competencies with nothing counted yet go last.
export function byWeakest(a, b) {
  const left = a.percent ?? a.percentage ?? 101;
  const right = b.percent ?? b.percentage ?? 101;
  return left - right || a.name.localeCompare(b.name);
}

export const masteryRuleText =
  "Mastery = points earned ÷ points possible on the activities linked to a competency. Graded work counts its score; missing work (deadline passed, nothing handed in) counts as 0; work waiting for a grade or not due yet isn't counted.";
