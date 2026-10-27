import { useMemo, useState } from "react";
import useRememberedState from "../../hooks/useRememberedState";
import { AlertTriangle, ChevronDown, ClipboardList, Info, Target } from "lucide-react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import { EmptyState } from "../../components/UIFeedback";
import { AdminModal } from "../../components/admin/AdminUI";
import { currentGradingPeriod, gradingPeriods, knownGradingPeriod } from "../../utils/teacherApi";
import { byWeakest, levelRanges, masteryLevels, masteryRuleText, masteryThresholds } from "../../utils/mastery";
import { plural } from "../../utils/plural";
import { useTeacherData } from "../../contexts/teacherData";
import { LevelBadge, MasteryBar } from "../../components/MasteryUI";
import InfoTip from "../../components/InfoTip";

function TeacherMastery({ onOpenClass }) {
  const { teacherSubjects } = useTeacherData();
  if (!teacherSubjects.length) {
    return (
      <div className="space-y-5">
        <TeacherPageHeader
          eyebrow="Learning analytics"
          title="Mastery"
          description="Which competencies your class is weak in, and which students need help."
        />
        <section className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <EmptyState
            icon={Target}
            title="No classes assigned yet"
            description="Mastery appears here once an administrator assigns you a class and its students have graded work."
          />
        </section>
      </div>
    );
  }
  return <MasteryReport onOpenClass={onOpenClass} />;
}

