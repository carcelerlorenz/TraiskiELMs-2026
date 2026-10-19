import { CalendarClock, CheckCircle2, ChevronRight, Target } from "lucide-react";
import { formatRelativeTime } from "../../utils/dateTime";
import { passingPercent } from "../../utils/studentApi";

const standingStyles = {
  Passing: "bg-emerald-50 text-emerald-700",
  "At risk": "bg-red-50 text-school-red",
  "No grades yet": "bg-stone-100 text-stone-500",
};

// A small ring showing a part of a whole (modules finished).
function Ring({ value, total }) {
  const share = total ? value / total : 0;
  const length = 2 * Math.PI * 14;
  return (
    <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="18" cy="18" r="14" fill="none" strokeWidth="5" className="stroke-stone-200" />
      {share > 0 && <circle
        cx="18"
        cy="18"
        r="14"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${share * length} ${length}`}
        className={share === 1 ? "stroke-emerald-600" : "stroke-school-gold"}
      />}
    </svg>
  );
}

function Cell({ label, children }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 xl:hidden">{label}</p>
      {children}
    </div>
  );
}

// "My subjects progress" on the student's profile: one row per subject so
// the student can track where they stand and what to do next. Built from
// TraiSki's own data: modules finished, work submitted, the average of graded
// work against the DepEd passing grade, the next deadline, the competency to
// review and the last activity.
export default function SubjectProgress({ subjects, onOpenSubject }) {
  const count = (standing) => subjects.filter((subject) => subject.report.standing === standing).length;
  const summary = [
    `${subjects.length} ${subjects.length === 1 ? "subject" : "subjects"}`,
    `${count("Passing")} passing`,
    count("At risk") && `${count("At risk")} at risk`,
    count("No grades yet") && `${count("No grades yet")} with no grades yet`,
  ].filter(Boolean).join(" · ");

  return (
    <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <div className="border-b border-stone-100 px-5 py-4 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-school-red">My progress</p>
        <h2 className="mt-1 text-xl font-semibold text-stone-900">Subjects</h2>
        <p className="mt-1 text-sm text-stone-500">{summary}. Passing grade is {passingPercent}%.</p>
      </div>

      {!subjects.length ? (
        <p className="px-5 py-8 text-center text-sm text-stone-500 sm:px-6">You are not enrolled in any subject yet.</p>
      ) : (
        <div>
          <div className="hidden grid-cols-[minmax(0,1.6fr)_0.8fr_0.7fr_0.9fr_1.2fr_1.1fr_0.9fr_20px] gap-3 bg-stone-50 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-stone-400 xl:grid">
            <span>Subject</span>
            <span>Modules</span>
            <span>Submitted</span>
            <span>Average</span>
            <span>Next deadline</span>
            <span>Topic to review</span>
            <span>Last activity</span>
            <span />
          </div>
          <ul className="divide-y divide-stone-100">
            {subjects.map((subject) => {
              const report = subject.report;
              return (
                <li key={subject.code}>
                  <button
                    type="button"
                    onClick={() => onOpenSubject(subject)}
                    className="grid w-full grid-cols-2 gap-3 px-5 py-4 text-left transition hover:bg-amber-50 sm:grid-cols-3 xl:grid-cols-[minmax(0,1.6fr)_0.8fr_0.7fr_0.9fr_1.2fr_1.1fr_0.9fr_20px] xl:items-center"
                  >
                    <span className="col-span-2 flex min-w-0 items-center gap-3 sm:col-span-3 xl:col-span-1">
                      <img src={subject.image} alt="" className="h-11 w-12 shrink-0 rounded-lg object-cover" />
                      <span className="min-w-0">
                        <b className="block truncate text-sm text-stone-900">{subject.name}</b>
                        <span className="block truncate text-xs text-stone-500">{subject.code} · {subject.teacher}</span>
                      </span>
                    </span>

                    <Cell label="Modules">
                      <span className="flex items-center gap-2">
                        <Ring value={report.modulesFinished} total={report.modulesTotal} />
                        <span className="text-sm font-semibold tabular-nums text-stone-800">
                          {report.modulesFinished}/{report.modulesTotal}
                          <span className="block text-[11px] font-normal text-stone-500">finished</span>
                        </span>
                      </span>
                    </Cell>

                    <Cell label="Submitted">
                      <span className="text-sm font-semibold tabular-nums text-stone-800">
                        {report.submitted}/{report.assignmentsTotal}
                      </span>
                      {report.notSubmitted > 0 && (
                        <span className="block text-[11px] font-semibold text-school-red">{report.notSubmitted} not submitted</span>
                      )}
                    </Cell>

                    <Cell label="Average">
                      <span className="block text-sm font-bold tabular-nums text-stone-900">
                        {report.average === null ? "–" : `${report.average}%`}
                      </span>
                      <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${standingStyles[report.standing]}`}>
                        {report.standing}
                      </span>
                    </Cell>

                    <Cell label="Next deadline">
                      {report.nextDeadline ? (
                        <span className="flex items-start gap-1.5 text-sm">
                          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-school-red" />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold text-stone-800">{report.nextDeadline.title}</span>
                            <span className="block text-[11px] text-stone-500">{report.nextDeadline.due}</span>
                          </span>
                        </span>
                      ) : report.notSubmitted === 0 && report.assignmentsTotal > 0 ? (
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" /> All caught up
                        </span>
                      ) : (
                        <span className="text-sm text-stone-400">None coming up</span>
                      )}
                    </Cell>

                    <Cell label="Topic to review">
                      {report.weakest ? (
                        <span className="flex items-start gap-1.5 text-sm">
                          <Target className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold text-stone-800">{report.weakest.name}</span>
                            <span className="block text-[11px] text-stone-500">{report.weakest.percent}% so far</span>
                          </span>
                        </span>
                      ) : (
                        <span className="text-sm text-stone-400">{report.average === null ? "–" : "None, keep it up"}</span>
                      )}
                    </Cell>

                    <Cell label="Last activity">
                      <span className="text-sm text-stone-600">
                        {report.lastActivity ? formatRelativeTime(report.lastActivity) : "No activity yet"}
                      </span>
                    </Cell>

                    <ChevronRight className="hidden h-4 w-4 text-stone-300 xl:block" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </article>
  );
}
