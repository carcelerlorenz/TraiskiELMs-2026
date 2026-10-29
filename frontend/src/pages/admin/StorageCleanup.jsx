import { Check, HardDrive, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import { adminRequests, apiErrorMessage } from "../../utils/adminApi";
import { formatDateTime } from "../../utils/dateTime";

// Freeing cloud storage takes two people (backend storage.controller.js):
// any admin asks to remove old database backups, keeping the newest few, and
// nothing is deleted until the Super Admin approves in System Settings.
const size = (bytes) => (bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(2)} GB` : `${Math.max(0.1, bytes / 1024 ** 2).toFixed(1)} MB`);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const field = "mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800";

function useCleanup() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = () => adminRequests.storageCleanup().then(setData, (problem) => setError(apiErrorMessage(problem, "Failed to load the backups.")));
  useEffect(() => { load(); }, []);
  return { data, error, setError, load };
}

// Dashboard > Cloud storage: "Ask to remove old backups", or the request waiting.
export function CleanupRequest() {
  const { data, error, setError, load } = useCleanup();
  const [open, setOpen] = useState(false);
  const [keep, setKeep] = useState(7);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  if (!data) return error ? <p className="mt-3 text-xs text-stone-500">{error}</p> : null;

  const removed = data.backups.slice(keep);
  const freed = removed.reduce((sum, item) => sum + item.size, 0);
  const send = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const answer = await adminRequests.requestStorageCleanup(keep, reason.trim());
      setNotice(answer.message);
      setOpen(false);
      setReason("");
      await load();
    } catch (problem) {
      setError(apiErrorMessage(problem, "Failed to send the request."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 border-t border-stone-100 pt-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-stone-800"><HardDrive className="h-4 w-4 text-school-red" />Free up space</p>
      <p className="mt-1 text-xs text-stone-500">{plural(data.backups.length, "database backup")} kept ({size(data.backups.reduce((sum, item) => sum + item.size, 0))}). Removing old ones needs the Super Admin&apos;s approval.</p>
      {notice && <div className="mt-2"><FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner></div>}
      {data.pending ? (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <b>Waiting for the Super Admin&apos;s approval:</b> keep the newest {plural(data.pending.keep_newest, "backup")} (removes {data.pending.would_remove}, frees {size(data.pending.would_free)}). Asked by {data.pending.requested_by} on {formatDateTime(data.pending.created_at)}.
        </p>
      ) : open ? (
        <form onSubmit={send} className="mt-3 space-y-3 rounded-xl border border-stone-200 p-3">
          <label className="block text-sm font-semibold text-stone-700">
            Keep the newest
            <select value={keep} onChange={(event) => setKeep(Number(event.target.value))} className={field}>
              {[3, 5, 7, 10, 14].filter((n) => n >= data.min_keep && n <= data.max_keep).map((n) => <option key={n} value={n}>{plural(n, "backup")}</option>)}
            </select>
          </label>
          <p className="text-xs text-stone-600">{removed.length ? `Removes ${plural(removed.length, "older backup")} and frees ${size(freed)}.` : "Nothing to remove: there are not more backups than that."}</p>
          <label className="block text-sm font-semibold text-stone-700">
            Reason
            <textarea required maxLength={300} rows={2} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. Storage is over 80% full." className={field} />
          </label>
          {error && <p role="alert" className="text-sm font-semibold text-school-red">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy || !removed.length || !reason.trim()} className="rounded-lg bg-school-red px-3 py-2 text-sm font-semibold text-white hover:bg-school-red-dark disabled:opacity-50">{busy ? "Sending..." : "Send to the Super Admin"}</button>
            <button type="button" onClick={() => { setOpen(false); setError(""); }} className="rounded-lg border border-stone-200 px-3 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-50">Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} disabled={data.backups.length <= data.min_keep} className="mt-3 rounded-lg border border-stone-200 px-3 py-2 text-sm font-semibold text-school-red hover:bg-amber-50 disabled:text-stone-400">
          Ask to remove old backups
        </button>
      )}
      {data.history[0] && !data.pending && (
        <p className="mt-2 text-xs text-stone-500">
          Last request {data.history[0].status} by {data.history[0].decided_by} on {formatDateTime(data.history[0].decided_at)}
          {data.history[0].status === "approved" ? `: removed ${data.history[0].removed_count}, freed ${size(Number(data.history[0].freed_bytes))}.` : "."}
        </p>
      )}
    </div>
  );
}

// System Settings (Super Admin): approve or reject the request waiting.
export function CleanupApprovals() {
  const { data, error, setError, load } = useCleanup();
  const [confirming, setConfirming] = useState(null);
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState("");
  const pending = data?.pending;

  const decide = async (kind) => {
    setError("");
    try {
      const answer = kind === "approve" ? await adminRequests.approveStorageCleanup(pending.id) : await adminRequests.rejectStorageCleanup(pending.id, note.trim());
      setNotice(answer.message);
      setNote("");
      await load();
    } catch (problem) {
      setError(apiErrorMessage(problem, "Failed to save the decision."));
    } finally {
      setConfirming(null);
    }
  };

  return (
    <section className="rounded-2xl border border-stone-200 bg-white shadow-sm xl:col-span-2" aria-label="Storage cleanup requests">
      <header className="flex items-center gap-3 border-b border-stone-100 px-5 py-4">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-red-50 text-school-red"><HardDrive className="h-5 w-5" /></span>
        <div>
          <h2 className="font-semibold text-stone-900">Storage cleanup requests</h2>
          <p className="text-xs text-stone-500">Admins ask to remove old backups; nothing is deleted until you approve.</p>
        </div>
      </header>
      <div className="space-y-3 px-5 py-4">
        {notice && <FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner>}
        {error && <FeedbackBanner type="error" onDismiss={() => setError("")}>{error}</FeedbackBanner>}
        {!data ? (
          !error && <p className="text-sm text-stone-500">Loading...</p>
        ) : pending ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <p className="text-sm font-semibold text-stone-900">Keep the newest {plural(pending.keep_newest, "backup")}: removes {pending.would_remove}, frees {size(pending.would_free)}</p>
            <p className="mt-1 text-sm text-stone-600">Reason: {pending.reason}</p>
            <p className="mt-1 text-xs text-stone-500">Asked by {pending.requested_by} on {formatDateTime(pending.created_at)}</p>
            <label className="mt-3 block text-sm font-semibold text-stone-700">
              Note (optional, sent with a rejection)
              <input maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} className={field} />
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setConfirming("approve")} className="flex items-center gap-1.5 rounded-lg bg-school-red px-3 py-2 text-sm font-semibold text-white hover:bg-school-red-dark"><Check className="h-4 w-4" />Approve</button>
              <button type="button" onClick={() => setConfirming("reject")} className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"><X className="h-4 w-4" />Reject</button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-stone-600">No request is waiting. {plural(data.backups.length, "backup")} kept.</p>
        )}
        {data?.history.length > 0 && (
          <ul className="divide-y divide-stone-100 text-sm">
            {data.history.map((item) => (
              <li key={item.id} className="py-2 text-stone-600">
                <b className="text-stone-800">{item.status === "approved" ? "Approved" : "Rejected"}</b> · keep {item.keep_newest} · asked by {item.requested_by}, decided by {item.decided_by} on {formatDateTime(item.decided_at)}
                {item.status === "approved" ? ` · removed ${item.removed_count}, freed ${size(Number(item.freed_bytes))}` : item.decision_note ? ` · ${item.decision_note}` : ""}
              </li>
            ))}
          </ul>
        )}
      </div>
      <ConfirmDialog
        open={Boolean(confirming)}
        title={confirming === "approve" ? "Remove the old backups?" : "Reject this request?"}
        message={confirming === "approve" ? `${plural(pending?.would_remove ?? 0, "backup")} will be deleted for good. The newest ${pending?.keep_newest} are kept.` : "No backups are removed. The admin is told in School Mail."}
        confirmLabel={confirming === "approve" ? "Remove backups" : "Reject"}
        processingLabel="Saving..."
        variant={confirming === "approve" ? "danger" : "warning"}
        onCancel={() => setConfirming(null)}
        onConfirm={() => decide(confirming)}
      />
    </section>
  );
}
