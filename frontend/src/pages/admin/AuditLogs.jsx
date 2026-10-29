import { Activity } from "lucide-react";
import { useMemo, useState } from "react";
import {
  AdminEmptyState,
  AdminPageHeader,
  AdminPagination,
  AdminStatusBadge,
  AdminToolbar,
} from "../../components/admin/AdminUI";
import usePaged from "../../hooks/usePaged";
import { savedUserIsOwner } from "../../utils/savedUser";

// Records > Audit Logs: who did what and when. The server decides what each
// admin may see: other admins get no login entries, IP addresses or devices,
// and nothing about the Super Admin (admin.controller.js getActivityLogs).
function AuditLogs({ store }) {
  const owner = savedUserIsOwner();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const visibleLogs = useMemo(() => {
    const term = query.trim().toLowerCase();
    return store.logs.filter(
      (log) =>
        (!term || `${log.action} ${log.target} ${log.actor} ${log.origin}`.toLowerCase().includes(term)) &&
        (category === "All categories" || log.category === category),
    );
  }, [category, query, store.logs]);
  const categories = ["All categories", ...new Set(store.logs.map((log) => log.category))];
  const pager = usePaged(visibleLogs, 15, `${query}|${category}`);

  return (
    <div className="space-y-5">
      <AdminPageHeader eyebrow="Records" title="Audit Logs" description="An auditable history of account, class, content and settings actions." />
      <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <AdminToolbar query={query} onQueryChange={setQuery} placeholder={owner ? "Search action, person, device or IP" : "Search action or person"}>
          <select aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700">
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
        </AdminToolbar>
        <div className="divide-y divide-stone-100">
          {pager.items.map((log) => (
            <div key={log.id} className="flex items-start gap-3 px-5 py-4">
              <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red"><Activity className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-stone-800">{log.action}</p><AdminStatusBadge value={log.category} /></div>
                <p className="mt-1 break-words text-sm text-stone-600">{log.target}</p>
                <p className="mt-1 text-xs text-stone-400">{log.actor} • {log.timestamp}</p>
                {log.origin && <p className="mt-0.5 text-xs text-stone-500">{log.origin}</p>}
              </div>
            </div>
          ))}
        </div>
        <AdminPagination pager={pager} noun="activities" />
        {!visibleLogs.length && <AdminEmptyState icon={Activity} title={store.logs.length ? "No activity matches these filters" : "No activity recorded yet"} text={store.logs.length ? "Clear the search or choose another activity category." : "Account, class, content, and announcement actions will appear here."} />}
      </article>
    </div>
  );
}

export default AuditLogs;
