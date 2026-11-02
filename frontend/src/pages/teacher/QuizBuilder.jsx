import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Check, Library, Plus, Trash2 } from "lucide-react";
import { quizTypeLabels, newQuestion, quizTotal } from "../../utils/quiz";
import { teacherRequests } from "../../utils/teacherApi";
import { apiErrorMessage } from "../../utils/sharedApi";

const smallField =
  "w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-school-red";
const iconButton =
  "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-stone-400 hover:bg-white hover:text-school-red disabled:opacity-30";

// The questions of a quiz assignment. `module` (optional) offers its
// ready-made questions to add; `source` says the quiz was filled from it
// ({ module, count }); `needsModule`: a new quiz with no module chosen yet.
export default function QuizBuilder({ questions, onChange, module, source, needsModule }) {
  const [bank, setBank] = useState(null);
  const total = quizTotal(questions);

  const update = (index, changes) =>
    onChange(questions.map((question, position) => (position === index ? { ...question, ...changes } : question)));
  const move = (index, step) => {
    const next = [...questions];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
  };

  return (
    <div className="space-y-3 rounded-xl border border-stone-200 p-4 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-stone-700">
          Questions <span className="font-normal text-stone-500">(checked automatically; the score goes to the Gradebook)</span>
        </p>
        <span className="text-sm font-semibold text-stone-700">Total: {total} {total === 1 ? "point" : "points"}</span>
      </div>

      {needsModule && (
        <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-stone-700">
          Choose the <b>Module</b> above and its ready-made questions are added here for you to check and edit.
        </p>
      )}
      {source?.count > 0 && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-stone-700">
          <b>{source.count} ready-made questions</b> from Module {source.module.number}: {source.module.title} were added. Check them, then edit, remove or add your own.
        </p>
      )}
      {source?.count === 0 && (
        <p className="rounded-lg bg-stone-50 px-3 py-2.5 text-sm text-stone-600">Module {source.module.number} has no ready-made questions yet. Write your own below.</p>
      )}
      {module && (
        <button
          type="button"
          onClick={() => setBank(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-dashed border-school-red/50 px-3 py-2 text-sm font-semibold text-school-red hover:bg-red-50"
        >
          <Library className="h-4 w-4" />
          {source?.count ? `Add more from Module ${module.number}` : `Add ready-made questions from Module ${module.number}`}
        </button>
      )}
      {bank && (
        <QuestionBank
          module={module}
          onClose={() => setBank(null)}
          onAdd={(picked) => {
            onChange([...questions, ...picked]);
            setBank(null);
          }}
        />
      )}

      {questions.map((question, index) => (
        <div key={index} className="rounded-lg bg-stone-50 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-stone-700">{index + 1}.</span>
            <select
              value={question.type}
              onChange={(event) => update(index, { ...newQuestion(event.target.value), text: question.text, points: question.points })}
              aria-label={`Question ${index + 1} type`}
              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-stone-900 outline-none focus:border-school-red"
            >
              {Object.entries(quizTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <label className="flex items-center gap-1 text-xs text-stone-500">
              <input
                type="number"
                min="1"
                max="50"
                value={question.points}
                onChange={(event) => update(index, { points: Math.max(1, Math.min(50, Math.round(Number(event.target.value) || 1))) })}
                aria-label={`Question ${index + 1} points`}
                className={`${smallField} w-16 text-center`}
              />
              pts
            </label>
            <span className="flex-1" />
            <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label="Move up" className={iconButton}><ArrowUp className="h-4 w-4" /></button>
            <button type="button" onClick={() => move(index, 1)} disabled={index === questions.length - 1} aria-label="Move down" className={iconButton}><ArrowDown className="h-4 w-4" /></button>
            <button type="button" onClick={() => onChange(questions.filter((_, position) => position !== index))} aria-label={`Remove question ${index + 1}`} className={iconButton}><Trash2 className="h-4 w-4" /></button>
          </div>
          <QuestionEditor question={question} index={index} onChange={(changes) => update(index, changes)} />
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        {Object.entries(quizTypeLabels).map(([type, label]) => (
          <button
            key={type}
            type="button"
            onClick={() => onChange([...questions, newQuestion(type)])}
            disabled={questions.length >= 50}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function QuestionEditor({ question, index, onChange }) {
  const name = `Question ${index + 1}`;
  const textField = (placeholder) => (
    <textarea
      rows="2"
      maxLength={1000}
      value={question.text}
      onChange={(event) => onChange({ text: event.target.value })}
      placeholder={placeholder}
      aria-label={`${name} text`}
      className={`${smallField} mt-2 resize-none`}
    />
  );

  if (question.type === "choice") {
    return (
      <>
        {textField("Question, e.g. Which planet is closest to the Sun?")}
        <div className="mt-2 space-y-1.5">
          {question.choices.map((choice, choiceIndex) => (
            <div key={choiceIndex} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChange({ answer: choiceIndex })}
                aria-pressed={question.answer === choiceIndex}
                title="Mark as the correct answer"
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border ${question.answer === choiceIndex ? "border-emerald-600 bg-emerald-600 text-white" : "border-stone-300 bg-white text-transparent hover:border-emerald-600"}`}
              >
                <Check className="h-4 w-4" />
              </button>
              <input
                value={choice}
                maxLength={300}
                onChange={(event) => onChange({ choices: question.choices.map((item, position) => (position === choiceIndex ? event.target.value : item)) })}
                placeholder={`Choice ${String.fromCharCode(65 + choiceIndex)}`}
                aria-label={`${name} choice ${choiceIndex + 1}`}
                className={smallField}
              />
              <button
                type="button"
                disabled={question.choices.length <= 2}
                onClick={() => onChange({
                  choices: question.choices.filter((_, position) => position !== choiceIndex),
                  answer: question.answer === choiceIndex ? 0 : question.answer > choiceIndex ? question.answer - 1 : question.answer,
                })}
                aria-label={`Remove choice ${choiceIndex + 1}`}
                className={iconButton}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span className="text-xs text-stone-500">Click the circle beside the correct answer.</span>
          {question.choices.length < 6 && (
            <button type="button" onClick={() => onChange({ choices: [...question.choices, ""] })} className="text-xs font-semibold text-school-red hover:underline">+ Add choice</button>
          )}
        </div>
      </>
    );
  }

  if (question.type === "truefalse") {
    return (
      <>
        {textField("Statement, e.g. Water boils at 100 °C at sea level.")}
        <div className="mt-2 flex gap-2">
          {[true, false].map((value) => (
            <button
              key={String(value)}
              type="button"
              onClick={() => onChange({ answer: value })}
              aria-pressed={question.answer === value}
              className={`rounded-lg border px-4 py-1.5 text-sm font-semibold ${question.answer === value ? "border-emerald-600 bg-emerald-600 text-white" : "border-stone-300 bg-white text-stone-700"}`}
            >
              {value ? "True" : "False"}
            </button>
          ))}
          <span className="self-center text-xs text-stone-500">is the correct answer</span>
        </div>
      </>
    );
  }

  if (question.type === "blank") {
    return (
      <>
        {textField("Sentence with ___ where the answer goes, e.g. The powerhouse of the cell is the ___.")}
        <label className="mt-2 block text-xs font-semibold text-stone-600">
          Correct answer
          <input
            value={question.answers.join(", ")}
            onChange={(event) => onChange({ answers: event.target.value.split(",").map((answer) => answer.trimStart()).slice(0, 5) })}
            placeholder="e.g. mitochondria, mitochondrion"
            aria-label={`${name} correct answer`}
            className={`${smallField} mt-1`}
          />
          <span className="mt-0.5 block font-normal text-stone-500">Separate other accepted spellings with commas. Capital letters and extra spaces do not matter.</span>
        </label>
      </>
    );
  }

  return (
    <>
      {textField("Instructions, e.g. Drag each term to its meaning.")}
      <div className="mt-2 space-y-1.5">
        <div className="grid grid-cols-[1fr_1fr_2rem] gap-2 text-xs font-semibold text-stone-500">
          <span>Item (stays in place)</span>
          <span>Its answer (students drag this)</span>
          <span />
        </div>
        {question.pairs.map((pair, pairIndex) => (
          <div key={pairIndex} className="grid grid-cols-[1fr_1fr_2rem] items-center gap-2">
            <input
              value={pair.item}
              maxLength={200}
              onChange={(event) => onChange({ pairs: question.pairs.map((item, position) => (position === pairIndex ? { ...item, item: event.target.value } : item)) })}
              placeholder="e.g. Photosynthesis"
              aria-label={`${name} item ${pairIndex + 1}`}
              className={smallField}
            />
            <input
              value={pair.answer}
              maxLength={200}
              onChange={(event) => onChange({ pairs: question.pairs.map((item, position) => (position === pairIndex ? { ...item, answer: event.target.value } : item)) })}
              placeholder="e.g. Plants make food from light"
              aria-label={`${name} answer ${pairIndex + 1}`}
              className={smallField}
            />
            <button
              type="button"
              disabled={question.pairs.length <= 2}
              onClick={() => onChange({ pairs: question.pairs.filter((_, position) => position !== pairIndex) })}
              aria-label={`Remove pair ${pairIndex + 1}`}
              className={iconButton}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="text-xs text-stone-500">Students see the answers mixed up and drag each into its box. Each correct box earns its share of the points.</span>
        {question.pairs.length < 8 && (
          <button type="button" onClick={() => onChange({ pairs: [...question.pairs, { item: "", answer: "" }] })} className="shrink-0 text-xs font-semibold text-school-red hover:underline">+ Add pair</button>
        )}
      </div>
    </>
  );
}

// The module's knowledge-check questions: tick the ones to add.
function QuestionBank({ module, onClose, onAdd }) {
  const [state, setState] = useState({ loading: true, questions: [], error: "" });
  const [picked, setPicked] = useState(new Set());
  useEffect(() => {
    let current = true;
    teacherRequests.quizBank(module.id).then(
      (questions) => {
        if (!current) return;
        setState({ loading: false, questions, error: "" });
        setPicked(new Set(questions.map((_, index) => index)));
      },
      (error) => current && setState({ loading: false, questions: [], error: apiErrorMessage(error, "Failed to load the questions.") }),
    );
    return () => {
      current = false;
    };
  }, [module.id]);
  const { loading, questions, error } = state;
  const allPicked = questions.length > 0 && picked.size === questions.length;

  return (
    <div className="rounded-lg border border-school-red/30 bg-white p-3">
      <p className="text-sm font-semibold text-stone-800">Ready-made questions from Module {module.number}: {module.title}</p>
      {loading && <p className="mt-2 text-sm text-stone-500">Loading...</p>}
      {error && <p className="mt-2 text-sm font-semibold text-school-red">{error}</p>}
      {!loading && !error && !questions.length && <p className="mt-2 text-sm text-stone-500">This module has no knowledge-check questions yet.</p>}
      {questions.length > 0 && (
        <>
          <label className="mt-2 flex items-center gap-2 text-sm font-semibold text-stone-700">
            <input type="checkbox" checked={allPicked} onChange={() => setPicked(allPicked ? new Set() : new Set(questions.map((_, index) => index)))} className="h-4 w-4 accent-school-red" />
            All {questions.length} questions
          </label>
          <ul className="mt-1 max-h-60 divide-y divide-stone-100 overflow-y-auto">
            {questions.map((question, index) => (
              <li key={index}>
                <label className="flex cursor-pointer items-start gap-2 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={picked.has(index)}
                    onChange={() => setPicked((current) => {
                      const next = new Set(current);
                      if (next.has(index)) next.delete(index);
                      else next.add(index);
                      return next;
                    })}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-school-red"
                  />
                  <span className="min-w-0">
                    <span className="block text-stone-800">{question.text}</span>
                    <span className="block text-xs text-stone-500">{question.from} · answer: {question.choices[question.answer]}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-2 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-100">Cancel</button>
        <button
          type="button"
          disabled={!picked.size}
          onClick={() => onAdd(questions.filter((_, index) => picked.has(index)).map(({ type, text, choices, answer, points }) => ({ type, text, choices, answer, points })))}
          className="rounded-lg bg-school-red px-3 py-2 text-sm font-semibold text-white hover:bg-school-red-dark disabled:opacity-50"
        >
          Add {picked.size} {picked.size === 1 ? "question" : "questions"}
        </button>
      </div>
    </div>
  );
}
