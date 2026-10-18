import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleX,
  ClipboardCheck,
  FileText,
  Lock,
  RotateCcw,
  Timer,
} from "lucide-react";
import { lessonIcons } from "./lessonIcons";
import LessonBlocks from "../../components/LessonBlocks";
import { useStudentData } from "../../contexts/studentData";
import { studentRequests, studentStatusLabel } from "../../utils/studentApi";
import { apiErrorMessage } from "../../utils/adminApi";
import { FeedbackBanner } from "../../components/UIFeedback";
import { formatSchoolDate } from "../../utils/dateTime";
import { holdAwake } from "../../hooks/useIdleSignOut";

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
          Due {assignment.due} • {studentStatusLabel(assignment.status)}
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

const formatDeadline = (value) =>
  formatSchoolDate(new Date(value), { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

// mm:ss (or h:mm:ss) left.
function formatClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

// Knowledge check: answer every question, submit, then see each answer
// explained. Retakes keep the best score. A quiz can have a deadline (it
// closes after it) and a timer: the server starts the clock when the student
// presses Start, so reloading the page does not reset it, and the answers so
// far are submitted automatically when time runs out.
function Quiz({ lessonId, questions: initialQuestions, settings, progress }) {
  const { actions } = useStudentData();
  const timed = Boolean(settings.time_limit_minutes);
  // Server time minus this device's time, so a wrong device clock does not
  // change the timer.
  const [clockOffset] = useState(() => new Date(settings.server_now).getTime() - Date.now());
  const [questions, setQuestions] = useState(initialQuestions);
  const [endsAt, setEndsAt] = useState(settings.ends_at ? new Date(settings.ends_at).getTime() : null);
  const [now, setNow] = useState(() => Date.now() + clockOffset);
  const [answers, setAnswers] = useState(() => initialQuestions.map(() => null));
  const [result, setResult] = useState(null);
  const [retaking, setRetaking] = useState(false);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const answersRef = useRef(answers);
  const submittedRef = useRef(false);
  const unanswered = answers.filter((answer) => answer === null).length;
  const maxAttempts = settings.max_attempts ?? null;
  // Attempts used, counting the one just submitted.
  const attemptsUsed = result?.attempts ?? settings.attempts ?? progress.attempts ?? 0;
  const attemptsLeft = maxAttempts ? Math.max(0, maxAttempts - attemptsUsed) : null;
  const canRetake = attemptsLeft === null || attemptsLeft > 0;
  const running = timed && endsAt !== null && !result;
  const closed = settings.closed && !running;

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // A timed quiz in progress never times out the sign-in.
  useEffect(() => (running ? holdAwake() : undefined), [running]);

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(() => setNow(Date.now() + clockOffset), 500);
    return () => window.clearInterval(timer);
  }, [running, clockOffset]);

  const submit = useCallback(async (finalAnswers) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      setResult(await actions.submitQuiz(lessonId, finalAnswers));
      setEndsAt(null);
    } catch (submitError) {
      submittedRef.current = false;
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }, [actions, lessonId]);

  // Time is up: send what has been answered.
  const timeLeft = running ? endsAt - now : null;
  useEffect(() => {
    if (running && timeLeft <= 0) submit(answersRef.current);
  }, [running, timeLeft, submit]);

  const start = async () => {
    setStarting(true);
    setError("");
    try {
      const data = await studentRequests.startQuiz(lessonId);
      submittedRef.current = false;
      setQuestions(data.questions);
      setAnswers(data.questions.map(() => null));
      setEndsAt(new Date(data.quiz.ends_at).getTime());
      setNow(Date.now() + clockOffset);
      setResult(null);
    } catch (startError) {
      setError(apiErrorMessage(startError, "The quiz could not be started."));
    } finally {
      setStarting(false);
    }
  };

  const startOver = () => {
    setResult(null);
    setError("");
    setRetaking(true);
    submittedRef.current = false;
    if (timed) {
      setQuestions([]);
      return;
    }
    setAnswers(questions.map(() => null));
  };

  const details = [
    `${settings.question_count} questions`,
    timed && `${settings.time_limit_minutes}-minute timer`,
    maxAttempts && `${attemptsLeft} of ${maxAttempts} ${maxAttempts === 1 ? "attempt" : "attempts"} left`,
    settings.due_at && `${closed ? "Closed" : "Due"} ${formatDeadline(settings.due_at)}`,
  ].filter(Boolean).join(" • ");

  if (!settings.question_count) {
    return <p className="rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-500">Your teacher has not added questions to this knowledge check yet.</p>;
  }

  const bestScore = progress.attempts > 0 && (
    <p className="font-semibold text-stone-900">Best score: {progress.score}/{progress.total}</p>
  );

  if (closed && !result) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:flex-row sm:items-center">
        <Lock className="h-6 w-6 shrink-0 text-stone-500" />
        <div className="flex-1">
          <p className="font-semibold text-stone-900">This quiz is closed</p>
          <p className="text-sm text-stone-500">The deadline was {formatDeadline(settings.due_at)}.</p>
          {bestScore}
        </div>
      </div>
    );
  }

  if (!result && progress.attempts > 0 && !retaking && !running) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:flex-row sm:items-center">
        <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
        <div className="flex-1">
          {bestScore}
          <p className="text-sm text-stone-500">
            Taken {attemptsUsed} {attemptsUsed === 1 ? "time" : "times"}.{" "}
            {canRetake ? "Retake it to practice; your best score is kept." : `You have used all ${maxAttempts} attempts.`}
          </p>
          <p className="text-xs text-stone-500">{details}</p>
        </div>
        {canRetake && (
          <button type="button" onClick={startOver} className="flex items-center justify-center gap-2 rounded-lg border border-stone-200 px-4 py-2.5 text-sm font-semibold text-school-red hover:bg-red-50">
            <RotateCcw className="h-4 w-4" />
            Retake
          </button>
        )}
      </div>
    );
  }

  // A timed quiz waits for the student to start the clock.
  if (timed && !running && !result) {
    return (
      <div className="space-y-3">
        {error && <FeedbackBanner type="error" onDismiss={() => setError("")}>{error}</FeedbackBanner>}
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <Timer className="h-6 w-6 shrink-0 text-school-red" />
          <div className="flex-1">
            <p className="font-semibold text-stone-900">Timed quiz: {settings.time_limit_minutes} minutes</p>
            <p className="text-sm text-stone-600">
              The timer starts when you press Start and keeps running even if you leave this page. When time runs out, your answers so far are submitted.
            </p>
            <p className="mt-1 text-xs text-stone-500">{details}</p>
          </div>
          <button type="button" onClick={start} disabled={starting} className="flex items-center justify-center gap-2 rounded-lg bg-school-red px-5 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark disabled:opacity-60">
            <Timer className="h-4 w-4" />
            {starting ? "Starting..." : "Start quiz"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {running && (
        <div className={`sticky top-16 z-10 flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 shadow-sm lg:top-24 ${timeLeft <= 60_000 ? "border-school-red bg-red-50" : "border-stone-200 bg-white"}`} role="timer" aria-live="off">
          <span className="flex items-center gap-2 text-sm font-semibold text-stone-700">
            <Timer className="h-4 w-4 text-school-red" />
            Time left
          </span>
          <span className={`font-mono text-lg font-semibold ${timeLeft <= 60_000 ? "text-school-red" : "text-stone-900"}`}>{formatClock(timeLeft)}</span>
        </div>
      )}
      {!running && !result && settings.due_at && <p className="text-sm text-stone-500">{details}</p>}
      {result && (
        <FeedbackBanner type={result.score === result.total ? "success" : "info"}>
          You scored {result.score}/{result.total}. Best score: {result.best}/{result.total}.
        </FeedbackBanner>
      )}
      {error && <FeedbackBanner type="error" onDismiss={() => setError("")}>{error}</FeedbackBanner>}
      {questions.map((item, number) => {
        const outcome = result?.results[number];
        return (
          <fieldset key={item.question} className="min-w-0 rounded-xl border border-stone-200 p-4">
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
                      disabled={Boolean(outcome) || submitting}
                      onChange={() => setAnswers((current) => current.map((answer, at) => (at === number ? index : answer)))}
                      className="mt-1 accent-school-red"
                    />
                    <span className="min-w-0 flex-1 text-stone-800">{choice}</span>
                    {marked && (right ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> : <CircleX className="h-4 w-4 shrink-0 text-school-red" />)}
                  </label>
                );
              })}
            </div>
            {outcome && (
              <p className="mt-3 text-sm leading-6 text-stone-600">
                <b className="text-stone-800">{outcome.chosen === null ? "Not answered." : outcome.correct ? "Correct." : "Not quite."}</b> {outcome.explanation}
              </p>
            )}
          </fieldset>
        );
      })}
      {result ? (
        !settings.closed && canRetake && (
          <button type="button" onClick={startOver} className="flex items-center gap-2 rounded-lg border border-stone-200 px-4 py-2.5 text-sm font-semibold text-school-red hover:bg-red-50">
            <RotateCcw className="h-4 w-4" />
            Retake
          </button>
        )
      ) : (
        <button
          type="button"
          onClick={() => submit(answers)}
          disabled={(!running && unanswered > 0) || submitting}
          className="rounded-lg bg-school-red px-5 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting
            ? "Submitting..."
            : unanswered === 0
              ? "Submit answers"
              : running
                ? `Submit now (${unanswered} unanswered)`
                : `Answer all ${questions.length} questions`}
        </button>
      )}
    </div>
  );
}

