// Grading rubrics (assignments.rubric; the server's utils/rubric.js checks and
// scores them). A rubric is { source, criteria: [{ name, description, points,
// levels: [{ points, description }] }] }, four levels per criterion, highest
// first. The teacher picks a level per criterion; the score is their sum.

export const rubricLevelLabels = ["Excellent", "Proficient", "Developing", "Beginning"];
const levelShares = [1, 0.75, 0.5, 0.25];

// Shown under a level when its criterion has no description of its own.
export const genericLevelDescriptions = [
  "Fully meets what is asked: complete, clear and correct.",
  "Mostly meets what is asked, with minor gaps.",
  "Partly meets what is asked, with major gaps.",
  "Started, but far from what is asked.",
];

// Ready-made rubrics: each criterion's share of the points and what each
// level looks like.
export const rubricTemplates = [
  {
    key: "essay",
    label: "Essay / Written response",
    criteria: [
      ["Content and ideas", 40, [
        "Ideas are accurate, complete and well explained.",
        "Ideas are accurate and mostly explained.",
        "Some ideas are unclear, incomplete or inaccurate.",
        "Ideas are missing, off-topic or mostly inaccurate.",
      ]],
      ["Organization", 25, [
        "Clear introduction, body and conclusion; ideas flow logically.",
        "Clear parts; a few ideas are out of order.",
        "Parts are hard to follow; ideas jump around.",
        "No clear order or structure.",
      ]],
      ["Use of evidence or examples", 20, [
        "Strong, relevant examples support every point.",
        "Relevant examples support most points.",
        "Few examples, or some are not relevant.",
        "No examples or support.",
      ]],
      ["Grammar and mechanics", 15, [
        "No errors in grammar, spelling or punctuation.",
        "A few minor errors that do not affect meaning.",
        "Several errors that make parts hard to read.",
        "Many errors that make the work hard to understand.",
      ]],
    ],
  },
  {
    key: "lab",
    label: "Lab report",
    criteria: [
      ["Procedure and data", 30, [
        "Steps are complete; data is accurate and well recorded.",
        "Steps are mostly complete; data has minor gaps.",
        "Steps or data are incomplete.",
        "Procedure or data is missing.",
      ]],
      ["Analysis", 30, [
        "Results are correctly explained with calculations shown.",
        "Results are explained with small errors.",
        "Analysis is partial or has major errors.",
        "Little or no analysis.",
      ]],
      ["Conclusion", 25, [
        "Answers the problem and is supported by the data.",
        "Answers the problem; support is partly shown.",
        "Conclusion is vague or not supported by the data.",
        "No conclusion, or it does not answer the problem.",
      ]],
      ["Format and neatness", 15, [
        "All parts present, labeled and neat.",
        "Most parts present and neat.",
        "Some parts missing or untidy.",
        "Disorganized and hard to read.",
      ]],
    ],
  },
  {
    key: "project",
    label: "Project / Output",
    criteria: [
      ["Content accuracy", 35, [
        "All information is correct and complete.",
        "Information is correct with minor gaps.",
        "Some information is incorrect or missing.",
        "Most information is incorrect or missing.",
      ]],
      ["Creativity", 25, [
        "Original, engaging and thoughtfully designed.",
        "Shows some original ideas.",
        "Mostly copied or plain.",
        "No effort at originality.",
      ]],
      ["Effort and completeness", 25, [
        "Every requirement is met with care.",
        "Most requirements are met.",
        "Several requirements are missing.",
        "Largely incomplete.",
      ]],
      ["Presentation", 15, [
        "Neat, clear and easy to follow.",
        "Mostly neat and clear.",
        "Hard to follow in places.",
        "Messy or confusing.",
      ]],
    ],
  },
  {
    key: "reflection",
    label: "Reflection / Journal",
    criteria: [
      ["Depth of reflection", 40, [
        "Thoughtful insights about what was learned and why it matters.",
        "Some insight beyond summary.",
        "Mostly a summary with little reflection.",
        "No real reflection.",
      ]],
      ["Connection to the lesson", 30, [
        "Clearly connects to the lesson and real life.",
        "Connects to the lesson.",
        "Weak connection to the lesson.",
        "No connection to the lesson.",
      ]],
      ["Clarity", 30, [
        "Clear, well-written and easy to read.",
        "Mostly clear with minor errors.",
        "Unclear in parts.",
        "Hard to understand.",
      ]],
    ],
  },
];

export const rubricSourceLabels = {
  premade: "Pre-made (from the activity)",
  custom: "Teacher's own",
  ...Object.fromEntries(rubricTemplates.map((template) => [template.key, template.label])),
};

// Splits `target` in proportion to `values` as whole numbers that add up
// exactly (largest remainder), at least 1 each. Same as the server's.
export function apportion(values, target) {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (!total || target < values.length) return values;
  const exact = values.map((value) => (value * target) / total);
  const result = exact.map((value) => Math.max(1, Math.floor(value)));
  let left = target - result.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; left > 0; i = (i + 1) % order.length, left -= 1) result[order[i].index] += 1;
  for (let i = result.length - 1; left < 0; i = (i - 1 + result.length) % result.length) {
    if (result[i] > 1) {
      result[i] -= 1;
      left += 1;
    }
  }
  return result;
}

