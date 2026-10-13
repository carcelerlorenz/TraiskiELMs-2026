import { CircleHelp, Eye, MessageCircle } from "lucide-react";
import { useMemo, useState } from "react";
import {
  AdminEmptyState,
  AdminModal,
  AdminPageHeader,
  AdminStatCard,
  AdminStatusBadge,
  AdminToolbar,
  adminPrimaryButton,
} from "../../components/admin/AdminUI";
import LegalLinks from "../../components/LegalLinks";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";

function AdminHelpSupport({ store, onNavigate }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [selected, setSelected] = useState(null);
  const [pendingResolution, setPendingResolution] = useState(null);
  const [notice, setNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return store.concerns.filter(
      (item) =>
        (!term || `${item.id} ${item.requester} ${item.subject} ${item.category}`.toLowerCase().includes(term)) &&
        (statusFilter === "All statuses" || item.status === statusFilter),
    );
  }, [query, statusFilter, store.concerns]);

  const count = (status) => store.concerns.filter((item) => item.status === status).length;

  const update = async (item, status) => {
    try {
      await store.actions.updateConcern(item.id, status);
      setSelected((current) => current?.id === item.id ? { ...current, status } : current);
      setErrorNotice("");
      setNotice(`${item.id} is now ${status.toLowerCase()}.`);
    } catch (error) {
      setNotice("");
      setErrorNotice(error.message);
    }
  };

  const requestUpdate = (item, status) => {
    if (status === "Resolved") {
      setPendingResolution(item);
      return;
    }
    update(item, status);
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader eyebrow="Service desk" title="Help and Support" description="Review concerns submitted by students and teachers, inspect details, and move each ticket through a clear support workflow." />
      {notice && <FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner>}
      {errorNotice && <FeedbackBanner type="error" onDismiss={() => setErrorNotice("")}>{errorNotice}</FeedbackBanner>}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <AdminStatCard label="Open" value={count("Open")} icon={CircleHelp} />
        <AdminStatCard label="In progress" value={count("In Progress")} icon={MessageCircle} />
        <AdminStatCard label="Resolved" value={count("Resolved")} icon={CircleHelp} />
      </section>
      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <AdminToolbar query={query} onQueryChange={setQuery} placeholder="Search concern ID, requester, category, or subject">
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700"><option>All statuses</option><option>Open</option><option>In Progress</option><option>Resolved</option></select>
        </AdminToolbar>
        <div className="hidden grid-cols-[110px_minmax(170px,1fr)_120px_100px_120px_210px] bg-stone-50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-400 xl:grid"><span>Ticket</span><span>Requester / Concern</span><span>Category</span><span>Priority</span><span>Status</span><span className="text-right">Update</span></div>
        <div className="divide-y divide-stone-100">
          {visible.map((item) => (
            <article key={item.id} className="grid grid-cols-1 gap-3 px-4 py-4 sm:px-5 xl:grid-cols-[110px_minmax(170px,1fr)_120px_100px_120px_210px] xl:items-center">
              <div><b className="text-sm text-school-red">{item.id}</b><p className="text-xs text-stone-400">{item.created}</p></div>
              <div><p className="text-sm font-semibold text-stone-800">{item.requester} <span className="font-normal text-stone-400">• {item.role}</span></p><p className="truncate text-xs text-stone-500">{item.subject}</p></div>
              <p className="text-sm text-stone-600">{item.category}</p>
              <AdminStatusBadge value={item.priority} />
              <AdminStatusBadge value={item.status} />
              <div className="flex flex-wrap justify-start gap-1.5 xl:justify-end">
                <button type="button" onClick={() => setSelected(item)} className="grid h-9 w-9 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-amber-50 hover:text-school-red" aria-label={`View ${item.id}`}><Eye className="h-4 w-4" /></button>
                {["Open", "In Progress", "Resolved"].filter((status) => status !== item.status).slice(0, 2).map((status) => <button key={status} type="button" onClick={() => requestUpdate(item, status)} className="rounded-lg border border-stone-200 px-2.5 py-2 text-xs font-semibold text-stone-600 hover:bg-amber-50 hover:text-school-red">{status}</button>)}
              </div>
            </article>
          ))}
        </div>
        {!visible.length && <AdminEmptyState icon={CircleHelp} title={store.concerns.length ? "No concerns match these filters" : "No support concerns yet"} text={store.concerns.length ? "Clear the search or choose a different status." : "New student and teacher support requests will appear here."} />}
      </section>
      <LegalLinks onNavigate={onNavigate} />
      {selected && (
        <AdminModal eyebrow="Support concern" title={`${selected.id} • ${selected.subject}`} onClose={() => setSelected(null)} footer={<>{selected.status !== "In Progress" && <button type="button" onClick={() => requestUpdate(selected, "In Progress")} className="rounded-xl bg-amber-100 px-4 py-2.5 text-sm font-semibold text-amber-800">Mark in progress</button>}{selected.status !== "Resolved" && <button type="button" onClick={() => requestUpdate(selected, "Resolved")} className={adminPrimaryButton}>Resolve concern</button>}</>}>
          <div className="flex flex-wrap gap-2"><AdminStatusBadge value={selected.role} /><AdminStatusBadge value={selected.priority} /><AdminStatusBadge value={selected.status} /></div>
          <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2"><div className="rounded-xl bg-stone-50 p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">Requester</dt><dd className="mt-1 font-semibold text-stone-800">{selected.requester}</dd></div><div className="rounded-xl bg-stone-50 p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">Category</dt><dd className="mt-1 font-semibold text-stone-800">{selected.category}</dd></div></dl>
          <div className="mt-4 rounded-xl border border-stone-200 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Details</p><p className="mt-2 text-sm leading-6 text-stone-600">{selected.details}</p><p className="mt-3 text-xs text-stone-400">Submitted {selected.created}</p></div>
        </AdminModal>
      )}
      <ConfirmDialog open={Boolean(pendingResolution)} title={pendingResolution ? `Resolve ${pendingResolution.id}?` : ""} message="This will close the support concern and mark it as completed. You can reopen it later if more help is needed." confirmLabel="Resolve concern" processingLabel="Resolving..." variant="success" onCancel={() => setPendingResolution(null)} onConfirm={async () => { await update(pendingResolution, "Resolved"); setPendingResolution(null); }} />
    </div>
  );
}

export default AdminHelpSupport;
