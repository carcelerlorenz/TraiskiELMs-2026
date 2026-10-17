import { useMemo, useState } from "react";
import useRememberedState from "../../hooks/useRememberedState";
import {
  Award,
  BookOpenCheck,
  ChevronDown,
  CircleAlert,
  Info,
  Target,
  TrendingUp,
} from "lucide-react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import { EmptyState } from "../../components/UIFeedback";
import { gradingPeriods, masteryThresholds } from "../../utils/teacherApi";
import { useTeacherData } from "../../contexts/teacherData";

const statusStyles = {
  Mastered: {
    badge: "border-emerald-600/20 bg-emerald-50 text-stone-800",
    bar: "bg-emerald-600",
  },
  Proficient: {
    badge: "border-school-gold/30 bg-amber-50 text-stone-800",
    bar: "bg-school-gold",
  },
  Developing: {
    badge: "border-stone-200 bg-stone-100 text-stone-700",
    bar: "bg-amber-700",
  },
  "Needs Improvement": {
    badge: "border-school-red/20 bg-red-50 text-school-red",
    bar: "bg-school-red",
  },
  "No grades yet": {
    badge: "border-stone-200 bg-white text-stone-500",
    bar: "bg-stone-300",
  },
};

// The four levels, highest first, with the score range each covers.
const masteryLevels = [
  ["Mastered", `${masteryThresholds.mastered}–100%`, "Ready to move on."],
  ["Proficient", `${masteryThresholds.proficient}–${masteryThresholds.mastered - 1}%`, "Meets the expected level."],
  ["Developing", `${masteryThresholds.developing}–${masteryThresholds.proficient - 1}%`, "Getting there; needs practice."],
  ["Needs Improvement", `Below ${masteryThresholds.developing}%`, "Plan a review or remediation."],
];

