// The one grading rule every grade view uses (Gradebook, a class's Students
// and Grades tabs, Mastery):
//   - graded work counts its score;
//   - missing work (the deadline passed and nothing was handed in) counts as 0;
//   - work waiting for a grade, or not due yet, is not counted until graded.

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
