import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, FileText, KeyRound, Send, Timer } from "lucide-react";
import { lessonIcons } from "../student/lessonIcons";
import LessonBlocks from "../../components/LessonBlocks";
import { FeedbackBanner } from "../../components/UIFeedback";
import { teacherRequests, toDateTimeInput } from "../../utils/teacherApi";
import { apiErrorMessage } from "../../utils/adminApi";
import { plural } from "../../utils/plural";

const kindLabels = { reading: "Lesson", activity: "Activity", quiz: "Quiz" };

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white px-4 py-3">
      <p className="text-xs font-semibold text-stone-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-stone-900">{value}</p>
    </div>
  );
}

// The quiz with its answer key: the correct choice is marked and explained.
function QuizKey({ questions }) {
  if (!questions.length) {
    return <p className="rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-500">This quiz has no questions yet.</p>;
  }
  return (
    <ol className="space-y-3">
      {questions.map((item, number) => (
        <li key={`${number}-${item.question}`} className="rounded-xl border border-stone-200 bg-white p-4">
          <p className="text-sm font-semibold text-stone-900">
            {number + 1}. {item.question}
          </p>
          <ul className="mt-3 space-y-1.5">
            {item.choices.map((choice, index) => {
              const correct = index === item.answer;
              return (
                <li
                  key={`${index}-${choice}`}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${correct ? "bg-emerald-50 font-semibold text-emerald-800" : "bg-stone-50 text-stone-700"}`}
                >
                  <span className="w-5 shrink-0 font-semibold">{String.fromCharCode(65 + index)}.</span>
                  <span className="min-w-0 flex-1">{choice}</span>
                  {correct && <CheckCircle2 className="h-4 w-4 shrink-0" aria-label="Correct answer" />}
                </li>
              );
            })}
          </ul>
          {item.explanation && <p className="mt-3 text-sm leading-6 text-stone-600"><b className="text-stone-800">Why:</b> {item.explanation}</p>}
        </li>
      ))}
    </ol>
  );
}

// The activity's assignment: given (deadline and submissions) or pre-made
// (not given yet, hidden from students, with a way to give it).
function AssignmentPanel({ assignment, students, onGive, onOpenAssignment }) {
  if (!assignment) {
    return <p className="rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-500">No assignment is linked to this activity, so students finish it by opening it.</p>;
  }
  if (!assignment.given) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
        <ClipboardCheck className="h-5 w-5 shrink-0 text-school-red" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Pre-made assignment • not given yet</p>
          <p className="font-semibold text-stone-900">{assignment.title}</p>
          <p className="text-sm text-stone-600">{plural(assignment.maxPoints, "point")}. Students cannot see this activity until you give it and set the deadline.</p>
        </div>
        <button type="button" onClick={() => onGive(assignment)} className="flex items-center justify-center gap-2 rounded-lg bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark">
          <Send className="h-4 w-4" />
          Give assignment
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:flex-row sm:items-center">
      <ClipboardCheck className="h-5 w-5 shrink-0 text-school-red" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Assignment • given</p>
        <p className="font-semibold text-stone-900">{assignment.title}</p>
        <p className="text-sm text-stone-500">
          {[
            `Due ${assignment.due}`,
            plural(assignment.maxPoints, "point"),
            `${assignment.submitted} of ${students} submitted`,
            assignment.adminStatus && assignment.adminStatus !== "visible" && "Hidden by an administrator",
          ].filter(Boolean).join(" • ")}
        </p>
      </div>
      <button type="button" onClick={() => onOpenAssignment(assignment.id)} className="rounded-lg bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark">
        View submissions
      </button>
    </div>
  );
}

// A knowledge check's timer and deadline. The timer runs from when a student
// starts an attempt; after the deadline the quiz closes.
function QuizSettings({ lesson, onSave }) {
  const initial = {
    timed: Boolean(lesson.timeLimitMinutes),
    minutes: String(lesson.timeLimitMinutes ?? 15),
    hasDeadline: Boolean(lesson.dueAt),
    dueDate: lesson.dueAt ? toDateTimeInput(lesson.dueAt) : "",
    limited: Boolean(lesson.maxAttempts),
    attempts: String(lesson.maxAttempts ?? 2),
  };
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const changed = JSON.stringify(form) !== JSON.stringify(initial);

  const save = async () => {
    const minutes = Number(form.minutes);
    if (form.timed && (!Number.isInteger(minutes) || minutes < 1 || minutes > 300)) {
      return setMessage({ type: "error", text: "The timer must be a whole number of minutes from 1 to 300." });
    }
    if (form.hasDeadline && !form.dueDate) return setMessage({ type: "error", text: "Choose the deadline date and time." });
    const attempts = Number(form.attempts);
    if (form.limited && (!Number.isInteger(attempts) || attempts < 1 || attempts > 20)) {
      return setMessage({ type: "error", text: "Attempts must be a whole number from 1 to 20." });
    }
    setSaving(true);
    setMessage(null);
    try {
      await onSave(lesson.id, {
        minutes: form.timed ? minutes : null,
        dueDate: form.hasDeadline ? form.dueDate : "",
        attempts: form.limited ? attempts : null,
      });
      setMessage({ type: "success", text: "Quiz settings saved. Students see them right away." });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  };

  const field = "mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-school-red disabled:opacity-50";
  return (
    <section className="rounded-xl border border-stone-200 bg-white p-4">
      <h4 className="flex items-center gap-2 font-semibold text-stone-900">
        <Timer className="h-4 w-4 text-school-red" />
        Quiz settings
      </h4>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">
            <input type="checkbox" checked={form.timed} onChange={(event) => setForm((current) => ({ ...current, timed: event.target.checked }))} className="h-4 w-4 accent-school-red" />
            Timer
          </label>
          <label className="mt-2 block text-xs text-stone-500">
            Minutes per attempt
            <input type="number" min="1" max="300" value={form.minutes} disabled={!form.timed} onChange={(event) => setForm((current) => ({ ...current, minutes: event.target.value }))} className={field} />
          </label>
        </div>
        <div>
          <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">
            <input type="checkbox" checked={form.hasDeadline} onChange={(event) => setForm((current) => ({ ...current, hasDeadline: event.target.checked }))} className="h-4 w-4 accent-school-red" />
            Deadline
          </label>
          <label className="mt-2 block text-xs text-stone-500">
            Closes on
            <input type="datetime-local" value={form.dueDate} disabled={!form.hasDeadline} onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))} className={field} />
          </label>
        </div>
        <div>
          <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">
            <input type="checkbox" checked={form.limited} onChange={(event) => setForm((current) => ({ ...current, limited: event.target.checked }))} className="h-4 w-4 accent-school-red" />
            Limit attempts
          </label>
          <label className="mt-2 block text-xs text-stone-500">
            Times a student may take it
            <input type="number" min="1" max="20" value={form.attempts} disabled={!form.limited} onChange={(event) => setForm((current) => ({ ...current, attempts: event.target.value }))} className={field} />
          </label>
        </div>
      </div>
      <p className="mt-3 text-xs text-stone-500">
        {form.timed
          ? "The timer starts when a student presses Start and keeps running if they leave the page. Their answers are submitted when time runs out."
          : "No timer: students take as long as they need."}{" "}
        {form.hasDeadline ? "After the deadline the quiz closes." : "No deadline: students can take it any time."}{" "}
        {form.limited ? `Each student may take it ${form.attempts || "?"} ${form.attempts === "1" ? "time" : "times"}; their best score counts.` : "Unlimited retakes: their best score counts."}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={saving || !changed} className="rounded-lg bg-school-red px-4 py-2 text-sm font-semibold text-white hover:bg-school-red-dark disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? "Saving..." : "Save settings"}
        </button>
        {message && <span className={`text-sm font-semibold ${message.type === "error" ? "text-school-red" : "text-emerald-700"}`}>{message.text}</span>}
      </div>
    </section>
  );
}

// A lesson page as the teacher sees it: the student content, the answer key,
// the module's assignment, and how many students have finished it.
function TeacherLessonView({ module, lessonId, students, onBack, onOpenLesson, onOpenAssignment, onGiveAssignment, onSaveQuizSettings }) {
  const [page, setPage] = useState({ key: null, data: null, error: "" });
  const index = module.sections.findIndex((section) => section.id === lessonId);
  const lesson = module.sections[index];
  const next = module.sections[index + 1];
  const previous = module.sections[index - 1];
  const assignment = lesson?.assignment ?? null;
  // Giving the assignment or changing its points rewrites the page's rubric,
  // so the page reloads when they change.
  const pageKey = `${lessonId}:${assignment?.given ?? ""}:${assignment?.maxPoints ?? ""}`;
  const loading = page.key !== pageKey;

  useEffect(() => {
    let cancelled = false;
    teacherRequests.lesson(lessonId).then(
      (data) => {
        if (!cancelled) setPage({ key: pageKey, data, error: "" });
      },
      (error) => {
        if (!cancelled) setPage({ key: pageKey, data: null, error: apiErrorMessage(error, "This lesson could not be opened.") });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [lessonId, pageKey]);

  if (!lesson) return null;
  const Icon = lessonIcons[lesson.kind] ?? FileText;
  // While a reload runs, keep showing the page that was already open.
  const data = page.data && page.key?.startsWith(`${lessonId}:`) ? page.data : null;
  const stats = data?.stats;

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
            Module {module.number} • {module.gradingPeriod} • {kindLabels[lesson.kind] ?? "Lesson"}
          </p>
          <h3 className="mt-1 text-lg font-semibold text-stone-900 sm:text-xl">{lesson.title}</h3>
          <p className="text-sm text-stone-500">{module.title}</p>
        </div>
        {!module.published && (
          <span className="shrink-0 rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-600">Draft • hidden from students</span>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {!data && loading && <p className="py-6 text-sm text-stone-500">Opening the lesson...</p>}
        {!loading && page.error && <FeedbackBanner type="error">{page.error}</FeedbackBanner>}
        {data && (
          <>
            {lesson.kind === "activity" && (
              <AssignmentPanel assignment={assignment} students={students} onGive={onGiveAssignment} onOpenAssignment={onOpenAssignment} />
            )}
            {!(lesson.kind === "activity" && assignment) && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Stat label="Students finished" value={`${stats.completed} of ${stats.students}`} />
                {data.kind === "quiz" && <Stat label="Average best score" value={stats.average_score === null ? "No attempts yet" : `${stats.average_score}%`} />}
                {data.kind === "quiz" && <Stat label="Quiz attempts" value={stats.attempts} />}
              </div>
            )}

            {data.body.length > 0 ? (
              <LessonBlocks blocks={data.body} />
            ) : (
              data.kind !== "quiz" && <p className="rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-500">No content has been added to this lesson yet.</p>
            )}

            {data.answer_key.length > 0 && (
              <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <h4 className="flex items-center gap-2 text-base font-semibold text-stone-900">
                  <KeyRound className="h-4 w-4 text-school-red" />
                  Answer key <span className="text-sm font-normal text-stone-500">• only teachers see this</span>
                </h4>
                <LessonBlocks blocks={data.answer_key.filter((block, position) => !(position === 0 && block[0] === "h"))} />
              </section>
            )}

            {data.kind === "quiz" && data.questions.length > 0 && (
              <QuizSettings key={lesson.id} lesson={lesson} onSave={onSaveQuizSettings} />
            )}
            {data.kind === "quiz" && (
              <>
                <h4 className="pt-2 text-base font-semibold text-stone-900">Answer key <span className="text-sm font-normal text-stone-500">• students do not see the answers until they submit</span></h4>
                <QuizKey questions={data.questions} />
              </>
            )}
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
          <span className="truncate">{next ? `Next: ${next.title}` : "Back to modules"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default TeacherLessonView;
