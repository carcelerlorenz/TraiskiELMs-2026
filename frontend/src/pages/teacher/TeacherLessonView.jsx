import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, FileText } from "lucide-react";
import { lessonIcons } from "../student/lessonIcons";
import LessonBlocks from "../../components/LessonBlocks";
import { FeedbackBanner } from "../../components/UIFeedback";
import { teacherRequests } from "../../utils/teacherApi";
import { apiErrorMessage } from "../../utils/adminApi";
import { formatSchoolDate } from "../../utils/dateTime";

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
function AnswerKey({ questions }) {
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

// A lesson page as the teacher sees it: the student content, the quiz answer
// key, the linked assignment, and how many students have finished it.
function TeacherLessonView({ module, lessonId, onBack, onOpenLesson, onOpenAssignment }) {
  const [page, setPage] = useState({ id: null, data: null, error: "" });
  const index = module.sections.findIndex((section) => section.id === lessonId);
  const lesson = module.sections[index];
  const next = module.sections[index + 1];
  const previous = module.sections[index - 1];
  const loading = page.id !== lessonId;

  useEffect(() => {
    let cancelled = false;
    teacherRequests.lesson(lessonId).then(
      (data) => {
        if (!cancelled) setPage({ id: lessonId, data, error: "" });
      },
      (error) => {
        if (!cancelled) setPage({ id: lessonId, data: null, error: apiErrorMessage(error, "This lesson could not be opened.") });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [lessonId]);

  if (!lesson) return null;
  const Icon = lessonIcons[lesson.kind] ?? FileText;
  const data = loading ? null : page.data;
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
        {loading && <p className="py-6 text-sm text-stone-500">Opening the lesson...</p>}
        {!loading && page.error && <FeedbackBanner type="error">{page.error}</FeedbackBanner>}
        {data && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Students finished" value={`${stats.completed} of ${stats.students}`} />
              {data.kind === "quiz" && <Stat label="Average best score" value={stats.average_score === null ? "No attempts yet" : `${stats.average_score}%`} />}
              {data.kind === "quiz" && <Stat label="Quiz attempts" value={stats.attempts} />}
            </div>

            {data.body.length > 0 ? (
              <LessonBlocks blocks={data.body} />
            ) : (
              data.kind !== "quiz" && <p className="rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-500">No content has been added to this lesson yet.</p>
            )}

            {data.kind === "activity" && (data.assignment ? (
              <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-4 sm:flex-row sm:items-center">
                <ClipboardCheck className="h-5 w-5 shrink-0 text-school-red" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Linked assignment</p>
                  <p className="font-semibold text-stone-900">{data.assignment.title}</p>
                  <p className="text-sm text-stone-500">
                    {[
                      data.assignment.due_date && `Due ${formatSchoolDate(new Date(data.assignment.due_date), { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`,
                      `${data.assignment.max_points} points`,
                      data.assignment.status !== "visible" && "Hidden from students",
                    ].filter(Boolean).join(" • ")}
                  </p>
                </div>
                <button type="button" onClick={() => onOpenAssignment(data.assignment.assignment_id)} className="rounded-lg bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark">
                  View submissions
                </button>
              </div>
            ) : (
              <p className="rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-500">No assignment is linked to this activity, so students finish it by opening it.</p>
            ))}

            {data.kind === "quiz" && (
              <>
                <h4 className="pt-2 text-base font-semibold text-stone-900">Answer key <span className="text-sm font-normal text-stone-500">• students do not see the answers until they submit</span></h4>
                <AnswerKey questions={data.questions} />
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
