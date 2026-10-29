import { Archive, ArchiveRestore } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminEmptyState, AdminPageHeader, AdminPagination, AdminToolbar, adminFieldClass, adminSecondaryButton } from "../../components/admin/AdminUI";
import { FeedbackBanner } from "../../components/UIFeedback";
import RestorePinDialog from "../../components/admin/RestorePinDialog";
import usePaged from "../../hooks/usePaged";
import { adminRequests, formatTimestamp } from "../../utils/adminApi";
import { messages } from "../../utils/messages";

const types = [["All", "All types"], ["Section", "Sections"], ["Class", "Classes"], ["Subject", "Subjects"]];

// Records > Archived Classes & Subjects: sections, classes and subjects
// archived in Classes & Subjects (⋮ → Archive), never deleted. Restoring one
// brings back exactly what was archived with it.
function ArchivedClassesSubjects({ store }) {
  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
  const [restoring, setRestoring] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = useCallback(() => {
    adminRequests.archivedItems().then(setRows, () => setNotice({ type: "error", text: "Failed to load archived items." }));
  }, []);
  useEffect(load, [load]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (rows ?? []).filter((row) => (type === "All" || row.type === type) && (!term || `${row.name} ${row.detail}`.toLowerCase().includes(term)));
  }, [query, rows, type]);
  const pager = usePaged(visible, 15, `${query}|${type}`);

  // Called by the PIN dialog; a wrong PIN is thrown back to it so it stays open.
  const restore = async (pin) => {
    try {
      const answer = await adminRequests.restoreItem(restoring.type, restoring.id, pin);
      setNotice({ type: "success", text: `${restoring.name}: ${answer.message}` });
      setRestoring(null);
      load();
      await store.reload(["classes", "subjects", "logs"]);
    } catch (error) {
      if (String(error.response?.data?.code ?? "").startsWith("RESTORE_PIN")) throw error;
      setNotice({ type: "error", text: error.response?.data?.message || messages.connection });
      setRestoring(null);
    }
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader eyebrow="Records" title="Archived Classes & Subjects" description="Archived sections, classes and subjects are kept here with their records, grades and submissions. Restore one to use it again." />
      {notice && <FeedbackBanner type={notice.type}>{notice.text}</FeedbackBanner>}
      <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <AdminToolbar query={query} onQueryChange={setQuery} placeholder="Search name or subject">
          <label className="sr-only" htmlFor="archived-type">Type</label>
          <select id="archived-type" value={type} onChange={(event) => setType(event.target.value)} className={`${adminFieldClass} mt-0 w-auto`}>
            {types.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </AdminToolbar>
        <div className="divide-y divide-stone-100">
          {pager.items.map((row) => (
            <div key={`${row.type}-${row.id}`} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-stone-100 text-stone-500"><Archive className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-stone-800">
                  {row.name}
                  <span className="ml-2 rounded-full bg-stone-100 px-2 py-0.5 align-middle text-xs font-semibold text-stone-600">{row.type}</span>
                </p>
                <p className="mt-0.5 text-xs text-stone-500">
                  {row.type !== "Class" && `${row.detail} · `}Archived {row.archived_at ? formatTimestamp(row.archived_at) : "date not recorded"} · by {row.archived_by ?? "Not recorded"}
                </p>
              </div>
              <button type="button" onClick={() => { setNotice(null); setRestoring(row); }} className={adminSecondaryButton}>
                <span className="flex items-center gap-2"><ArchiveRestore className="h-4 w-4" />Restore</span>
              </button>
            </div>
          ))}
        </div>
        <AdminPagination pager={pager} noun="items" />
        {rows && !visible.length && (
          <AdminEmptyState
            icon={Archive}
            title={rows.length ? "No archived items match" : "No archived items"}
            text={rows.length ? "Clear the search or choose All types." : "Use ⋮ → Archive in Classes & Subjects."}
          />
        )}
      </article>
      {restoring && (
        <RestorePinDialog
          title={`Restore ${restoring.name}?`}
          message="It becomes visible again to its teachers and students, as it was before it was archived."
          onRestore={restore}
          onCancel={() => setRestoring(null)}
        />
      )}
    </div>
  );
}

export default ArchivedClassesSubjects;
