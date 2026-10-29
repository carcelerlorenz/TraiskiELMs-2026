import { useMemo, useState } from "react";
import { ChevronRight, ClipboardList, Clock3, Search } from "lucide-react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import { EmptyState } from "../../components/UIFeedback";
import { useTeacherData } from "../../contexts/teacherData";

// Which assignments the list shows.
// [key, tab label, which assignments it shows, what it means]
const views = [
  ["all", "All assignments", () => true, "Every assignment you gave."],
  ["to-grade", "To grade", (assignment) => assignment.ungraded > 0, "Students handed in work that you have not graded yet."],
  ["missing", "Not handed in", (assignment) => assignment.missing > 0, "The deadline passed and some students handed in nothing."],
];

function TeacherAssignments({ onOpenClass }) {
  const { teacherSubjects, getClassAssignments } = useTeacherData();
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [view, setView] = useState("all");
  const [query, setQuery] = useState("");
  const assignments = useMemo(() => teacherSubjects.flatMap((subject) => subject.sections.flatMap((section) => (
    getClassAssignments(subject, section).map((assignment) => ({ ...assignment, subject, section }))
  ))), [getClassAssignments, teacherSubjects]);
  // The dropdown's value is text; subject ids are numbers.
  const scopedAssignments = assignments.filter((assignment) => (
    (subjectFilter === "All" || String(assignment.subject.id) === subjectFilter)
    && (!query.trim() || `${assignment.title} ${assignment.subject.name} ${assignment.section.name}`.toLowerCase().includes(query.trim().toLowerCase()))
  ));
  const viewTest = views.find(([key]) => key === view)[2];
  const visibleAssignments = scopedAssignments.filter(viewTest);
  const totals = scopedAssignments.reduce((current, assignment) => ({ submitted: current.submitted + assignment.submitted, missing: current.missing + assignment.missing, ungraded: current.ungraded + assignment.ungraded }), { submitted: 0, missing: 0, ungraded: 0 });
  const stats = [
    [totals.submitted, "Submissions received", "Work students handed in", "text-stone-900"],
    [totals.ungraded, "Waiting for a grade", "Handed in but not graded yet", "text-amber-700"],
    [totals.missing, "Not handed in", "Deadline passed, nothing handed in", "text-school-red"],
  ];

  return (
    <div className="space-y-5">
      <TeacherPageHeader eyebrow="Assessment management" title="Assignments" description="Every assignment you gave, by subject and section. Open one to see who handed it in and to grade their work." />
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {stats.map(([value, label, hint, color]) => (
          <div key={label} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <p className={`text-3xl font-black ${color}`}>{value}</p>
            <p className="mt-1 text-sm font-semibold text-stone-700">{label}</p>
            <p className="mt-0.5 text-xs text-stone-500">{hint}</p>
          </div>
        ))}
      </section>
      <section className="rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="grid grid-cols-1 gap-3 border-b border-stone-100 p-4 md:grid-cols-[minmax(0,1fr)_260px]">
          <label className="flex items-center gap-3 rounded-xl bg-stone-100 px-4 py-3">
            <Search className="h-4 w-4 text-stone-400" />
            <input maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search assignments or sections" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
          </label>
          <select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} aria-label="Subject" className="rounded-xl border border-stone-200 bg-white px-3 py-3 text-sm font-bold text-stone-700">
            <option value="All">All subjects</option>
            {teacherSubjects.map((subject) => <option key={subject.id} value={String(subject.id)}>{subject.name}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap gap-2 border-b border-stone-100 px-4 py-3" role="tablist" aria-label="Show">
          {views.map(([key, label, test]) => {
            const count = scopedAssignments.filter(test).length;
            const active = view === key;
            return (
              <button key={key} type="button" role="tab" aria-selected={active} onClick={() => setView(key)} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${active ? "bg-school-red text-white" : "bg-stone-100 text-stone-600 hover:bg-amber-50 hover:text-school-red"}`}>
                {label} <span className={active ? "text-red-100" : "text-stone-400"}>({count})</span>
              </button>
            );
          })}
          <p className="w-full text-xs text-stone-500">{views.find(([key]) => key === view)?.[3]}</p>
        </div>
        <div className="divide-y divide-stone-100">
          {visibleAssignments.map((assignment) => {
            const given = assignment.submissions.length;
            return (
              <button key={assignment.id} type="button" onClick={() => onOpenClass(assignment.subject, assignment.section, "Assignments", assignment.id)} className="group grid w-full grid-cols-1 gap-3 px-5 py-4 text-left hover:bg-amber-50 md:grid-cols-[minmax(0,1fr)_200px_210px_28px] md:items-center">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red"><ClipboardList className="h-5 w-5" /></span>
                  <span className="min-w-0">
                    <b className="block truncate text-base text-stone-900">{assignment.title}</b>
                    <span className="text-xs text-stone-500">{assignment.subject.name} • {assignment.section.name}</span>
                  </span>
                </span>
                <span className="flex min-w-0 items-center gap-1 text-sm text-stone-500"><Clock3 className="h-4 w-4 shrink-0" /><span className="truncate">{assignment.gradingPeriod} • Due {assignment.due}</span></span>
                <span>
                  <b className="block text-sm text-stone-800">{assignment.submitted} of {given} handed in</b>
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    {assignment.ungraded > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{assignment.ungraded} to grade</span>}
                    {assignment.missing > 0 && <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-school-red">{assignment.missing} not handed in</span>}
                    {!assignment.ungraded && !assignment.missing && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">{assignment.submitted ? "All graded" : "Not due yet"}</span>}
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 text-stone-300 group-hover:text-school-red" />
              </button>
            );
          })}
        </div>
        {!visibleAssignments.length && (
          <EmptyState
            icon={ClipboardList}
            title={scopedAssignments.length ? "Nothing here" : assignments.length ? "No assignments for this subject" : "No assignments yet"}
            description={scopedAssignments.length
              ? (view === "to-grade" ? "All submissions graded." : "All submitted.")
              : assignments.length ? "Choose another subject or clear the search." : "Give an assignment from a class's Modules or Assignments tab."}
          />
        )}
      </section>
    </div>
  );
}

export default TeacherAssignments;
