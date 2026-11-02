// Quiz assignments (assignments.quiz; the server's utils/quiz.js checks the
// questions and scores the answers). Question shapes:
//   choice     { type, text, choices, answer: index, points }
//   truefalse  { type, text, answer: true | false, points }
//   blank      { type, text (with ___), answers: [accepted], points }
//   match      { type, text, pairs: [{ item, answer }], points }
// Students get them without answers; a match question comes as { items, bank }.

export const quizTypeLabels = {
  choice: "Multiple choice",
  truefalse: "True or False",
  blank: "Fill in the blank",
  match: "Drag and drop",
};

export function newQuestion(type) {
  if (type === "choice") return { type, text: "", choices: ["", "", "", ""], answer: 0, points: 1 };
  if (type === "truefalse") return { type, text: "", answer: true, points: 1 };
  if (type === "blank") return { type, text: "", answers: [""], points: 1 };
  return { type, text: "", pairs: [{ item: "", answer: "" }, { item: "", answer: "" }, { item: "", answer: "" }], points: 3 };
}

export const quizTotal = (questions) => (questions ?? []).reduce((sum, question) => sum + Number(question.points || 0), 0);

// What stops the quiz from being saved, or "" (the server checks again).
export function quizProblem(questions) {
  if (!questions.length) return "Add at least one question.";
  for (const [index, question] of questions.entries()) {
    const label = `Question ${index + 1}`;
    if (question.type !== "match" && !question.text.trim()) return `${label}: write the question.`;
    if (question.type === "choice" && question.choices.some((choice) => !choice.trim())) return `${label}: fill in every choice or remove the empty ones.`;
    if (question.type === "blank" && !question.answers.some((answer) => answer.trim())) return `${label}: give the correct answer.`;
    if (question.type === "match" && question.pairs.some((pair) => !pair.item.trim() || !pair.answer.trim())) return `${label}: fill in every pair or remove the empty ones.`;
  }
  const total = quizTotal(questions);
  return total > 100 ? `The questions add up to ${total} points. A quiz can be worth at most 100.` : "";
}

// The questions as the server stores them (blank answers trimmed, empty spellings dropped).
export const quizPayload = (questions) =>
  questions.map((question) =>
    question.type === "blank" ? { ...question, answers: question.answers.map((answer) => answer.trim()).filter(Boolean) } : question,
  );

// The correct answers of full questions (the teacher has them), in answer form.
export const answerKeyOf = (questions) =>
  questions.map((question) =>
    question.type === "blank" ? question.answers[0] : question.type === "match" ? question.pairs.map((pair) => pair.answer) : question.answer,
  );

// A student's answer, as text, for the teacher's review and the student's results.
export function answerText(question, answer) {
  if (answer === null || answer === undefined || answer === "") return "No answer";
  if (question.type === "choice") return question.choices?.[answer] ?? "No answer";
  if (question.type === "truefalse") return answer ? "True" : "False";
  if (question.type === "match") return null;
  return String(answer);
}
