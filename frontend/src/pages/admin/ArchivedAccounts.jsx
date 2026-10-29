import { ArchiveRestore, Trash2, UserX } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminEmptyState, AdminModal, AdminPageHeader, AdminPagination, AdminStatusBadge, AdminToolbar, adminFieldClass, adminSecondaryButton } from "../../components/admin/AdminUI";
import { FeedbackBanner } from "../../components/UIFeedback";
import RestorePinDialog from "../../components/admin/RestorePinDialog";
import usePaged from "../../hooks/usePaged";
import { adminRequests, formatTimestamp } from "../../utils/adminApi";
import { savedUserIsOwner } from "../../utils/savedUser";
import { messages } from "../../utils/messages";

const roleNames = { student: "Student", teacher: "Teacher", admin: "Admin" };

// Super Admin only: "Delete permanently". The server says first whether the
// account is removed (no school records) or anonymized (records kept as
// "Deleted user"); the username must be typed to enable the button.
function DeleteAccountDialog({ row, onClose, onDeleted }) {
  const name = `${row.first_name} ${row.last_name}`;
  const [check, setCheck] = useState(null);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    adminRequests.accountDeletionCheck(row.user_id).then(setCheck, (loadError) => setError(loadError.response?.data?.message || messages.connection));
  }, [row.user_id]);

  const remove = async () => {
    setDeleting(true);
    setError("");
    try {
      const answer = await adminRequests.deleteAccount(row.user_id, typed.trim());
      onDeleted(answer.message);
    } catch (deleteError) {
      setError(deleteError.response?.data?.message || messages.connection);
      setDeleting(false);
    }
  };

  return (
    <AdminModal
      eyebrow="Delete permanently"
      title={`Permanently delete ${name}'s account?`}
      onClose={deleting ? () => {} : onClose}
      footer={<>
        <button type="button" onClick={onClose} disabled={deleting} className={adminSecondaryButton}>Cancel</button>
        <button type="button" onClick={remove} disabled={!check || deleting || typed.trim() !== row.username} className="rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50">
          <span className="flex items-center gap-2"><Trash2 className="h-4 w-4" />{deleting ? "Deleting..." : "Delete permanently"}</span>
        </button>
      </>}
    >
      <p className="font-semibold text-stone-800">This can&apos;t be undone.</p>
      {!check && !error && <p className="mt-3 text-sm text-stone-500">Checking this account&apos;s records...</p>}
      {check?.mode === "delete" && (
        <p data-deletion-mode="delete" className="mt-3 rounded-xl bg-stone-50 p-3 text-sm text-stone-700">
          This account has no grades, submissions, posts or messages. <b>The account and all its personal data will be deleted.</b>
        </p>
      )}
      {check?.mode === "anonymize" && (
        <p data-deletion-mode="anonymize" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          This account has school records ({check.records.join(", ")}). <b>Its personal data will be removed and its name will show as &quot;Deleted user&quot;.</b> Grades and submissions stay linked so class records and averages stay correct.
        </p>
      )}
      <label className="mt-4 block text-sm font-semibold text-stone-700">
        Type <span className="font-mono text-school-red">{row.username}</span> to confirm
        <input value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" spellCheck={false} className={adminFieldClass} aria-label="Username to confirm" />
      </label>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-school-red">{error}</p>}
    </AdminModal>
  );
}

// Records > Archived Accounts: archived accounts (User Management → Archive). Restoring
// one lets the person log in again. Administrator accounts are restored by the
// Super Admin only (the server checks).
function ArchivedAccounts({ store }) {
  const owner = savedUserIsOwner();
  const [rows, setRows] = useState(null);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [restoring, setRestoring] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = useCallback(() => {
    adminRequests.archivedAccounts().then(setRows, () => setNotice({ type: "error", text: "Failed to load archived accounts." }));
  }, []);
  useEffect(load, [load]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return (rows ?? []).filter((row) =>
      (role === "all" || row.role === role)
      && (!term || `${row.first_name} ${row.last_name} ${row.username}`.toLowerCase().includes(term)));
  }, [query, role, rows]);
  const pager = usePaged(visible, 15, `${query}|${role}`);

  // Called by the PIN dialog; a wrong PIN is thrown back to it so it stays open.
  const restore = async (pin) => {
    try {
      const answer = await adminRequests.restoreAccount(restoring.user_id, pin);
      if (answer.success) setNotice({ type: "success", text: `${restoring.first_name} ${restoring.last_name}'s account was restored.` });
      setRestoring(null);
      load();
      await store.reload(["users", "logs"]);
    } catch (error) {
      if (String(error.response?.data?.code ?? "").startsWith("RESTORE_PIN")) throw error;
      setNotice({ type: "error", text: error.response?.data?.message || messages.connection });
      setRestoring(null);
    }
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader eyebrow="Records" title="Archived Accounts" description="Archived accounts are kept here with their records. Restore one to let the person log in again." />
      {notice && <FeedbackBanner type={notice.type} onDismiss={() => setNotice(null)}>{notice.text}</FeedbackBanner>}
      <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <AdminToolbar query={query} onQueryChange={setQuery} placeholder="Search name or username">
          <select aria-label="Role" value={role} onChange={(event) => setRole(event.target.value)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700">
            <option value="all">All roles</option>
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
            {owner && <option value="admin">Admin</option>}
          </select>
        </AdminToolbar>
        <div className="divide-y divide-stone-100">
          {pager.items.map((row) => (
            <div key={row.user_id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-stone-100 text-stone-500"><UserX className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold text-stone-800">
                  <span className="break-words">{row.first_name} {row.last_name} · {row.username}</span>
                  <AdminStatusBadge value={roleNames[row.role] ?? row.role} />
                </p>
                <p className="mt-0.5 text-xs text-stone-500">Archived {formatTimestamp(row.archived_at)} · by {row.archived_by ?? "Not recorded"}</p>
              </div>
              {(row.role !== "admin" || owner) && (
                <button type="button" onClick={() => { setNotice(null); setRestoring(row); }} className={adminSecondaryButton}>
                  <span className="flex items-center gap-2"><ArchiveRestore className="h-4 w-4" />Restore</span>
                </button>
              )}
              {owner && (
                <button type="button" onClick={() => { setNotice(null); setDeleting(row); }} className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-school-red hover:bg-red-50">
                  <span className="flex items-center gap-2"><Trash2 className="h-4 w-4" />Delete permanently</span>
                </button>
              )}
            </div>
          ))}
        </div>
        <AdminPagination pager={pager} noun="accounts" />
        {rows && !visible.length && <AdminEmptyState icon={UserX} title={rows.length ? "No accounts match these filters" : "No archived accounts"} text={rows.length ? "Clear the search or choose another role." : "Accounts archived in User Management appear here."} />}
      </article>
      {restoring && (
        <RestorePinDialog
          title={`Restore ${restoring.first_name} ${restoring.last_name}'s account?`}
          message="The account becomes active again and the person can log in."
          onRestore={restore}
          onCancel={() => setRestoring(null)}
        />
      )}
      {deleting && (
        <DeleteAccountDialog
          row={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={async (message) => {
            setDeleting(null);
            setNotice({ type: "success", text: message });
            load();
            await store.reload(["users", "logs"]);
          }}
        />
      )}
    </div>
  );
}

export default ArchivedAccounts;
