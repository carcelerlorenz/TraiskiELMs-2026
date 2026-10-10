import oralcom from "./oralcom.js";
import genmath from "./genmath.js";
import els from "./els.js";
import genbio1 from "./genbio1.js";
import perdev from "./perdev.js";
import precal from "./precal.js";

// The example course outline: for each subject, eight modules in teaching
// order, two per grading period. Used by seedLessons.js (modules, lesson
// pages, activities, quizzes) and handoutContent.js (handout PDFs).
//
// Each module:
//   title, description, term      "Prelim" | "Midterm" | "Pre-final" | "Final"
//   assignment                    title of the class assignment its Learning
//                                 Activity links to, or null
//   handout                       { objectives, content, questions, answers }
//                                 (see handoutContent.js); modules that already
//                                 had a handout keep it there and omit this
//   activity                      content blocks: what the student does
//   quiz                          five { question, choices (4), answer (index
//                                 0-3), explanation } items
//
// Content blocks (plain ASCII):
//   ["h", heading]  ["p", text]  ["bullet", text]  ["term", label, text]
//   ["note", text]  ["table", { widths, labels, rows }]
export const terms = ["Prelim", "Midterm", "Pre-final", "Final"];

export const subjects = [oralcom, genmath, els, genbio1, perdev, precal];
