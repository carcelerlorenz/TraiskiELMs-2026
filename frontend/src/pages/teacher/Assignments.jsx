import { useMemo, useState } from "react";
import { ChevronRight, ClipboardList, Clock3, Search } from "lucide-react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import { EmptyState } from "../../components/UIFeedback";
import { useTeacherData } from "../../contexts/teacherData";

function TeacherAssignments({ onOpenClass }) {
  const { teacherSubjects, getClassAssignments } = useTeacherData();
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState(null);
  const [query, setQuery] = useState("");
  const assignments = useMemo(() => teacherSubjects.flatMap((subject) => subject.sections.flatMap((section) => (
    getClassAssignments(subject, section).map((assignment) => ({ ...assignment, subject, section }))
  ))), [getClassAssignments, teacherSubjects]);
  const scopedAssignments = assignments.filter((assignment) => (
    (subjectFilter === "All" || assignment.subject.id === subjectFilter)
    && (!query.trim() || `${assignment.title} ${assignment.subject.name} ${assignment.section.name}`.toLowerCase().includes(query.trim().toLowerCase()))
  ));
  const visibleAssignments = scopedAssignments.filter((assignment) => (
    statusFilter === null
    || (statusFilter === "Submitted" && assignment.submitted > 0)
    || (statusFilter === "To grade" && assignment.ungraded > 0)
    || (statusFilter === "Missing" && assignment.missing > 0)
  ));
  const totals = scopedAssignments.reduce((current, assignment) => ({ submitted: current.submitted + assignment.submitted, missing: current.missing + assignment.missing, ungraded: current.ungraded + assignment.ungraded }), { submitted: 0, missing: 0, ungraded: 0 });
  const summaryFilters = [[totals.submitted, "Submitted"], [totals.ungraded, "To grade"], [totals.missing, "Missing"]];

  return (
    <div className="space-y-5">
      <TeacherPageHeader eyebrow="Assessment management" title="Assignments" description="See every assigned activity by subject and section, then open its live submission list for review and grading." />
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">{summaryFilters.map(([value, label]) => <button key={label} type="button" aria-pressed={statusFilter === label} onClick={() => setStatusFilter((current) => current === label ? null : label)} className={`rounded-2xl border p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-school-red ${statusFilter === label ? "border-school-red bg-school-red text-white ring-2 ring-school-red/20" : "border-stone-200 bg-white"}`}><p className={`text-3xl font-black ${statusFilter === label ? "text-white" : "text-stone-900"}`}>{value}</p><p className={`mt-1 text-sm font-semibold ${statusFilter === label ? "text-red-100" : "text-stone-500"}`}>{label}</p><span className={`mt-3 block text-xs font-bold ${statusFilter === label ? "text-amber-100" : "text-school-red"}`}>{statusFilter === label ? "Filtering list • click to clear" : `Show ${label.toLowerCase()}`}</span></button>)}</section>
      <section className="rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="grid grid-cols-1 gap-3 border-b border-stone-100 p-4 md:grid-cols-[minmax(0,1fr)_260px]"><label className="flex items-center gap-3 rounded-xl bg-stone-100 px-4 py-3"><Search className="h-4 w-4 text-stone-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search assignments or sections" className="min-w-0 flex-1 bg-transparent text-sm outline-none" /></label><select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} className="rounded-xl border border-stone-200 bg-white px-3 py-3 text-sm font-bold text-stone-700"><option value="All">All subjects</option>{teacherSubjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></div>
        <div className="divide-y divide-stone-100">{visibleAssignments.map((assignment) => <button key={assignment.id} type="button" onClick={() => onOpenClass(assignment.subject, assignment.section, "Assignments", assignment.id)} className="group grid grid-cols-1 w-full gap-3 px-5 py-4 text-left hover:bg-amber-50 md:grid-cols-[minmax(0,1fr)_150px_180px_28px] md:items-center"><span className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red"><ClipboardList className="h-5 w-5" /></span><span className="min-w-0"><b className="block truncate text-base text-stone-900">{assignment.title}</b><span className="text-xs text-stone-500">{assignment.subject.name} • {assignment.section.name}</span></span></span><span className="flex items-center gap-1 text-sm text-stone-500"><Clock3 className="h-4 w-4" />Due {assignment.due}</span><span><b className="block text-sm text-stone-800">{assignment.submitted} / {assignment.section.students} submitted</b><span className="text-xs font-bold text-school-red">{assignment.missing} missing • {assignment.ungraded} ungraded</span></span><ChevronRight className="h-5 w-5 text-stone-300 group-hover:text-school-red" /></button>)}</div>
        {!visibleAssignments.length && <EmptyState icon={ClipboardList} title={scopedAssignments.length ? "No assignments match these filters" : "No assignments yet"} description={scopedAssignments.length ? "Clear the search or select a different subject or submission status." : "Assignments for your selected classes will appear here."} />}
      </section>
    </div>
  );
}

export default TeacherAssignments;
