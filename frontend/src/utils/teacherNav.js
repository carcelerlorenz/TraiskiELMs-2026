// Opening the teacher's Assignments page on a given tab ("to-grade",
// "missing") from another page, e.g. the dashboard's "To Grade" card.
// Kept for this tab only and read once.
const key = "traiski-assignments-view";

export function openAssignmentsOn(view) {
  try {
    sessionStorage.setItem(key, view);
  } catch {
    // Private windows may refuse; the page then opens on All assignments.
  }
}

export function takeAssignmentsView() {
  try {
    const view = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    return view;
  } catch {
    return null;
  }
}
