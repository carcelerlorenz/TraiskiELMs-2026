import { Activity, BarChart3, BookOpen, ChevronRight, School, UsersRound } from "lucide-react";
import { useMemo, useState } from "react";
import {
  AdminEmptyState,
  AdminPageHeader,
  AdminPagination,
  AdminStatCard,
  AdminStatusBadge,
  AdminToolbar,
} from "../../components/admin/AdminUI";
import usePaged from "../../hooks/usePaged";
import { handOff } from "../../utils/pageHandoff";
import TeachingActivity from "./TeachingActivity";
import LoginActivity from "./LoginActivity";
import { savedUserIsOwner } from "../../utils/savedUser";

// The Super Admin also sees "Login Activity" (the server refuses others).
function ReportsLogs({ store, onNavigate }) {
  const owner = savedUserIsOwner();
  const [tab, setTab] = useState("overview");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const activeUsers = store.users.filter((user) => user.status === "Active").length;
  const students = store.users.filter((user) => user.role === "Student").length;
  const assignmentContent = store.content.filter((item) => item.type === "Assignment" && item.progress != null);
  const assignmentProgress = assignmentContent.length
    ? Math.round(assignmentContent.reduce((sum, item) => sum + item.progress, 0) / assignmentContent.length)
    : 0;
  const visibleLogs = useMemo(() => {
    const term = query.trim().toLowerCase();
    return store.logs.filter(
      (log) =>
        (!term || `${log.action} ${log.target} ${log.actor} ${log.origin}`.toLowerCase().includes(term)) &&
        (category === "All categories" || log.category === category),
    );
  }, [category, query, store.logs]);
  const categories = ["All categories", ...new Set(store.logs.map((log) => log.category))];
  const pager = usePaged(visibleLogs, 10, `${query}|${category}`);

  // average submission rate of the subject's given assignments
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
    <div className="space-y-5">
      <AdminPageHeader eyebrow="Portal analytics" title="Reports and Activity Logs" description="Review basic enrollment, usage, class, and assignment indicators together with an auditable history of admin actions." />
      {owner && (
        <div role="tablist" aria-label="Reports" className="flex gap-1 rounded-xl border border-stone-200 bg-white p-1 sm:w-fit">
          {[["overview", "Overview"], ["logins", "Login Activity"]].map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold sm:flex-none ${tab === key ? "bg-school-red text-white" : "text-stone-600 hover:bg-stone-100"}`}>
              {label}
            </button>
          ))}
        </div>
      )}
      {owner && tab === "logins" ? <LoginActivity /> : (<>
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard label="Total enrollment" value={students} icon={UsersRound} />
        <AdminStatCard label="Active users" value={activeUsers} icon={Activity} note={`${store.users.length - activeUsers} inactive accounts`} />
        <AdminStatCard label="Class count" value={store.classes.length} icon={School} />
        <AdminStatCard label="Submission rate" value={`${assignmentProgress}%`} icon={BarChart3} note="Students who turned in their assignments" />
      </section>
      <TeachingActivity />
      <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.2fr)]">
        <article className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <header className="border-b border-stone-100 px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Assignments</p>
            <h2 className="mt-1 text-xl font-semibold text-stone-900">Submissions by subject</h2>
            <p className="mt-1 text-sm text-stone-500">How many students turned in the assignments their teachers gave.</p>
          </header>
          <div className="p-2">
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
            {!submissionsBySubject.length && <AdminEmptyState icon={BookOpen} title="No assignments given yet" text="This fills in once teachers give assignments to their classes." />}
          </div>
          <footer className="border-t border-stone-100 p-4 text-xs leading-5 text-stone-500">Click a subject to see its assignments in Content Monitoring.</footer>
        </article>
        <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <header className="border-b border-stone-100 px-5 py-4"><p className="text-xs font-semibold uppercase tracking-wider text-school-red">Audit history</p><h2 className="mt-1 text-xl font-semibold text-stone-900">Activity logs</h2></header>
          <AdminToolbar query={query} onQueryChange={setQuery} placeholder="Search action, person, device or IP"><select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700">{categories.map((item) => <option key={item}>{item}</option>)}</select></AdminToolbar>
          <div className="divide-y divide-stone-100">{pager.items.map((log) => <div key={log.id} className="flex items-start gap-3 px-5 py-4"><span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red"><Activity className="h-4 w-4" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-stone-800">{log.action}</p><AdminStatusBadge value={log.category} /></div><p className="mt-1 text-sm text-stone-600">{log.target}</p><p className="mt-1 text-xs text-stone-400">{log.actor} • {log.timestamp}</p>{log.origin && <p className="mt-0.5 text-xs text-stone-500">{log.origin}</p>}</div></div>)}</div><AdminPagination pager={pager} noun="activities" />
          {!visibleLogs.length && <AdminEmptyState icon={Activity} title={store.logs.length ? "No activity matches these filters" : "No activity recorded yet"} text={store.logs.length ? "Clear the search or choose another activity category." : "Account, class, content, and announcement actions will appear here."} />}
        </article>
      </section>
      </>)}
    </div>
  );
}

export default ReportsLogs;
