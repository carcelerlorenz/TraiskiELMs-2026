import { Archive, ArchiveRestore } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminEmptyState, AdminPageHeader, AdminPagination, AdminToolbar, adminSecondaryButton } from "../../components/admin/AdminUI";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import usePaged from "../../hooks/usePaged";
import { adminRequests, formatTimestamp } from "../../utils/adminApi";
import { messages } from "../../utils/messages";

// Records > Archived Subjects: subjects made inactive, never deleted. Restoring
// one makes it available again in Classes & Subjects.
function ArchivedSubjects({ store }) {
  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState("");
  const [restoring, setRestoring] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = useCallback(() => {
    adminRequests.archivedSubjects().then(setRows, () => setNotice({ type: "error", text: "Failed to load archived subjects." }));
  }, []);
  useEffect(load, [load]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (rows ?? []).filter((row) => !term || `${row.subject_code} ${row.subject_name} ${row.grade_level ?? ""}`.toLowerCase().includes(term));
  }, [query, rows]);
  const pager = usePaged(visible, 15, query);

  const restore = async () => {
    try {
      const answer = await adminRequests.restoreSubject(restoring.subject_id);
      setNotice({ type: "success", text: `${restoring.subject_name}: ${answer.message}` });
      load();
      await store.reload(["subjects", "logs"]);
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || messages.connection });
    } finally {
      setRestoring(null);
    }
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader eyebrow="Records" title="Archived Subjects" description="Inactive subjects are kept here with their classes and records. Restore one to use it again." />
      {notice && <FeedbackBanner type={notice.type}>{notice.text}</FeedbackBanner>}
      <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <AdminToolbar query={query} onQueryChange={setQuery} placeholder="Search code or subject" />
        <div className="divide-y divide-stone-100">
          {pager.items.map((row) => (
            <div key={row.subject_id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-stone-100 text-stone-500"><Archive className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-stone-800"><b className="mr-2 text-school-red">{row.subject_code}</b>{row.subject_name}</p>
                <p className="mt-0.5 text-xs text-stone-500">
                  {row.grade_level ? `${row.grade_level} · ` : ""}{row.class_count} {Number(row.class_count) === 1 ? "class" : "classes"} · Archived {formatTimestamp(row.archived_at)} · by {row.archived_by ?? "Not recorded"}
                </p>
              </div>
              <button type="button" onClick={() => { setNotice(null); setRestoring(row); }} className={adminSecondaryButton}>
                <span className="flex items-center gap-2"><ArchiveRestore className="h-4 w-4" />Restore</span>
              </button>
            </div>
          ))}
        </div>
        <AdminPagination pager={pager} noun="subjects" />
        {rows && !visible.length && <AdminEmptyState icon={Archive} title={rows.length ? "No subjects match your search" : "No archived subjects"} text={rows.length ? "Clear the search to see all archived subjects." : "Subjects made inactive in Classes & Subjects appear here."} />}
      </article>
      <ConfirmDialog
        open={Boolean(restoring)}
        title={restoring ? `Restore ${restoring.subject_name}?` : ""}
        message="The subject becomes active again in Classes & Subjects."
        confirmLabel="Restore subject"
        processingLabel="Restoring..."
        variant="success"
        onConfirm={restore}
        onCancel={() => setRestoring(null)}
      />
    </div>
  );
}

export default ArchivedSubjects;
