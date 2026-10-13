import { useMemo, useState } from "react";
import {
  BookOpenCheck,
  ChevronDown,
  CircleAlert,
  Target,
  TrendingUp,
} from "lucide-react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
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
};

function TeacherMastery() {
  const { teacherSubjects, getMasteryData } = useTeacherData();
  const [subjectId, setSubjectId] = useState(teacherSubjects[0].id);
  const subject =
    teacherSubjects.find((item) => item.id === subjectId) ?? teacherSubjects[0];
  const [sectionId, setSectionId] = useState(subject.sections[0].id);
  const [expandedCompetencyId, setExpandedCompetencyId] = useState(null);
  const section =
    subject.sections.find((item) => item.id === sectionId) ?? subject.sections[0];
  const competencies = useMemo(
    () =>
      getMasteryData(
        subject,
        section,
        gradingPeriods[0],
      ),
    [getMasteryData, section, subject],
  );
  const overallMastery = competencies.length
    ? Math.round(
        competencies.reduce((total, item) => total + item.percentage, 0) /
          competencies.length,
      )
    : 0;
  const weakestCompetencies = [...competencies]
    .filter((item) => item.percentage < 75)
    .sort((a, b) => a.percentage - b.percentage)
    .slice(0, 3);
  const summaries = [
    [`${overallMastery}%`, "Overall Class Mastery", Target],
    [
      competencies.filter((item) => item.status === "Mastered").length,
      "Mastered Competencies",
      BookOpenCheck,
    ],
    [
      competencies.filter((item) => item.status === "Developing").length,
      "Developing Competencies",
      TrendingUp,
    ],
    [
      competencies.filter((item) => item.status === "Needs Improvement").length,
      "Needs Improvement",
      CircleAlert,
    ],
  ];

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
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <ContextSelect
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
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summaries.map(([value, label, Icon]) => (
          <article
            key={label}
            className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-school-red">
              <Icon className="h-5 w-5" />
            </span>
            <div>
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
              Calculated from linked {gradingPeriods[0]} assessment scores
            </p>
          </div>
          <div className="divide-y divide-stone-100">
            {competencies.map((competency) => {
              const style = statusStyles[competency.status];
              return (
                <article key={competency.id}>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedCompetencyId((current) =>
                        current === competency.id ? null : competency.id,
                      )
                    }
                    aria-expanded={expandedCompetencyId === competency.id}
                    className="w-full px-5 py-4 text-left transition hover:bg-amber-50/60"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-stone-900">
                          {competency.name}
                        </h3>
                        <p className="mt-1 text-sm text-stone-500">
                          Based on {competency.linkedAssessments.length} linked graded activities
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${style.badge}`}
                        >
                          {competency.status}
                        </span>
                        <span className="w-12 text-right text-sm font-bold text-stone-900">
                          {competency.percentage}%
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-stone-400 transition ${expandedCompetencyId === competency.id ? "rotate-180" : ""}`}
                        />
                      </div>
                    </div>
                    <div
                      className="mt-3 h-2 overflow-hidden rounded-full bg-stone-200"
                      role="progressbar"
                      aria-label={`${competency.name} mastery`}
                      aria-valuemin="0"
                      aria-valuemax="100"
                      aria-valuenow={competency.percentage}
                    >
                      <div
                        className={`h-full rounded-full ${style.bar}`}
                        style={{ width: `${competency.percentage}%` }}
                      />
                    </div>
                  </button>
                  {expandedCompetencyId === competency.id && (
                    <div className="border-t border-stone-100 bg-stone-50/60 px-5 py-4">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                            Class performance
                          </p>
                          <p className="mt-2 text-sm font-semibold text-stone-800">
                            {competency.studentsBelowMastery} of {competency.totalStudents}{" "}
                            students below the {masteryThresholds.proficient}% mastery level
                          </p>
                          <p className="mt-1 text-xs text-stone-500">
                            {competency.studentsWithEvidence} students currently have graded evidence.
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
                    </div>
                  )}
                </article>
              );
            })}
          </div>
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
              Prioritize these competencies during review or remediation.
            </p>
          </div>
          <div className="space-y-2 p-4">
            {weakestCompetencies.map((competency, index) => (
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
                    {competency.percentage}% mastery · {competency.status}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

function ContextSelect({ label, value, onChange, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-500">
        {label}
      </span>
      <select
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
