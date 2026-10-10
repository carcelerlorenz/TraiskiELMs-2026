import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleX,
  ClipboardCheck,
  FileText,
  RotateCcw,
} from "lucide-react";
import { lessonIcons } from "./lessonIcons";
import { useStudentData } from "../../contexts/studentData";
import { studentRequests } from "../../utils/studentApi";
import { apiErrorMessage } from "../../utils/adminApi";
import { FeedbackBanner } from "../../components/UIFeedback";

// Lesson content blocks (the same format as the module handouts):
// ["h", text] ["p", text] ["bullet", text] ["term", label, text]
// ["note", text] ["table", { widths, labels, rows }]
function LessonBlocks({ blocks }) {
  const groups = [];
  for (const block of blocks) {
    if (block[0] === "bullet" && groups.at(-1)?.[0] === "bullets") groups.at(-1)[1].push(block[1]);
    else groups.push(block[0] === "bullet" ? ["bullets", [block[1]]] : block);
  }

  return groups.map(([type, ...args], index) => {
    const key = `${index}-${type}`;
    if (type === "h") {
      return <h4 key={key} className="border-b border-stone-200 pb-1.5 pt-3 text-base font-semibold text-school-red">{args[0]}</h4>;
    }
    if (type === "p") return <p key={key} className="text-sm leading-6 text-stone-700">{args[0]}</p>;
    if (type === "bullets") {
      return (
        <ul key={key} className="list-disc space-y-1 pl-6 text-sm leading-6 text-stone-700 marker:text-school-red">
          {args[0].map((item) => <li key={item}>{item}</li>)}
        </ul>
      );
    }
    if (type === "term") {
      return (
        <div key={key} className="text-sm leading-6">
          <p className="font-semibold text-stone-900">{args[0]}</p>
          <p className="pl-4 text-stone-700">{args[1]}</p>
        </div>
      );
    }
    if (type === "note") {
      return (
        <div key={key} className="rounded-xl border-l-4 border-school-red bg-amber-50 px-4 py-3 text-sm leading-6">
          <p className="font-semibold text-school-red">Remember</p>
          <p className="text-stone-700">{args[0]}</p>
        </div>
      );
    }
    if (type === "table") {
      const { rows, labels } = args[0];
      return (
        <div key={key} className="overflow-x-auto rounded-xl border border-stone-200">
          <table className="w-full min-w-md text-left text-sm">
            <thead className="bg-stone-100">
              <tr>
                {rows[0].map((cell, column) => <th key={`${column}-${cell}`} className="px-3 py-2 font-semibold text-stone-800">{cell}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.slice(1).map((row, rowIndex) => (
                <tr key={`${rowIndex}-${row[0]}`}>
                  {row.map((cell, column) => (
                    <td key={`${column}-${cell}`} className={`px-3 py-2 align-top ${labels && column === 0 ? "font-semibold text-stone-800" : "text-stone-700"}`}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    return null;
  });
}

// A linked assignment's status, due date and score, with a way to open it.
function AssignmentCard({ assignment, onOpenAssignment }) {
  const done = assignment.status === "Submitted" || assignment.status === "Graded";
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:flex-row sm:items-center">
      <ClipboardCheck className="h-6 w-6 shrink-0 text-school-red" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Assignment for this activity</p>
        <p className="font-semibold text-stone-900">{assignment.title}</p>
        <p className="text-sm text-stone-500">
          Due {assignment.due} • {assignment.status}
          {assignment.score !== null && ` • Score ${assignment.score}/${assignment.maxScore}`}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onOpenAssignment(assignment)}
        className="flex items-center justify-center gap-2 rounded-lg bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark"
      >
        {done ? "View submission" : "Open assignment"}
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

// Knowledge check: answer every question, submit, then see each answer
// explained. Retakes keep the best score.
function Quiz({ lessonId, questions, progress }) {
  const { actions } = useStudentData();
  const [answers, setAnswers] = useState(() => questions.map(() => null));
  const [result, setResult] = useState(null);
  const [retaking, setRetaking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const answered = answers.every((answer) => answer !== null);

  const startOver = () => {
    setAnswers(questions.map(() => null));
    setResult(null);
    setRetaking(true);
    setError("");
  };

  const submit = async () => {
    setSubmitting(true);
    setError("");
    try {
      setResult(await actions.submitQuiz(lessonId, answers));
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!questions.length) {
    return <p className="rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-500">Your teacher has not added questions to this knowledge check yet.</p>;
  }

  if (!result && progress.attempts > 0 && !retaking) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:flex-row sm:items-center">
        <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
        <div className="flex-1">
          <p className="font-semibold text-stone-900">Best score: {progress.score}/{progress.total}</p>
          <p className="text-sm text-stone-500">Taken {progress.attempts} {progress.attempts === 1 ? "time" : "times"}. Retake it to practice; your best score is kept.</p>
        </div>
        <button type="button" onClick={startOver} className="flex items-center justify-center gap-2 rounded-lg border border-stone-200 px-4 py-2.5 text-sm font-semibold text-school-red hover:bg-red-50">
          <RotateCcw className="h-4 w-4" />
          Retake
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {result && (
        <FeedbackBanner type={result.score === result.total ? "success" : "info"}>
          You scored {result.score}/{result.total}. Best score: {result.best}/{result.total}.
        </FeedbackBanner>
      )}
      {error && <FeedbackBanner type="error" onDismiss={() => setError("")}>{error}</FeedbackBanner>}
      {questions.map((item, number) => {
        const outcome = result?.results[number];
        return (
          <fieldset key={item.question} className="rounded-xl border border-stone-200 p-4">
            <legend className="px-1 text-sm font-semibold text-stone-900">
              {number + 1}. {item.question}
            </legend>
            <div className="mt-2 space-y-2">
              {item.choices.map((choice, index) => {
                const chosen = answers[number] === index;
                const marked = outcome && (index === outcome.answer || (chosen && !outcome.correct));
                const right = outcome && index === outcome.answer;
                return (
                  <label
                    key={choice}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 text-sm transition ${
                      marked
                        ? right ? "border-emerald-500 bg-emerald-50" : "border-school-red bg-red-50"
                        : chosen ? "border-school-red bg-red-50" : "border-stone-200 hover:bg-stone-50"
                    } ${outcome ? "cursor-default" : ""}`}
                  >
                    <input
                      type="radio"
                      name={`question-${number}`}
                      checked={chosen}
                      disabled={Boolean(outcome)}
                      onChange={() => setAnswers((current) => current.map((answer, at) => (at === number ? index : answer)))}
                      className="mt-1 accent-school-red"
                    />
                    <span className="flex-1 text-stone-800">{choice}</span>
                    {marked && (right ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> : <CircleX className="h-4 w-4 shrink-0 text-school-red" />)}
                  </label>
                );
              })}
            </div>
            {outcome && <p className="mt-3 text-sm leading-6 text-stone-600"><b className="text-stone-800">{outcome.correct ? "Correct." : "Not quite."}</b> {outcome.explanation}</p>}
          </fieldset>
        );
      })}
      {result ? (
        <button type="button" onClick={startOver} className="flex items-center gap-2 rounded-lg border border-stone-200 px-4 py-2.5 text-sm font-semibold text-school-red hover:bg-red-50">
          <RotateCcw className="h-4 w-4" />
          Retake
        </button>
      ) : (
        <button
          type="button"
          onClick={submit}
          disabled={!answered || submitting}
          className="rounded-lg bg-school-red px-5 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Submitting..." : answered ? "Submit answers" : `Answer all ${questions.length} questions`}
        </button>
      )}
    </div>
  );
}

// One lesson page: a reading, an activity (with its assignment) or a quiz.
// Readings, and activities and quizzes with nothing to submit, count as done
// once opened.
function LessonView({ module, lessonId, onBack, onOpenLesson, onOpenAssignment }) {
  const { actions } = useStudentData();
  const [page, setPage] = useState({ id: null, data: null, error: "" });
  const index = module.lessons.findIndex((lesson) => lesson.id === lessonId);
  const lesson = module.lessons[index];
  const next = module.lessons[index + 1];
  const previous = module.lessons[index - 1];
  const loading = page.id !== lessonId;

  useEffect(() => {
    let cancelled = false;
    studentRequests.lesson(lessonId).then(
      (data) => {
        if (cancelled) return;
        setPage({ id: lessonId, data, error: "" });
        const completesOnOpen = data.kind === "reading"
          || (data.kind === "activity" && !data.assignment_id)
          || (data.kind === "quiz" && !data.questions.length);
        if (completesOnOpen && !data.progress.completed_at) actions.completeLesson(lessonId).catch(() => {});
      },
      (error) => {
        if (!cancelled) setPage({ id: lessonId, data: null, error: apiErrorMessage(error, "This lesson could not be opened.") });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [lessonId, actions]);

  if (!lesson) return null;
  const Icon = lessonIcons[lesson.kind] ?? FileText;
  const data = loading ? null : page.data;

  return (
    <div className="p-4 sm:p-5">
      <button type="button" onClick={onBack} className="mb-4 flex items-center gap-2 text-sm font-semibold text-school-red hover:underline">
        <ArrowLeft className="h-4 w-4" />
        Back to modules
      </button>

      <div className="flex items-start gap-3 border-b border-stone-100 pb-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
            Module {module.number} • {module.term}
          </p>
          <h3 className="mt-1 text-lg font-semibold text-stone-900 sm:text-xl">{lesson.title}</h3>
          <p className="text-sm text-stone-500">{module.title}</p>
        </div>
        {lesson.done && (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            Done
          </span>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {loading && <p className="py-6 text-sm text-stone-500">Opening the lesson...</p>}
        {!loading && page.error && <FeedbackBanner type="error">{page.error}</FeedbackBanner>}
        {data && (
          <>
            {data.body.length > 0 ? (
              <LessonBlocks blocks={data.body} />
            ) : (
              data.kind !== "quiz" && <p className="rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-500">Your teacher has not added content to this lesson yet.</p>
            )}
            {lesson.assignment && <AssignmentCard assignment={lesson.assignment} onOpenAssignment={onOpenAssignment} />}
            {data.kind === "quiz" && <Quiz key={lessonId} lessonId={lessonId} questions={data.questions} progress={data.progress} />}
          </>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:justify-between">
        {previous ? (
          <button type="button" onClick={() => onOpenLesson(previous.id)} className="flex items-center gap-2 rounded-lg border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50">
            <ArrowLeft className="h-4 w-4" />
            <span className="truncate">{previous.title}</span>
          </button>
        ) : <span />}
        <button
          type="button"
          onClick={() => (next ? onOpenLesson(next.id) : onBack())}
          className="flex items-center justify-center gap-2 rounded-lg bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark"
        >
          <span className="truncate">{next ? `Next: ${next.title}` : "Finish module"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default LessonView;
