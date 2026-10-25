import { Archive, Eye, EyeOff, FileStack } from "lucide-react";
import { useMemo, useState } from "react";
import { takeHandOff } from "../../utils/pageHandoff";
import {
  AdminEmptyState,
  AdminPageHeader,
  AdminPagination,
  AdminStatCard,
  AdminStatusBadge,
  AdminToolbar,
} from "../../components/admin/AdminUI";
import usePaged from "../../hooks/usePaged";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";

const statusCopy = {
  Visible: {
    verb: "Restore",
    detail: "This content will be visible to its class again.",
    variant: "success",
  },
  Hidden: {
    verb: "Hide",
    detail: "Students will no longer see this content while it is under review. You can restore it later.",
    variant: "warning",
  },
  Archived: {
    verb: "Archive",
    detail: "This content will be removed from active learning views but kept in monitoring records.",
    variant: "danger",
  },
};

function ContentMonitoring({ store }) {
  const [query, setQuery] = useState("");
  // set when opened from a subject in Reports
  const [openedFor] = useState(() => takeHandOff("content-subject"));
  const [typeFilter, setTypeFilter] = useState(openedFor ? "Assignment" : "All types");
  const [subjectFilter, setSubjectFilter] = useState(openedFor ?? "All subjects");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [pendingAction, setPendingAction] = useState(null);
  const [notice, setNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return store.content.filter(
      (item) =>
        (!term || `${item.title} ${item.subject} ${item.className} ${item.author}`.toLowerCase().includes(term)) &&
        (typeFilter === "All types" || item.type === typeFilter) &&
        (subjectFilter === "All subjects" || item.subject === subjectFilter) &&
        (statusFilter === "All statuses" || item.status === statusFilter),
    );
  }, [query, statusFilter, store.content, subjectFilter, typeFilter]);
  const subjects = [...new Set(store.content.map((item) => item.subject).filter(Boolean))].sort();
  const pager = usePaged(visible, 10, `${query}|${typeFilter}|${subjectFilter}|${statusFilter}`);

  const statusCount = (status) => store.content.filter((item) => item.status === status).length;

  const requestStatus = (item, nextStatus) => {
    setPendingAction({ item, nextStatus, ...statusCopy[nextStatus] });
  };

  const applyStatus = async () => {
    const { item, nextStatus } = pendingAction;
    try {
      await store.actions.setContentStatus(item.id, nextStatus);
      setErrorNotice("");
      setNotice(`${item.title} is now ${nextStatus.toLowerCase()}.`);
    } catch (error) {
      setNotice("");
      setErrorNotice(error.message);
    }
    setPendingAction(null);
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader eyebrow="Quality and safety" title="Learning Content Monitoring" description="Review modules and assignments, track submission progress, and use reversible hide or archive actions for incorrect content." />
      {notice && <FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner>}
      {errorNotice && <FeedbackBanner type="error" onDismiss={() => setErrorNotice("")}>{errorNotice}</FeedbackBanner>}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <AdminStatCard label="Visible content" value={statusCount("Visible")} icon={Eye} />
        <AdminStatCard label="Hidden for review" value={statusCount("Hidden")} icon={EyeOff} />
        <AdminStatCard label="Archived records" value={statusCount("Archived")} icon={Archive} />
      </section>
      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <AdminToolbar query={query} onQueryChange={setQuery} placeholder="Search content, subject, class, or teacher">
          <select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} aria-label="Subject" className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700"><option>All subjects</option>{subjects.map((name) => <option key={name}>{name}</option>)}</select>
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700"><option>All types</option><option>Module</option><option>Assignment</option></select>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700"><option>All statuses</option><option>Visible</option><option>Hidden</option><option>Archived</option></select>
        </AdminToolbar>
        <div className="hidden grid-cols-[minmax(220px,1.4fr)_minmax(180px,1fr)_130px_100px_230px] bg-stone-50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-400 xl:grid"><span>Content</span><span>Class / Author</span><span>Progress</span><span>Status</span><span className="text-right">Moderation</span></div>
        <div className="divide-y divide-stone-100">
          {pager.items.map((item) => (
            <article key={item.id} className="grid grid-cols-1 gap-3 px-4 py-4 sm:px-5 xl:grid-cols-[minmax(220px,1.4fr)_minmax(180px,1fr)_130px_100px_230px] xl:items-center">
              <div className="flex min-w-0 gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red"><FileStack className="h-5 w-5" /></span><span className="min-w-0"><b className="block truncate text-sm font-semibold text-stone-800">{item.title}</b><span className="mt-1 flex flex-wrap items-center gap-2"><AdminStatusBadge value={item.type} /><span className="text-xs text-stone-500">{item.subject}</span></span></span></div>
              <div><p className="text-sm font-semibold text-stone-700">{item.className}</p><p className="text-xs text-stone-500">{item.author} • {item.updated}</p></div>
              <div><p className="text-sm font-semibold text-stone-800">{item.progress == null ? "Not tracked" : `${item.progress}%`}</p><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-200"><div className="h-full rounded-full bg-school-gold" style={{ width: `${item.progress}%` }} /></div></div>
              <AdminStatusBadge value={item.status} />
              <div className="flex flex-wrap justify-start gap-1.5 xl:justify-end">
                {item.status !== "Visible" && <button type="button" onClick={() => requestStatus(item, "Visible")} className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"><Eye className="h-4 w-4" />Restore</button>}
                {item.status !== "Hidden" && <button type="button" onClick={() => requestStatus(item, "Hidden")} className="flex items-center gap-1.5 rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-800"><EyeOff className="h-4 w-4" />Hide</button>}
                {item.status !== "Archived" && <button type="button" onClick={() => requestStatus(item, "Archived")} className="flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700"><Archive className="h-4 w-4" />Archive</button>}
              </div>
            </article>
          ))}
        </div>
        <AdminPagination pager={pager} noun="items" />
        {!visible.length && <AdminEmptyState icon={FileStack} title={store.content.length ? "No content matches these filters" : "No learning content yet"} text={store.content.length ? "Clear the search or adjust the content type and status filters." : "Modules and assignments will appear here when teachers create them."} />}
      </section>
      <ConfirmDialog open={Boolean(pendingAction)} title={pendingAction ? `${pendingAction.verb} “${pendingAction.item.title}”?` : ""} message={pendingAction?.detail} confirmLabel={pendingAction ? `${pendingAction.verb} content` : "Confirm"} processingLabel="Updating..." variant={pendingAction?.variant} onCancel={() => setPendingAction(null)} onConfirm={applyStatus} />
    </div>
  );
}

export default ContentMonitoring;
