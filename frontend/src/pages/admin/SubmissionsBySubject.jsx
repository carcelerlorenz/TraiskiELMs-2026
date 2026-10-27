import { BookOpen, ChevronRight } from "lucide-react";
import { AdminEmptyState } from "../../components/admin/AdminUI";
import { handOff } from "../../utils/pageHandoff";

// Admin Dashboard: how many students turned in the assignments their
// teachers gave, per subject (the average of each given assignment's rate).
// A subject opens its assignments in Content Monitoring.
function SubmissionsBySubject({ store, onNavigate }) {
  const assignmentContent = store.content.filter((item) => item.type === "Assignment" && item.progress != null);
  const submissionsBySubject = store.subjects.map((subject) => {
    const given = assignmentContent.filter((item) => item.subject === subject.name);
    return {
      ...subject,
      rate: given.length ? Math.round(given.reduce((sum, item) => sum + item.progress, 0) / given.length) : 0,
      assignments: given.length,
    };
  }).filter((subject) => subject.assignments > 0);
  const openSubject = (name) => {
    handOff("content-subject", name);
    onNavigate("Content Monitoring");
  };

  return (
    <article className="rounded-2xl border border-stone-200 bg-white shadow-sm">
      <header className="border-b border-stone-100 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Assignments</p>
        <h2 className="mt-1 text-xl font-semibold text-stone-900">Submissions by subject</h2>
        <p className="mt-1 text-sm text-stone-500">How many students turned in the assignments their teachers gave.</p>
      </header>
      <div className="grid grid-cols-1 gap-1 p-2 lg:grid-cols-2">
        {submissionsBySubject.map((subject) => (
          <button
            key={subject.id}
            type="button"
            onClick={() => openSubject(subject.name)}
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-amber-50"
          >
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-3">
                <b className="truncate text-sm font-semibold text-stone-800">{subject.name}</b>
                <b className="shrink-0 text-sm text-school-red">{subject.rate}% turned in</b>
              </span>
              <span className="text-xs text-stone-500">{subject.assignments} {subject.assignments === 1 ? "assignment" : "assignments"} given</span>
              <span className="mt-2 block h-2 overflow-hidden rounded-full bg-stone-200">
                <span className="block h-full rounded-full bg-school-gold" style={{ width: `${subject.rate}%` }} />
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-stone-300 group-hover:text-school-red" />
          </button>
        ))}
      </div>
      {!submissionsBySubject.length && <AdminEmptyState icon={BookOpen} title="No assignments given yet" text="This fills in once teachers give assignments to their classes." />}
      <footer className="border-t border-stone-100 p-4 text-xs leading-5 text-stone-500">Click a subject to see its assignments in Content Monitoring.</footer>
    </article>
  );
}

export default SubmissionsBySubject;