function TeacherMastery() {
  const { teacherSubjects } = useTeacherData();
  if (!teacherSubjects.length) {
    return (
      <div className="space-y-5">
        <TeacherPageHeader
          eyebrow="Learning analytics"
          title="Mastery"
          description="Track class performance across learning competencies."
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
  return <MasteryReport />;
}

function MasteryReport() {
  const { teacherSubjects, getMasteryData } = useTeacherData();
  const [subjectId, setSubjectId] = useRememberedState("mastery.subject", teacherSubjects[0].id);
  const subject =
    teacherSubjects.find((item) => item.id === subjectId) ?? teacherSubjects[0];
  const [sectionId, setSectionId] = useRememberedState("mastery.section", subject.sections[0].id);
  const [period, setPeriod] = useRememberedState("mastery.period", gradingPeriods[0]);
  const [expandedCompetencyId, setExpandedCompetencyId] = useState(null);
  const section =
    subject.sections.find((item) => item.id === sectionId) ?? subject.sections[0];
  const competencies = useMemo(
    () => getMasteryData(subject, section, period),
    [getMasteryData, period, section, subject],
  );
  const measured = competencies.filter((item) => item.percentage !== null);
  const overallMastery = measured.length
    ? Math.round(
        measured.reduce((total, item) => total + item.percentage, 0) /
          measured.length,
      )
    : null;
  const weakestCompetencies = [...measured]
    .filter((item) => item.percentage < masteryThresholds.proficient)
    .sort((a, b) => a.percentage - b.percentage)
    .slice(0, 3);
  const countOf = (status) => competencies.filter((item) => item.status === status).length;
  const summaries = [
    [overallMastery === null ? "—" : `${overallMastery}%`, "Overall Class Mastery", Target],
    [countOf("Mastered"), "Mastered", BookOpenCheck],
    [countOf("Proficient"), "Proficient", Award],
    [countOf("Developing"), "Developing", TrendingUp],
    [countOf("Needs Improvement"), "Needs Improvement", CircleAlert],
  ];
  const ungradedCount = countOf("No grades yet");

  const changeSubject = (nextSubjectId) => {
    const nextSubject =
      teacherSubjects.find((item) => item.id === Number(nextSubjectId)) ??
      teacherSubjects[0];
    setSubjectId(nextSubject.id);
    setSectionId(nextSubject.sections[0].id);
    setExpandedCompetencyId(null);
  };

  return (
    <div className="space-y-5">
      <TeacherPageHeader
        eyebrow="Learning analytics"
        title="Mastery"
        description="Track class performance across learning competencies."
      />

      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <ContextSelect
            id="mastery-subject"
            label="Subject"
            value={subject.id}
            onChange={changeSubject}
          >
            {teacherSubjects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </ContextSelect>
          <ContextSelect
            id="mastery-section"
            label="Class / Section"
            value={section.id}
            onChange={(nextSectionId) => {
              setSectionId(Number(nextSectionId));
              setExpandedCompetencyId(null);
            }}
          >
            {subject.sections.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </ContextSelect>
          <ContextSelect
            id="mastery-period"
            label="Grading period"
            value={period}
            onChange={(nextPeriod) => {
              setPeriod(nextPeriod);
              setExpandedCompetencyId(null);
            }}
          >
            {gradingPeriods.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </ContextSelect>
        </div>
      </section>

      <details open className="group rounded-2xl border border-stone-200 bg-white shadow-sm">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-50 text-school-red">
            <Info className="h-4.5 w-4.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-stone-900">How mastery is calculated</span>
            <span className="block text-sm text-stone-500">Where these percentages come from and what each level means.</span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-stone-400 transition group-open:rotate-180" />
        </summary>
        <div className="grid grid-cols-1 gap-5 border-t border-stone-100 px-5 py-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <ol className="space-y-3 text-sm leading-6 text-stone-600">
            <li className="flex gap-3">
              <StepNumber>1</StepNumber>
              <span>
                <b className="text-stone-800">You tag each assignment with a learning competency.</b>{" "}
                Type it in the "Learning competency" field when you create or edit an assignment. Assignments without one are grouped under <i>General</i>.
              </span>
            </li>
            <li className="flex gap-3">
              <StepNumber>2</StepNumber>
              <span>
                <b className="text-stone-800">Each student's mastery = points earned ÷ points possible</b>{" "}
                on their graded work for that competency in the chosen grading period. Example: 16/20 and 9/10 on two activities is 25/30 = 83%, so Proficient. Work that is not graded yet is not counted.
              </span>
            </li>
            <li className="flex gap-3">
              <StepNumber>3</StepNumber>
              <span>
                <b className="text-stone-800">The class percentage is the average of students with graded work.</b>{" "}
                Overall Class Mastery averages the competencies that have grades. Open a competency to see each student's score.
              </span>
            </li>
          </ol>
          <div className="space-y-2">
            {masteryLevels.map(([level, range, meaning]) => (
              <div key={level} className="flex items-center gap-3 rounded-xl bg-stone-50 px-3 py-2">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${statusStyles[level].bar}`} />
                <span className="min-w-0 flex-1 text-sm">
                  <b className="text-stone-800">{level}</b>
                  <span className="text-stone-500"> · {meaning}</span>
                </span>
                <span className="shrink-0 text-sm font-bold tabular-nums text-stone-700">{range}</span>
              </div>
            ))}
          </div>
        </div>
      </details>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {summaries.map(([value, label, Icon], index) => (
          <article
            key={label}
            className={`flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm ${index === 0 ? "col-span-2 md:col-span-1" : ""}`}
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-school-red">
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-2xl font-bold text-stone-900">{value}</p>
              <p className="text-sm text-stone-500">{label}</p>
            </div>
          </article>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="border-b border-stone-100 px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
              Competency overview
            </p>
            <h2 className="mt-1 text-xl font-semibold text-stone-900">
              {subject.name} · {section.name}
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              {period} assignments, grouped by learning competency
              {ungradedCount > 0 && ` · ${ungradedCount} with no grades yet`}
            </p>
          </div>
          {competencies.length === 0 ? (
            <EmptyState
              icon={BookOpenCheck}
              title={`No ${period} assignments yet`}
              description="Mastery is measured from graded assignments. Give or create an assignment for this grading period to start tracking it."
              compact
            />
          ) : (
            <div className="divide-y divide-stone-100">
              {competencies.map((competency) => {
                const style = statusStyles[competency.status];
                const expanded = expandedCompetencyId === competency.id;
                const students = [...competency.students].sort(
                  (a, b) => (a.percentage ?? 101) - (b.percentage ?? 101) || a.name.localeCompare(b.name),
                );
                return (
                  <article key={competency.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCompetencyId((current) =>
                          current === competency.id ? null : competency.id,
                        )
                      }
                      aria-expanded={expanded}
                      className="w-full px-5 py-4 text-left transition hover:bg-amber-50/60"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <h3 className="font-semibold text-stone-900">
                            {competency.name}
                          </h3>
                          <p className="mt-1 text-sm text-stone-500">
                            {competency.linkedAssessments.length} linked{" "}
                            {competency.linkedAssessments.length === 1 ? "activity" : "activities"} ·{" "}
                            {competency.studentsWithEvidence} of {competency.totalStudents} students graded
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${style.badge}`}
                          >
                            {competency.status}
                          </span>
                          <span className="w-12 text-right text-sm font-bold text-stone-900">
                            {competency.percentage === null ? "—" : `${competency.percentage}%`}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 text-stone-400 transition ${expanded ? "rotate-180" : ""}`}
                          />
                        </div>
                      </div>
                      <div
                        className="mt-3 h-2 overflow-hidden rounded-full bg-stone-200"
                        role="progressbar"
                        aria-label={`${competency.name} mastery`}
                        aria-valuemin="0"
                        aria-valuemax="100"
                        aria-valuenow={competency.percentage ?? 0}
                      >
                        <div
                          className={`h-full rounded-full ${style.bar}`}
                          style={{ width: `${competency.percentage ?? 0}%` }}
                        />
                      </div>
                    </button>
                    {expanded && (
                      <div className="space-y-4 border-t border-stone-100 bg-stone-50/60 px-5 py-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                              Class performance
                            </p>
                            <p className="mt-2 text-sm font-semibold text-stone-800">
                              {competency.studentsBelowMastery} of {competency.studentsWithEvidence} graded{" "}
                              {competency.studentsWithEvidence === 1 ? "student is" : "students are"} below{" "}
                              {masteryThresholds.proficient}% (Proficient)
                            </p>
                            <p className="mt-1 text-xs text-stone-500">
                              {competency.totalStudents === competency.studentsWithEvidence
                                ? "Every student has graded work for this competency."
                                : `${competency.totalStudents - competency.studentsWithEvidence} of ${competency.totalStudents} students have no graded work here yet and are not counted.`}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                              Linked assessments
                            </p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {competency.linkedAssessments.map((assessment) => (
                                <span
                                  key={assessment.id}
                                  className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700"
                                >
                                  {assessment.name} · {assessment.maxScore} pts
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                            Students, lowest first
                          </p>
                          {students.length === 0 ? (
                            <p className="mt-2 text-sm text-stone-500">No students are enrolled in this section yet.</p>
                          ) : (
                            <ul className="mt-2 max-h-72 divide-y divide-stone-100 overflow-y-auto rounded-xl border border-stone-200 bg-white">
                              {students.map((student) => (
                                <li key={student.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                                  <span className="min-w-0 flex-1 truncate text-stone-800">{student.name}</span>
                                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${statusStyles[student.status].badge}`}>
                                    {student.status}
                                  </span>
                                  <span className="w-11 shrink-0 text-right font-bold tabular-nums text-stone-900">
                                    {student.percentage === null ? "—" : `${student.percentage}%`}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <aside className="h-fit overflow-hidden rounded-2xl border border-amber-200 bg-amber-50 shadow-sm">
          <div className="border-b border-amber-200 px-5 py-4">
            <div className="flex items-center gap-2 text-school-red">
              <CircleAlert className="h-5 w-5" />
              <p className="text-xs font-semibold uppercase tracking-wider">
                Needs attention
              </p>
            </div>
            <h2 className="mt-2 text-lg font-semibold text-stone-900">
              Topics for review
            </h2>
            <p className="mt-1 text-sm leading-5 text-stone-500">
              Graded competencies below {masteryThresholds.proficient}%, lowest first. Prioritize these during review or remediation.
            </p>
          </div>
          <div className="space-y-2 p-4">
            {weakestCompetencies.length === 0 ? (
              <p className="rounded-xl bg-white p-3 text-sm text-stone-500">
                {measured.length
                  ? `Every graded competency is at ${masteryThresholds.proficient}% or above.`
                  : "Nothing to review yet: no work has been graded for this grading period."}
              </p>
            ) : (
              weakestCompetencies.map((competency, index) => (
                <article
                  key={competency.id}
                  className="flex items-start gap-3 rounded-xl bg-white p-3"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-red-50 text-sm font-bold text-school-red">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-stone-800">
                      {competency.name}
                    </h3>
                    <p className="mt-1 text-xs text-stone-500">
                      {competency.percentage}% mastery · {competency.status} · {competency.studentsBelowMastery} students below {masteryThresholds.proficient}%
                    </p>
                  </div>
                </article>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function StepNumber({ children }) {
  return (
    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-school-red text-xs font-bold text-white">
      {children}
    </span>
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