function MasteryReport({ onOpenClass }) {
  const { teacherSubjects, getMasteryData } = useTeacherData();
  const [subjectId, setSubjectId] = useRememberedState("mastery.subject", teacherSubjects[0].id);
  const subject =
    teacherSubjects.find((item) => item.id === subjectId) ?? teacherSubjects[0];
  const [sectionId, setSectionId] = useRememberedState("mastery.section", subject.sections[0].id);
  const [savedPeriod, setPeriod] = useRememberedState("mastery.period", currentGradingPeriod());
  const period = knownGradingPeriod(savedPeriod);
  const [view, setView] = useRememberedState("mastery.view", "competency");
  const [sortBy, setSortBy] = useRememberedState("mastery.sort", "weakest");
  const [expandedId, setExpandedId] = useState(null);
  const [showRule, setShowRule] = useState(false);
  const section =
    subject.sections.find((item) => item.id === sectionId) ?? subject.sections[0];
  const { competencies, untagged, overall, studentsWithGrades, students } = useMemo(
    () => getMasteryData(subject, section, period),
    [getMasteryData, period, section, subject],
  );
  const sorted = [...competencies].sort(
    sortBy === "weakest" ? byWeakest : (a, b) => a.name.localeCompare(b.name),
  );
  const needsReview = competencies.filter(
    (item) => item.percentage !== null && item.percentage < masteryThresholds.proficient,
  ).length;
  const openAssignments = (assignmentId = null) => onOpenClass?.(subject, section, "Assignments", assignmentId);

  const resetExpanded = () => setExpandedId(null);
  const changeSubject = (nextSubjectId) => {
    const nextSubject =
      teacherSubjects.find((item) => item.id === Number(nextSubjectId)) ??
      teacherSubjects[0];
    setSubjectId(nextSubject.id);
    setSectionId(nextSubject.sections[0].id);
    resetExpanded();
  };

  return (
    <div className="space-y-5">
      <TeacherPageHeader
        eyebrow="Learning analytics"
        title="Mastery"
        description="Which competencies your class is weak in, and which students need help."
      />

      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <ContextSelect id="mastery-subject" label="Subject" value={subject.id} onChange={changeSubject}>
            {teacherSubjects.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </ContextSelect>
          <ContextSelect
            id="mastery-section"
            label="Class / Section"
            value={section.id}
            onChange={(nextSectionId) => {
              setSectionId(Number(nextSectionId));
              resetExpanded();
            }}
          >
            {subject.sections.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </ContextSelect>
          <ContextSelect
            id="mastery-period"
            label="Grading period"
            value={period}
            onChange={(nextPeriod) => {
              setPeriod(nextPeriod);
              resetExpanded();
            }}
          >
            {gradingPeriods.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </ContextSelect>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-stone-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-stone-900">
              {subject.name} · {section.name} · {period}
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              <b className="text-stone-800">Class mastery (competency-tagged activities only): {overall === null ? "no grades yet" : `${overall}%`}</b>{" "}
              <InfoTip label="What class mastery includes">
                Only activities tagged with a competency count. Each competency is a student's points earned ÷ possible on its activities (missing work counts as 0; ungraded and not-yet-due work is left out), and class mastery averages the competencies, each counting once. That is why it can differ from the Gradebook's class average, which uses every graded activity.
              </InfoTip>
              {overall !== null && studentsWithGrades < students.length && (
                <>{" · "}Based on {studentsWithGrades} of {students.length} students with graded work</>
              )}
              {competencies.length > 0 && (
                <>
                  {" · "}
                  {needsReview
                    ? `${plural(needsReview, "competency", "competencies")} ${needsReview === 1 ? "needs" : "need"} review`
                    : "no competency below 75%"}
                </>
              )}
              {" · "}
              <button type="button" onClick={() => setShowRule(true)} className="inline-flex items-center gap-1 font-semibold text-school-red hover:underline">
                <Info className="h-3.5 w-3.5" /> How is mastery calculated?
              </button>
            </p>
          </div>
          {competencies.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Toggle
                label="View"
                value={view}
                onChange={(next) => { setView(next); resetExpanded(); }}
                options={[["competency", "By competency"], ["student", "Per student"]]}
              />
              {view === "competency" && (
                <Toggle
                  label="Sort"
                  value={sortBy}
                  onChange={setSortBy}
                  options={[["weakest", "Weakest first"], ["name", "A–Z"]]}
                />
              )}
            </div>
          )}
        </div>

        {competencies.length === 0 ? (
          untagged.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={`No ${period} activities given yet`}
              description="Mastery is measured from activities given to students. Give an assignment for this grading period to start tracking it."
              compact
            />
          ) : (
            <div className="px-5 py-10 text-center">
              <ClipboardList className="mx-auto h-8 w-8 text-stone-400" />
              <p className="mt-3 font-semibold text-stone-800">No competencies yet.</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-stone-500">
                Add a learning competency when you create or edit an assignment.
              </p>
              <button type="button" onClick={() => openAssignments()} className="mt-4 rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark">
                Go to Assignments
              </button>
            </div>
          )
        ) : view === "student" ? (
          <PerStudentTable competencies={sorted} students={students} />
        ) : (
          <div className="divide-y divide-stone-100">
            {sorted.map((competency) => (
              <CompetencyRow
                key={competency.id}
                competency={competency}
                expanded={expandedId === competency.id}
                onToggle={() => setExpandedId((current) => (current === competency.id ? null : competency.id))}
                onOpenAssignment={openAssignments}
              />
            ))}
          </div>
        )}

        {untagged.length > 0 && competencies.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-stone-100 bg-stone-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-semibold text-stone-800">Untagged activities ({untagged.length})</p>
              <p className="truncate text-sm text-stone-500">
                Not counted in mastery: {untagged.map((item) => item.name).join(", ")}
              </p>
            </div>
            <button type="button" onClick={() => openAssignments()} className="shrink-0 text-sm font-semibold text-school-red hover:underline">
              Add a competency to include them →
            </button>
          </div>
        )}
      </section>

      {showRule && (
        <AdminModal eyebrow="Mastery" title="How is mastery calculated?" onClose={() => setShowRule(false)}>
          <div className="space-y-4 text-sm leading-6 text-stone-600">
            <p>{masteryRuleText}</p>
            <p>
              A competency&apos;s class percentage is the <b className="text-stone-800">average of the students</b> who have counted work in it.
              <b className="text-stone-800"> Class mastery averages the competencies</b>: each competency counts once, however many activities it has.
            </p>
            <p>Untagged activities are not counted. When fewer than half the students have counted work, the bar is striped: the percentage may still change.</p>
            <ul className="space-y-2">
              {masteryLevels.map((level) => (
                <li key={level} className="flex items-center justify-between gap-3 rounded-xl bg-stone-50 px-3 py-2">
                  <LevelBadge level={level} />
                  <span className="font-semibold tabular-nums text-stone-700">{levelRanges[level]}</span>
                </li>
              ))}
            </ul>
          </div>
        </AdminModal>
      )}
    </div>
  );
}