export const defaultLevels = (points, descriptions = []) =>
  levelShares.map((share, index) => ({ points: Math.round(points * share), description: descriptions[index] ?? "" }));

export const rubricTotal = (rubric) =>
  (rubric?.criteria ?? []).reduce((sum, criterion) => sum + Number(criterion.points || 0), 0);

// A template's rubric worth `maxPoints`.
export function templateRubric(key, maxPoints) {
  const template = rubricTemplates.find((item) => item.key === key);
  const points = apportion(template.criteria.map(([, share]) => share), maxPoints);
  return {
    source: key,
    criteria: template.criteria.map(([name, , descriptions], index) => ({
      name,
      description: "",
      points: points[index],
      levels: defaultLevels(points[index], descriptions),
    })),
  };
}

// The rubric worth `target` points, each criterion and level keeping its share.
export function scaleRubric(rubric, target) {
  const criteria = rubric?.criteria ?? [];
  if (!criteria.length || !Number.isInteger(target) || target < criteria.length || rubricTotal(rubric) === target) return rubric;
  const points = apportion(criteria.map((criterion) => criterion.points), target);
  return {
    ...rubric,
    criteria: criteria.map((criterion, index) => ({
      ...criterion,
      points: points[index],
      levels: criterion.levels.map((level) => ({
        ...level,
        points: criterion.points ? Math.round((level.points * points[index]) / criterion.points) : 0,
      })),
    })),
  };
}

// What stops the rubric from being saved with an assignment worth `points`, or "".
export function rubricProblem(rubric, points) {
  const criteria = rubric?.criteria ?? [];
  if (rubric?.source === "none" || rubric?.source === "premade") return "";
  if (!criteria.length) return "Add at least one rubric criterion, or choose No rubric.";
  if (criteria.length > 10) return "A rubric can have at most 10 criteria.";
  for (const criterion of criteria) {
    const name = criterion.name.trim();
    if (!name) return "Every rubric criterion needs a name.";
    const values = criterion.levels.map((level) => Number(level.points));
    if (values.some((value) => !Number.isInteger(value) || value < 0) || values[0] < 1) {
      return `“${name}”: give each level whole-number points (Excellent at least 1).`;
    }
    if (values.some((value, index) => index > 0 && value > values[index - 1])) {
      return `“${name}”: a level cannot be worth more than the level above it.`;
    }
  }
  const total = rubricTotal(rubric);
  return total === points ? "" : `The rubric adds up to ${total} points, but the assignment is worth ${points}. Use “Fit to ${points} points”.`;
}

// A total score split over the criteria by their points, in half points that
// add up exactly, none above its criterion's points. Same as the server's.
export function splitScore(maxes, score) {
  const total = maxes.reduce((sum, max) => sum + max, 0);
  const units = Math.round(score * 2);
  const exact = maxes.map((max) => (total ? (max * units) / total : 0));
  const result = exact.map((value) => Math.floor(value));
  let left = units - result.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder);
  for (const { index } of order) {
    if (left <= 0) break;
    if (result[index] < maxes[index] * 2) {
      result[index] += 1;
      left -= 1;
    }
  }
  return result.map((value) => value / 2);
}

// The level (index, 0 = Excellent) that points reach for a criterion worth
// `max`, the same bands as the server's levelForPoints; null when not given.
export function levelIndexForPoints(points, max) {
  if (points === "" || points === null || points === undefined || !Number.isFinite(Number(points))) return null;
  const share = max ? Number(points) / max : 0;
  return share >= 0.9 ? 0 : share >= 0.7 ? 1 : share >= 0.45 ? 2 : 3;
}

// Feedback written from the levels given (the teacher can still edit it):
// what was done well, and what to work on.
export function rubricFeedback(rubric, levels) {
  if (!rubric || levels.some((level) => level === null)) return "";
  const named = (level) => rubric.criteria.filter((_, index) => levels[index] === level).map((criterion) => `“${criterion.name}”`);
  const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);
  const [excellent, proficient, developing, beginning] = [0, 1, 2, 3].map(named);
  const lines = [];
  if (excellent.length === rubric.criteria.length) return "Excellent work on every part of this activity. Keep it up!";
  if (excellent.length) lines.push(`Great work on ${list(excellent)}.`);
  if (proficient.length) lines.push(`${list(proficient)}: good, with a few small gaps to fix.`);
  if (developing.length) lines.push(`Work more on ${list(developing)}: parts of it are missing or unclear.`);
  if (beginning.length) lines.push(`${list(beginning)} ${beginning.length > 1 ? "need" : "needs"} the most work. Review the lesson and ask me if you need help.`);
  return lines.join(" ");
}

export const levelDescription = (criterion, index) =>
  criterion.levels[index]?.description || (index === 0 && criterion.description) || genericLevelDescriptions[index];
