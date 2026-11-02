import { useState } from "react";
import { Check, X } from "lucide-react";
import { answerText, quizTypeLabels } from "../utils/quiz";

const optionClass = (chosen) =>
  `flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition ${
    chosen ? "border-school-red bg-red-50 text-stone-900" : "border-stone-200 bg-white text-stone-700 hover:border-school-red/50"
  }`;

function QuestionHeading({ question, index, earned }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <p className="text-sm font-semibold text-stone-900">
        <span className="text-school-red">{index + 1}.</span> {question.text}
      </p>
      <span className="shrink-0 text-xs font-semibold text-stone-500">
        {earned === undefined ? `${question.points} ${question.points === 1 ? "pt" : "pts"}` : `${earned} / ${question.points}`}
      </span>
    </div>
  );
}

// A quiz assignment being answered. `questions` come without answers (a match
// question has `items` and a shuffled `bank`). Calls onSubmit(answers): a
// choice index, true/false, the typed text, or for match the answer in each box.
export function QuizTaker({ questions, submitting, onSubmit }) {
  const [answers, setAnswers] = useState(() =>
    questions.map((question) => (question.type === "match" ? question.items.map(() => null) : null)),
  );
  const [confirming, setConfirming] = useState(false);
  const set = (index, value) => setAnswers((current) => current.map((answer, position) => (position === index ? value : answer)));
  const unanswered = answers.filter((answer, index) =>
    questions[index].type === "match" ? answer.some((placed) => !placed) : answer === null || answer === "",
  ).length;

  return (
    <div className="mt-6 space-y-4">
      {questions.map((question, index) => (
        <div key={index} className="rounded-xl border border-stone-200 p-4">
          <QuestionHeading question={question} index={index} />
          <p className="mt-0.5 text-xs text-stone-500">{quizTypeLabels[question.type]}</p>
          {question.type === "choice" && (
            <div className="mt-3 space-y-2">
              {question.choices.map((choice, choiceIndex) => (
                <button key={choiceIndex} type="button" onClick={() => set(index, choiceIndex)} aria-pressed={answers[index] === choiceIndex} className={optionClass(answers[index] === choiceIndex)}>
                  <span className="font-bold text-school-red">{String.fromCharCode(65 + choiceIndex)}.</span>
                  <span>{choice}</span>
                </button>
              ))}
            </div>
          )}
          {question.type === "truefalse" && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[true, false].map((value) => (
                <button key={String(value)} type="button" onClick={() => set(index, value)} aria-pressed={answers[index] === value} className={`${optionClass(answers[index] === value)} justify-center font-semibold`}>
                  {value ? "True" : "False"}
                </button>
              ))}
            </div>
          )}
          {question.type === "blank" && (
            <input
              value={answers[index] ?? ""}
              maxLength={150}
              onChange={(event) => set(index, event.target.value)}
              placeholder="Type your answer"
              aria-label={`Answer to question ${index + 1}`}
              className="mt-3 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-school-red"
            />
          )}
          {question.type === "match" && (
            <MatchQuestion question={question} placed={answers[index]} onChange={(value) => set(index, value)} />
          )}
        </div>
      ))}

      {confirming ? (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-stone-700">
          <b className="block text-stone-900">Submit your answers?</b>
          <span className="mt-1 block">
            You can take this quiz only once. {unanswered ? `${unanswered} ${unanswered === 1 ? "question is" : "questions are"} not fully answered.` : "Every question is answered."}
          </span>
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={() => setConfirming(false)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-white">Keep answering</button>
            <button type="button" disabled={submitting} onClick={() => onSubmit(answers)} className="rounded-xl bg-school-red px-4 py-2.5 text-sm font-bold text-white hover:bg-school-red-dark disabled:opacity-70">
              {submitting ? "Submitting..." : "Submit quiz"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex justify-end">
          <button type="button" onClick={() => setConfirming(true)} className="rounded-xl bg-school-red px-5 py-2.5 text-sm font-bold text-white hover:bg-school-red-dark">
            Submit quiz
          </button>
        </div>
      )}
    </div>
  );
}