function CompetencyRow({ competency, expanded, onToggle, onOpenAssignment }) {
  const students = [...competency.students].sort(
    (a, b) => (a.percentage ?? 101) - (b.percentage ?? 101) || a.name.localeCompare(b.name),
  );
  return (
    <article>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="grid w-full grid-cols-1 gap-2 px-5 py-4 text-left transition hover:bg-amber-50 md:grid-cols-[minmax(0,1fr)_minmax(180px,260px)_150px_20px] md:items-center md:gap-4"
      >
        <span className="min-w-0">
          <span className="block font-semibold text-stone-900">{competency.name}</span>
          <span className="mt-0.5 block text-sm text-stone-500">
            {competency.studentsCounted} of {plural(competency.totalStudents, "student")} counted ·{" "}
            {plural(competency.linkedAssessments.length, "linked activity", "linked activities")}
          </span>
          {competency.thin && (
            <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5" />
              Only {competency.studentsCounted} of {plural(competency.totalStudents, "student")} counted. This percentage may change.
            </span>
          )}
        </span>
        <span className="flex items-center gap-3">
          <span className="min-w-0 flex-1">
            <MasteryBar percent={competency.percentage} level={competency.level} thin={competency.thin} label={`${competency.name} class mastery`} />
          </span>
          <span className="w-11 text-right text-sm font-bold tabular-nums text-stone-900">
            {competency.percentage === null ? "—" : `${competency.percentage}%`}
          </span>
        </span>
        <span><LevelBadge level={competency.level} /></span>
        <ChevronDown className={`hidden h-4 w-4 text-stone-400 transition md:block ${expanded ? "rotate-180" : ""}`} />
      </button>
      {expanded && (
        <div className="grid grid-cols-1 gap-5 border-t border-stone-100 bg-stone-50 px-5 py-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Students, lowest first</p>
            {students.length === 0 ? (
              <p className="mt-2 text-sm text-stone-500">No students have this work yet.</p>
            ) : (
              <ul className="mt-2 max-h-80 divide-y divide-stone-100 overflow-y-auto rounded-xl border border-stone-200 bg-white">
                {students.map((student) => {
                  const below = student.percentage !== null && student.percentage < masteryThresholds.proficient;
                  return (
                    <li key={student.id} className={`flex items-center gap-3 px-3 py-2 text-sm ${below ? "bg-red-50" : ""}`}>
                      <span className={`min-w-0 flex-1 truncate ${below ? "font-semibold text-school-red" : "text-stone-800"}`}>{student.name}</span>
                      <LevelBadge level={student.level} />
                      <span className="w-11 shrink-0 text-right font-bold tabular-nums text-stone-900">
                        {student.percentage === null ? "—" : `${student.percentage}%`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-2 text-xs text-stone-500">
              {competency.studentsBelow
                ? `${plural(competency.studentsBelow, "student")} below ${masteryThresholds.proficient}%, highlighted.`
                : `No counted student is below ${masteryThresholds.proficient}%.`}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Linked activities</p>
            <ul className="mt-2 space-y-2">
              {competency.linkedAssessments.map((assessment) => (
                <li key={assessment.id}>
                  <button
                    type="button"
                    onClick={() => onOpenAssignment(assessment.id)}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-left text-sm hover:border-school-red/40 hover:bg-amber-50"
                  >
                    <b className="block text-stone-800">{assessment.name}</b>
                    <span className="text-xs text-stone-500">{plural(assessment.maxScore, "point")} · Due {assessment.due} · Open submissions →</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </article>
  );
}

// Students (rows) × competencies (columns): one student's strengths and
// weaknesses at a glance.
function PerStudentTable({ competencies, students }) {
  const percentOf = (competency, studentId) => competency.students.find((row) => row.id === studentId) ?? null;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max border-collapse text-left text-sm">
        <thead className="bg-stone-50 text-xs uppercase tracking-wider text-stone-500">
          <tr>
            <th className="sticky left-0 z-10 min-w-48 border-b border-stone-200 bg-stone-50 px-5 py-3 font-semibold">Student</th>
            {competencies.map((competency) => (
              <th key={competency.id} className="min-w-36 max-w-48 border-b border-stone-200 px-3 py-3 text-center font-semibold normal-case tracking-normal text-stone-700">
                {competency.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {[...students].sort((a, b) => a.name.localeCompare(b.name)).map((student) => (
            <tr key={student.id} className="group">
              <td className="sticky left-0 z-10 bg-white px-5 py-2.5 font-semibold text-stone-800 group-hover:bg-amber-50">{student.name}</td>
              {competencies.map((competency) => {
                const row = percentOf(competency, student.id);
                return (
                  <td key={competency.id} className="bg-white px-3 py-2.5 text-center group-hover:bg-amber-50">
                    {!row ? (
                      <span className="text-stone-500">Not assigned</span>
                    ) : row.percentage === null ? (
                      <span className="text-stone-500">—</span>
                    ) : (
                      <LevelBadge level={row.level}>{row.percentage}%</LevelBadge>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Toggle({ label, value, onChange, options }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${value === key ? "bg-school-red text-white" : "text-stone-600 hover:bg-stone-100"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function ContextSelect({ id, label, value, onChange, children }) {
  return (
    <label htmlFor={id} className="block min-w-0">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-500">
        {label}
      </span>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-medium text-stone-700 outline-none focus:border-school-red"
      >
        {children}
      </select>
    </label>
  );
}

export default TeacherMastery;
