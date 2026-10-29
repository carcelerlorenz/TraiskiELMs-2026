// Deadlines shown on the teacher and student calendars besides class
// meetings: assignments and online quizzes (knowledge checks with a deadline).

export const eventKindLabels = {
  online_quiz: "Online quiz",
  assignment: "Assignment due",
};

// Colours that also have a dark-theme version (see index.css).
export const eventKindStyles = {
  online_quiz: "bg-violet-50 text-violet-700",
  assignment: "bg-amber-100 text-amber-800",
};

// The order a day's items are listed in.
export const eventKindOrder = ["online_quiz", "assignment"];
