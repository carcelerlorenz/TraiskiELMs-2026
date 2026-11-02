// The one grading rule every grade view uses (Gradebook, a class's Students
// and Grades tabs, Mastery):
//   - graded work counts its score;
//   - missing work (the deadline passed and nothing was handed in) counts as 0;
//   - work waiting for a grade, or not due yet, is not counted until graded.

// A score as it is being typed, kept within 0 to `max` in whole or half points:
// digits only, a ".5" at most, and anything above the maximum becomes the
// maximum. Returns the value to show (unchanged `previous` when the keystroke
// does not fit, e.g. a letter, a minus sign or ".7").
export function limitScore(value, max, previous = "") {
  const text = String(value).trim();
  if (text === "") return "";
  if (!/^\d{1,3}(\.5?)?$/.test(text)) return previous;
  return Number(text) > max ? String(max) : text;
}

// Whole points as they are being typed (assignment points, rubric points):
// digits only, and anything above `max` becomes `max`. Returns the value to
// show (unchanged `previous` when the keystroke is not a digit).
export function limitWhole(value, max, previous = "") {
  const text = String(value).trim();
  if (text === "") return "";
  if (!/^\d{1,3}$/.test(text)) return previous;
  return String(Math.min(Number(text), max));
}

// The feedback written for a score out of `max` (it fills the feedback box
// until the teacher writes their own), or "" while the score is not valid.
const feedbackBands = [
  [0.9, "Excellent work! You met every part of the task. Keep it up."],
  [0.75, "Good work. A few parts need more detail or care; check the rubric to see what to improve."],
  [0.5, "You covered some of the task, but several parts are missing or unclear. Review the lesson and the rubric before your next activity."],
  [0, "This work needs much more. Review the lesson and the rubric, and ask me if you need help."],
];
export function suggestedFeedback(score, max) {
  const value = Number(score);
  if (score === "" || !Number.isFinite(value) || value < 0 || value > max || !max) return "";
  return feedbackBands.find(([share]) => value / max >= share)[1];
}

// Whether feedback was written by the app, not the teacher (so a new score
// may replace it): empty, one of the lines above, or the earlier per-criterion
// feedback ("Great work on “...”", "“...” needs the most work", and the like).
const earlierAutoFeedback = (value) =>
  value === "Excellent work on every part of this activity. Keep it up!"
  || /^(Great work on “|Work more on “)/.test(value)
  || (value.startsWith("“") && /(: good, with a few small gaps to fix\.| needs? the most work\.)/.test(value));
export function isWrittenFeedback(text) {
  const value = String(text ?? "").trim();
  return !value || feedbackBands.some(([, line]) => line === value) || earlierAutoFeedback(value);
}

// A student's state on one assignment, from their submission record (see
// toSubmission in teacherApi): "graded", "ungraded" (handed in, waiting for a
// grade), "missing", "notDue", or "notAssigned" (joined the class after the
// deadline, so it was never given to them).
export function workStatus(record) {
  if (!record) return "notAssigned";
  if (record.grade !== null && record.grade !== undefined) return "graded";
  if (record.status === "Missing") return "missing";
  if (record.status === "Not submitted") return "notDue";
  return "ungraded";
}

// items: [{ status, score, maxScore }]. percent is null when nothing counts yet.
export function gradeTotals(items) {
  let earned = 0;
  let possible = 0;
  for (const item of items) {
    if (item.status === "graded") {
      earned += item.score;
      possible += item.maxScore;
    } else if (item.status === "missing") {
      possible += item.maxScore;
    }
  }
  return { earned, possible, percent: possible ? Math.round((earned / possible) * 100) : null };
}

export const gradingRuleText =
  "Average = points earned ÷ points possible. Graded work counts its score; missing work (deadline passed, nothing handed in) counts as 0; work waiting for a grade or not due yet isn't counted until it is graded.";