// Drag and drop: drag an answer from the bank into the box beside its item,
// or tap an answer, then tap a box (for phones). Tap a placed answer to take it back.
function MatchQuestion({ question, placed, onChange }) {
  const [held, setHeld] = useState(null);
  const bank = question.bank.filter((answer) => !placed.includes(answer));
  const put = (boxIndex, answer) => {
    onChange(placed.map((value, position) => (position === boxIndex ? answer : value === answer ? null : value)));
    setHeld(null);
  };

  return (
    <div className="mt-3 space-y-3">
      <div className="flex min-h-11 flex-wrap gap-2 rounded-lg border border-dashed border-stone-300 bg-stone-50 p-2">
        {bank.length ? bank.map((answer) => (
          <button
            key={answer}
            type="button"
            draggable
            onDragStart={(event) => event.dataTransfer.setData("text/plain", answer)}
            onClick={() => setHeld(held === answer ? null : answer)}
            aria-pressed={held === answer}
            className={`cursor-grab rounded-lg border px-3 py-1.5 text-sm font-semibold shadow-sm active:cursor-grabbing ${held === answer ? "border-school-red bg-school-red text-white" : "border-stone-300 bg-white text-stone-800 hover:border-school-red"}`}
          >
            {answer}
          </button>
        )) : <span className="self-center px-1 text-xs text-stone-500">All answers placed. Tap one in a box to move it back.</span>}
      </div>
      {held && <p className="text-xs font-semibold text-school-red">Now tap the box where “{held}” goes.</p>}
      <div className="space-y-2">
        {question.items.map((item, boxIndex) => (
          <div key={boxIndex} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-2">
            <span className="text-sm font-semibold text-stone-800">{item}</span>
            <div
              role="button"
              tabIndex={0}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const answer = event.dataTransfer.getData("text/plain");
                if (answer) put(boxIndex, answer);
              }}
              onClick={() => {
                if (held) put(boxIndex, held);
                else if (placed[boxIndex]) onChange(placed.map((value, position) => (position === boxIndex ? null : value)));
              }}
              onKeyDown={(event) => {
                if ((event.key === "Enter" || event.key === " ") && held) put(boxIndex, held);
              }}
              aria-label={`Box for ${item}${placed[boxIndex] ? `: ${placed[boxIndex]}` : ""}`}
              className={`flex min-h-10 items-center rounded-lg border-2 border-dashed px-3 py-1.5 text-sm ${
                placed[boxIndex] ? "border-school-red/40 bg-red-50 font-semibold text-stone-900" : held ? "border-school-red bg-white text-stone-400" : "border-stone-300 bg-white text-stone-400"
              }`}
            >
              {placed[boxIndex] ?? "Drop the answer here"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// A taken quiz: each answer, right or wrong, and the points it earned.
// `answerKey` (one correct answer per question, in answer form) shows the
// correct answers; leave it out to hide them.
export function QuizReview({ questions, results, answerKey }) {
  return (
    <div className="space-y-3">
      {questions.map((question, index) => {
        const result = results?.[index] ?? { answer: null, earned: 0 };
        const right = result.earned >= question.points;
        const partly = !right && result.earned > 0;
        const key = answerKey?.[index];
        return (
          <div key={index} className={`rounded-xl border p-4 ${right ? "border-emerald-200 bg-emerald-50/60" : partly ? "border-amber-200 bg-amber-50/60" : "border-red-200 bg-red-50/60"}`}>
            <QuestionHeading question={question} index={index} earned={result.earned} />
            {question.type === "match" ? (
              <ul className="mt-2 space-y-1 text-sm">
                {(question.items ?? question.pairs.map((pair) => pair.item)).map((item, itemIndex) => {
                  const given = result.answer?.[itemIndex] ?? null;
                  const correct = Array.isArray(key) ? key[itemIndex] : null;
                  const ok = correct !== null && given !== null && String(given).toLowerCase() === String(correct).toLowerCase();
                  return (
                    <li key={itemIndex} className="flex flex-wrap items-center gap-x-2">
                      {correct !== null && (ok ? <Check className="h-4 w-4 text-emerald-600" /> : <X className="h-4 w-4 text-school-red" />)}
                      <span className="font-semibold text-stone-800">{item}:</span>
                      <span className="text-stone-700">{given ?? "No answer"}</span>
                      {correct !== null && !ok && <span className="text-xs text-emerald-700">(correct: {correct})</span>}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm">
                {right ? <Check className="h-4 w-4 text-emerald-600" /> : <X className="h-4 w-4 text-school-red" />}
                <span className="text-stone-500">Answer:</span>
                <span className="font-semibold text-stone-800">{answerText(question, result.answer)}</span>
                {!right && key !== undefined && key !== null && (
                  <span className="text-xs text-emerald-700">(correct: {answerText(question, key)})</span>
                )}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
