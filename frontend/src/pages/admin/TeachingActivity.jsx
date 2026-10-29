import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Presentation } from "lucide-react";
import { AdminEmptyState } from "../../components/admin/AdminUI";
import { FeedbackBanner } from "../../components/UIFeedback";
import { teachingActivityRequest } from "../../utils/adminApi";
import { gradingPeriods, loadGradingPeriods } from "../../utils/gradingPeriods";
import { plural } from "../../utils/plural";

// Clear problems only; everything else is shown as plain numbers.
function attentionReasons(row) {
  const reasons = [];
  if (!row.teacherName) reasons.push("No teacher assigned");
  if (row.waitingOverWeek > 0) reasons.push(`${plural(row.waitingOverWeek, "submission")} waiting over 7 days`);
  if (row.modulesTotal > 0 && row.modulesPublished < row.modulesTotal / 2) reasons.push("Less than half of the modules published");
  return reasons;
}

const label = "text-xs font-semibold uppercase tracking-wider text-stone-400 lg:hidden";

export default function TeachingActivity() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [attentionOnly, setAttentionOnly] = useState(false);

  useEffect(() => {
    // The admin's grading periods first, so the module counts follow their order.
    Promise.all([teachingActivityRequest(), loadGradingPeriods()]).then(([data]) => setRows(data), (loadError) => setError(loadError.message));
  }, []);

  const withReasons = useMemo(() => (rows ?? []).map((row) => ({ ...row, reasons: attentionReasons(row) })), [rows]);
  const needingAttention = withReasons.filter((row) => row.reasons.length).length;
  const term = query.trim().toLowerCase();
  const visible = withReasons.filter(
    (row) =>
      (!attentionOnly || row.reasons.length) &&
      (!term || `${row.teacherName} ${row.subject} ${row.section}`.toLowerCase().includes(term)),
  );

  return (
    <section className="rounded-2xl border border-stone-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-100 px-5 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Teachers</p>
          <h2 className="mt-1 text-xl font-semibold text-stone-900">Teaching activity</h2>
          <p className="mt-1 max-w-2xl text-sm text-stone-500">
            What each class&apos;s teacher has done in TraiSki, and how far the students are. These are signs of activity, not a grade for the teacher.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            maxLength={100}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search teacher, subject or section"
            aria-label="Search teaching activity"
            className="w-64 max-w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-school-red"
          />
          <button
            type="button"
            aria-pressed={attentionOnly}
            onClick={() => setAttentionOnly((current) => !current)}
            className={`rounded-xl px-3 py-2 text-sm font-semibold ${attentionOnly ? "bg-school-red text-white" : "bg-amber-50 text-amber-800 hover:bg-amber-100"}`}
          >
            {attentionOnly ? "Show all classes" : `Needs attention (${needingAttention})`}
          </button>
        </div>
      </header>

      {error && <div className="p-4"><FeedbackBanner type="error">{error}</FeedbackBanner></div>}
      {!rows && !error && <p className="px-5 py-6 text-sm text-stone-500">Loading the teaching activity...</p>}
      {rows && !visible.length && (
        <AdminEmptyState icon={Presentation} title="No classes to show" text={attentionOnly ? "No classes need attention." : "No results."} />
      )}

      {attentionOnly && rows && (
        <p className="border-b border-amber-100 bg-amber-50 px-5 py-2.5 text-sm font-semibold text-amber-800">
          Showing only the {needingAttention} {needingAttention === 1 ? "class" : "classes"} that need attention.
        </p>
      )}
      {visible.length > 0 && (
        <div className="divide-y divide-stone-100">
          <div className="hidden grid-cols-[1.5fr_1fr_1fr_1.2fr_1fr] gap-4 bg-stone-50 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-stone-500 lg:grid">
            <span>Class</span><span>Modules</span><span>Assignments</span><span>Grading</span><span>Students</span>
          </div>
          {visible.map((row) => (
            <div key={row.classId} className="grid grid-cols-1 gap-3 px-5 py-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr_1fr] lg:gap-4">
              <div className="sm:col-span-2 lg:col-span-1">
                <b className="block text-sm text-stone-900">{row.teacherName || "No teacher assigned"}</b>
                <span className="text-sm text-stone-500">{row.subject} · {row.section}</span>
                {row.reasons.length > 0 && (
                  <span className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {row.reasons.join(" · ")}
                  </span>
                )}
              </div>
              <div>
                <p className={label}>Modules</p>
                <b className="text-sm text-stone-800">{row.modulesPublished} of {row.modulesTotal} published</b>
                <span className="block text-xs text-stone-500">
                  {gradingPeriods
                    .map((period) => row.modulePeriods.find((item) => item.period === period))
                    .filter(Boolean)
                    .map((item) => `${item.period} ${item.published}/${item.total}`)
                    .join(" · ") || "No modules yet"}
                </span>
              </div>
              <div>
                <p className={label}>Assignments</p>
                <b className="text-sm text-stone-800">{row.assignmentsGiven} given</b>
                <span className="block text-xs text-stone-500">{row.assignmentsNotGiven} ready, not given yet</span>
              </div>
              <div>
                <p className={label}>Grading</p>
                <b className={`text-sm ${row.waitingOverWeek ? "text-amber-800" : "text-stone-800"}`}>
                  {row.waiting ? `${row.waiting} waiting for a grade` : "Nothing waiting"}
                </b>
                <span className="block text-xs text-stone-500">
                  {row.gradingDays === null ? "Nothing graded yet" : `Graded in ${row.gradingDays} ${row.gradingDays === 1 ? "day" : "days"} on average`}
                </span>
              </div>
              <div>
                <p className={label}>Students</p>
                {row.progress === null ? (
                  <span className="text-sm text-stone-500">{row.students ? "No published lessons yet" : "No students yet"}</span>
                ) : (
                  <>
                    <b className="text-sm text-stone-800">{row.progress}% of lessons done</b>
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-stone-200">
                      <span className="block h-full rounded-full bg-school-gold" style={{ width: `${row.progress}%` }} />
                    </span>
                    <span className="mt-1 block text-xs text-stone-500">{plural(row.students, "student")}</span>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