// One lesson page: a reading, an activity (with its assignment) or a quiz.
// Readings, and activities and quizzes with nothing to submit, count as done
// once opened.
// A reading is finished with a button that unlocks once the student has
// scrolled to the end and spent enough time on the page; the server checks
// the time too. Pages with nothing to read are done when opened.
function ReadingFinish({ lessonId, reading, done }) {
  const { actions } = useStudentData();
  const [secondsLeft, setSecondsLeft] = useState(reading.seconds_left);
  const [reachedEnd, setReachedEnd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    if (done || secondsLeft <= 0) return undefined;
    const timer = window.setTimeout(() => setSecondsLeft((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [done, secondsLeft]);

  useEffect(() => {
    const target = endRef.current;
    if (done || !target) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setReachedEnd(true);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [done]);

  const finish = async () => {
    setSaving(true);
    setError("");
    try {
      await actions.completeLesson(lessonId);
    } catch (problem) {
      setError(problem.message);
      const left = problem.cause?.response?.data?.seconds_left;
      if (left) setSecondsLeft(left);
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
        <CheckCircle2 className="h-4 w-4" /> You finished this lesson.
      </p>
    );
  }
  const ready = reachedEnd && secondsLeft <= 0;
  return (
    <div ref={endRef} className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-center gap-2 text-sm text-stone-600">
        <Timer className="h-4 w-4 shrink-0 text-school-red" />
        {ready
          ? "Done reading? Mark this lesson as finished."
          : secondsLeft > 0
            ? `Read the whole lesson. You can mark it finished in ${secondsLeft}s.`
            : "Scroll to the end of the lesson to mark it finished."}
      </p>
      <button
        type="button"
        disabled={!ready || saving}
        onClick={finish}
        className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-school-red px-4 py-2 text-sm font-semibold text-white hover:bg-school-red-dark disabled:cursor-not-allowed disabled:bg-stone-300"
      >
        <CheckCircle2 className="h-4 w-4" /> {saving ? "Saving..." : "Mark as finished"}
      </button>
      {error && <p className="text-xs font-semibold text-school-red sm:basis-full">{error}</p>}
    </div>
  );
}

function LessonView({ module, lessonId, onBack, onOpenLesson, onOpenAssignment }) {
  const { actions } = useStudentData();
  const [page, setPage] = useState({ id: null, data: null, error: "" });
  const [finishError, setFinishError] = useState("");
  const [finishing, setFinishing] = useState(false);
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
        // Only a page with nothing to read is done just by opening it.
        if (data.reading && data.reading.min_seconds === 0 && !data.progress.completed_at) {
          actions.completeLesson(lessonId).catch(() => {});
        }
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
            {data.kind === "quiz" && <Quiz key={lessonId} lessonId={lessonId} questions={data.questions} settings={data.quiz} progress={data.progress} />}
            {data.reading && data.reading.min_seconds > 0 && (
              <ReadingFinish key={lessonId} lessonId={lessonId} reading={data.reading} done={lesson.done} />
            )}
          </>
        )}
      </div>

      {finishError && <div className="mt-4"><FeedbackBanner type="error" onDismiss={() => setFinishError("")}>{finishError}</FeedbackBanner></div>}
      <div className="mt-6 flex flex-col gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:justify-between">
        {previous ? (
          <button type="button" onClick={() => onOpenLesson(previous.id)} className="flex items-center gap-2 rounded-lg border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50">
            <ArrowLeft className="h-4 w-4" />
            <span className="truncate">{previous.title}</span>
          </button>
        ) : <span />}
        <button
          type="button"
          disabled={finishing}
          onClick={async () => {
            if (next) {
              onOpenLesson(next.id);
              return;
            }
            // Recorded for the teacher only when every lesson is done.
            if (module.finishedAt) {
              onBack();
              return;
            }
            setFinishing(true);
            try {
              await actions.finishModule(module.id);
              setFinishError("");
              onBack();
            } catch (error) {
              setFinishError(error.message);
            } finally {
              setFinishing(false);
            }
          }}
          className="flex items-center justify-center gap-2 rounded-lg bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark disabled:bg-stone-300"
        >
          <span className="truncate">{next ? `Next: ${next.title}` : module.finishedAt ? "Back to modules" : finishing ? "Saving..." : "Finish module"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default LessonView;
