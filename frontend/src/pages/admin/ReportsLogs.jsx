import { Activity, BarChart3, BookOpen, School, UsersRound } from "lucide-react";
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

function ReportsLogs({ store }) {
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
        (!term || `${log.action} ${log.target} ${log.actor}`.toLowerCase().includes(term)) &&
        (category === "All categories" || log.category === category),
    );
  }, [category, query, store.logs]);
  const categories = ["All categories", ...new Set(store.logs.map((log) => log.category))];
  const pager = usePaged(visibleLogs, 10, `${query}|${category}`);

  const subjectProgress = store.subjects.map((subject) => {
    const related = store.content.filter((item) => item.subject === subject.name && item.progress != null);
    return {
      ...subject,
      progress: related.length
        ? Math.round(related.reduce((sum, item) => sum + item.progress, 0) / related.length)
        : 0,
      items: related.length,
    };
  }).filter((subject) => subject.items > 0);

  return (
    <div className="space-y-5">
      <AdminPageHeader eyebrow="Portal analytics" title="Reports and Activity Logs" description="Review basic enrollment, usage, class, and assignment indicators together with an auditable history of admin actions." />
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard label="Total enrollment" value={students} icon={UsersRound} />
        <AdminStatCard label="Active users" value={activeUsers} icon={Activity} note={`${store.users.length - activeUsers} inactive accounts`} />
        <AdminStatCard label="Class count" value={store.classes.length} icon={School} />
        <AdminStatCard label="Assignment progress" value={`${assignmentProgress}%`} icon={BarChart3} />
      </section>
      <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.2fr)]">
        <article className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <header className="border-b border-stone-100 px-5 py-4"><p className="text-xs font-semibold uppercase tracking-wider text-school-red">Academic report</p><h2 className="mt-1 text-xl font-semibold text-stone-900">Progress by subject</h2></header>
          <div className="space-y-4 p-5">
            {subjectProgress.map((subject) => <div key={subject.id}><div className="flex items-center justify-between gap-3"><span><b className="block text-sm font-semibold text-stone-800">{subject.name}</b><span className="text-xs text-stone-400">{subject.items} monitored items</span></span><b className="text-sm text-school-red">{subject.progress}%</b></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200"><div className="h-full rounded-full bg-school-gold" style={{ width: `${subject.progress}%` }} /></div></div>)}
            {!subjectProgress.length && <AdminEmptyState icon={BookOpen} title="No subject reports yet" text="Subject progress will appear after subjects and learning content are added." />}
          </div>
          <footer className="border-t border-stone-100 p-4 text-xs leading-5 text-stone-500"><BookOpen className="mr-1 inline h-4 w-4 text-school-red" />Progress is calculated from the modules and assignments currently recorded in TraiSki.</footer>
        </article>
        <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <header className="border-b border-stone-100 px-5 py-4"><p className="text-xs font-semibold uppercase tracking-wider text-school-red">Audit history</p><h2 className="mt-1 text-xl font-semibold text-stone-900">Activity logs</h2></header>
          <AdminToolbar query={query} onQueryChange={setQuery} placeholder="Search action, target, or administrator"><select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700">{categories.map((item) => <option key={item}>{item}</option>)}</select></AdminToolbar>
          <div className="divide-y divide-stone-100">{pager.items.map((log) => <div key={log.id} className="flex items-start gap-3 px-5 py-4"><span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red"><Activity className="h-4 w-4" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-stone-800">{log.action}</p><AdminStatusBadge value={log.category} /></div><p className="mt-1 text-sm text-stone-600">{log.target}</p><p className="mt-1 text-xs text-stone-400">{log.actor} • {log.timestamp}</p></div></div>)}</div><AdminPagination pager={pager} noun="activities" />
          {!visibleLogs.length && <AdminEmptyState icon={Activity} title={store.logs.length ? "No activity matches these filters" : "No activity recorded yet"} text={store.logs.length ? "Clear the search or choose another activity category." : "Account, class, content, and announcement actions will appear here."} />}
        </article>
      </section>
    </div>
  );
}

export default ReportsLogs;
