import { Check, Download, Pencil, Trash2, UserPlus, UsersRound, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AdminModal, adminFieldClass, adminPrimaryButton, adminSecondaryButton } from "../../components/admin/AdminUI";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import { adminRequests, apiErrorMessage } from "../../utils/adminApi";
import { emptyAccount, personalTemporaryPassword, toAccountDraft } from "../../utils/accountForm";
import { fullName } from "../../utils/accountHelpers";
import { formatDateTime } from "../../utils/dateTime";
import { formatMobile } from "../../utils/phone";
import { savedUserIsOwner } from "../../utils/savedUser";
import { buildXlsx, saveBlob } from "../../utils/xlsx";
import schoolSeal from "../../../PHOTO/school-seal.png";
import AccountForm from "./AccountForm";
import useVisibleInterval from "../../hooks/useVisibleInterval";

// Batch registration (backend batch.controller.js): an admin fills in the
// same account form as Add account for up to 50 students and sends them to
// the Super Admin, who approves (the accounts are made) or rejects (the admin
// can fix the list and send it again). Each student gets the same temporary
// password as Add account: last name + LRN, changed at first login.
export const batchLimit = 50;
// The list being filled in stays on this computer until it is sent.
const draftKey = "traiski.batchRegistration";
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function loadDraft() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(draftKey) ?? "null");
    return Array.isArray(saved?.entries) ? saved : null;
  } catch {
    return null;
  }
}
function saveDraft(entries, note) {
  try {
    if (entries.length || note) window.localStorage.setItem(draftKey, JSON.stringify({ entries, note }));
    else window.localStorage.removeItem(draftKey);
  } catch {
    // No storage (private window): the list just is not kept.
  }
}

const studentName = (draft) => fullName({ ...draft, middleName: draft.noMiddleName ? "" : draft.middleName }, { initial: true });
const newStudent = () => toAccountDraft({ ...emptyAccount, role: "Student", autoUsername: true });

// A student as the server keeps it (the account form's request) -> the form.
const rowToDraft = (row) => ({
  ...toAccountDraft({
    firstName: row.first_name, middleName: row.middle_name, lastName: row.last_name,
    birthdate: row.birthdate, sex: row.sex, gmail: row.recovery_email, email: row.email, username: row.username,
    lrn: row.lrn, contactNumber: row.contact_number, guardianName: row.guardian_name,
    guardianContact: row.guardian_contact, address: row.address, role: "Student", status: "Active",
  }),
  suffix: row.suffix ?? "",
  noMiddleName: !row.middle_name,
  autoUsername: false,
});
const rowName = (row) => fullName({ firstName: row.first_name, middleName: row.middle_name, lastName: row.last_name, suffix: row.suffix }, { initial: true });

// What one student may not share with another in the same batch.
const sameInBatch = [
  ["username", "Same username as student"],
  ["emailName", "Same school email as student"],
  ["lrn", "Same LRN as student"],
  ["contactNumber", "Same mobile number as student"],
  ["gmail", "Same Gmail as student"],
];
function batchClash(draft, entries, skipIndex) {
  for (const [field, label] of sameInBatch) {
    const value = String(draft[field] ?? "").trim().toLowerCase();
    if (!value) continue;
    const other = entries.findIndex((entry, index) => index !== skipIndex && String(entry[field] ?? "").trim().toLowerCase() === value);
    if (other >= 0) return { field, message: `${label} ${other + 1}.` };
  }
  return null;
}

// Filling in the list and sending it. resend: the rows of a rejected batch.
export function BatchRegistration({ resend, onClose, onSent }) {
  const [entries, setEntries] = useState(() => (resend ? resend.map(rowToDraft) : loadDraft()?.entries ?? []));
  const [note, setNote] = useState(() => (resend ? "" : loadDraft()?.note ?? ""));
  // { index (null for a new student), draft, serverError }
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [removing, setRemoving] = useState(null);

  useEffect(() => saveDraft(entries, note), [entries, note]);

  const full = entries.length >= batchLimit;
  const openStudent = (index) => setEditing({ index, draft: index === null ? newStudent() : entries[index], serverError: index === null ? null : entries[index].problem ?? null });

  const keepStudent = () => {
    const clash = batchClash(editing.draft, entries, editing.index);
    if (clash) {
      setEditing((current) => ({ ...current, serverError: clash }));
      return;
    }
    const draft = { ...editing.draft };
    delete draft.problem;
    setEntries((current) => (editing.index === null ? [...current, draft] : current.map((entry, index) => (index === editing.index ? draft : entry))));
    setEditing(null);
  };

  const send = async () => {
    setSending(true);
    setError("");
    try {
      const answer = await adminRequests.requestBatch(entries, note.trim());
      setEntries([]);
      setNote("");
      saveDraft([], "");
      onSent(answer.message);
    } catch (problem) {
      const problems = problem?.response?.data?.problems ?? [];
      if (problems.length) {
        setEntries((current) => current.map((entry, index) => {
          const found = problems.find((item) => item.index === index);
          return found ? { ...entry, problem: { field: found.field, message: found.message } } : entry;
        }));
      }
      setError(apiErrorMessage(problem, "Failed to send the batch."));
    } finally {
      setSending(false);
    }
  };

  if (editing) {
    return (
      <AccountForm
        draft={editing.draft}
        setDraft={(update) => setEditing((current) => ({ ...current, draft: typeof update === "function" ? update(current.draft) : update }))}
        serverError={editing.serverError}
        onSave={keepStudent}
        onClose={() => setEditing(null)}
        batch={{
          title: editing.index === null ? `Student ${entries.length + 1} of up to ${batchLimit}` : `Student ${editing.index + 1}: ${studentName(editing.draft) || "edit"}`,
          saveLabel: editing.index === null ? "Add to batch" : "Save student",
        }}
      />
    );
  }

  const withProblems = entries.filter((entry) => entry.problem).length;
  return (
    <AdminModal
      wide
      eyebrow="Accounts and access"
      title="Batch registration"
      onClose={onClose}
      footer={
        <>
          {error && <p role="alert" className="mr-auto self-center text-sm font-semibold text-school-red">{error}</p>}
          <button type="button" onClick={onClose} className={adminSecondaryButton}>Close</button>
          <button type="button" onClick={send} disabled={sending || !entries.length || withProblems > 0} className={adminPrimaryButton}>
            {sending ? "Sending..." : `Send ${plural(entries.length, "student")} to the Super Admin`}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm leading-6 text-stone-600">
          Fill in the account form for each student, up to {batchLimit}. No account is made until the Super Admin approves the batch.
          Each temporary password is the last name + LRN, changed at first login. The list stays on this computer until you send it.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-stone-800">
            {entries.length} / {batchLimit} students
            {withProblems > 0 && <span className="ml-2 text-school-red">· {plural(withProblems, "student")} {withProblems === 1 ? "needs" : "need"} fixing</span>}
          </p>
          <button type="button" onClick={() => openStudent(null)} disabled={full} className={adminPrimaryButton}>
            <span className="flex items-center gap-2"><UserPlus className="h-4 w-4" />{full ? `Maximum ${batchLimit} students` : "Add student"}</span>
          </button>
        </div>

        {entries.length ? (
          <ol className="divide-y divide-stone-100 rounded-2xl border border-stone-200">
            {entries.map((entry, index) => (
              <li key={`${entry.lrn}-${index}`} className={`grid grid-cols-[2rem_1fr_auto] items-start gap-3 px-4 py-3 ${entry.problem ? "bg-red-50/60" : ""}`}>
                <span className="pt-0.5 text-sm font-semibold text-stone-400">{index + 1}.</span>
                <span className="min-w-0">
                  <b className="block truncate text-sm font-semibold text-stone-800">{studentName(entry)}</b>
                  <span className="block truncate text-xs text-stone-500">LRN {entry.lrn} · {entry.username} · password <span className="font-mono">{personalTemporaryPassword(entry.lastName, entry.lrn)}</span></span>
                  {entry.problem && <span role="alert" className="mt-1 block text-xs font-semibold text-school-red">{entry.problem.message}</span>}
                </span>
                <span className="flex gap-1.5">
                  <button type="button" onClick={() => openStudent(index)} className="grid h-9 w-9 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-amber-50 hover:text-school-red" aria-label={`Edit ${studentName(entry)}`}><Pencil className="h-4 w-4" /></button>
                  <button type="button" onClick={() => setRemoving(index)} className="grid h-9 w-9 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-red-50 hover:text-school-red" aria-label={`Remove ${studentName(entry)}`}><Trash2 className="h-4 w-4" /></button>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-2xl border border-dashed border-stone-300 px-4 py-8 text-center text-sm text-stone-500">No students yet. Press <b>Add student</b> to fill in the first one.</p>
        )}

        <label className="block text-sm font-semibold text-stone-700">
          Note for the Super Admin <span className="font-normal text-stone-500">(optional)</span>
          <input maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} placeholder="e.g. Grade 11 STEM, EDISON" className={`mt-1 ${adminFieldClass}`} />
        </label>
      </div>
      <ConfirmDialog
        open={removing !== null}
        title="Remove this student from the batch?"
        message={removing !== null ? `${studentName(entries[removing])} will be taken off the list.` : ""}
        confirmLabel="Remove"
        variant="danger"
        onCancel={() => setRemoving(null)}
        onConfirm={() => { setEntries((current) => current.filter((_, index) => index !== removing)); setRemoving(null); }}
      />
    </AdminModal>
  );
}

// The handout of the accounts made, sealed and locked like the Import from
// Excel list: something to read out and then delete.
async function downloadBatchList(batch) {
  const bytes = new Uint8Array(await (await fetch(schoolSeal)).arrayBuffer());
  const madeOn = String(batch.decided_at ?? new Date().toISOString()).slice(0, 10);
  const created = (batch.rows ?? []).filter((row) => row.created)
    .sort((a, b) => `${a.last_name} ${a.first_name}`.localeCompare(`${b.last_name} ${b.first_name}`));
  const sheet = [
    ["", "", "San Rafael Technological and Vocational High School"],
    ["", "", "TraiSki new accounts (batch registration)"],
    ["", "", `Approved ${madeOn} · ${plural(created.length, "account")}`],
    [],
    ["", "", "Give each student their username and temporary password. They choose their own password at first login."],
    ["", "", "Keep this file safe and delete it once the passwords have been handed out."],
    [],
    ["Last name", "First name", "LRN", "Username", "Email", "Temporary password"],
    ...created.map((row) => [row.last_name, row.first_name, row.lrn, row.username, row.email, personalTemporaryPassword(row.last_name, row.lrn)]),
  ];
  saveBlob(
    buildXlsx("Accounts", sheet, {
      titleRows: [0],
      boldRows: [1, 7],
      widths: [18, 18, 18, 24, 32, 22],
      freezeRows: 8,
      protect: true,
      editable: false,
      image: { bytes, size: 685800, watermark: { col: 2, row: 10, size: 2743200, alpha: 14000 } },
    }),
    `TraiSki batch registration ${madeOn}.xlsx`,
  );
}

// One batch's students: for the Super Admin's review, or the result.
function BatchStudents({ batch }) {
  const decided = batch.status === "approved";
  return (
    <div className="overflow-x-auto rounded-2xl border border-stone-200">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wider text-stone-400">
          <tr><th className="px-3 py-2">#</th><th className="px-3 py-2">Student</th><th className="px-3 py-2">Birthdate · Sex</th><th className="px-3 py-2">Contact</th><th className="px-3 py-2">Username</th><th className="px-3 py-2">Temporary password</th>{decided && <th className="px-3 py-2">Result</th>}</tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {(batch.rows ?? []).map((row, index) => (
            <tr key={`${row.lrn}-${index}`} className="align-top">
              <td className="px-3 py-2 text-stone-400">{index + 1}</td>
              <td className="px-3 py-2"><b className="block font-semibold text-stone-800">{rowName(row)}</b><span className="text-xs text-stone-500">LRN {row.lrn}</span></td>
              <td className="px-3 py-2 text-stone-600">{row.birthdate} · {row.sex === "female" ? "Female" : "Male"}</td>
              <td className="px-3 py-2 text-stone-600">{formatMobile(row.contact_number)}<span className="block text-xs text-stone-500">Guardian: {row.guardian_name} {row.guardian_contact ? `· ${formatMobile(row.guardian_contact)}` : ""}</span></td>
              <td className="px-3 py-2 text-stone-700">{row.username}</td>
              <td className="px-3 py-2 font-mono text-stone-800">{decided && !row.created ? "-" : personalTemporaryPassword(row.last_name, row.lrn)}</td>
              {decided && <td className="px-3 py-2">{row.created ? <span className="font-semibold text-emerald-700">Created</span> : <span className="text-xs font-semibold text-school-red">Skipped: {row.problem}</span>}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// User Management: the batches waiting (the Super Admin approves or rejects
// them here) and the last ones decided. refreshKey: changes after a send.
export function BatchRequests({ store, refreshKey, onResend }) {
  const owner = savedUserIsOwner();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(null);
  // A decided batch to take off the list ("Close").
  const [closing, setClosing] = useState(null);

  const load = useCallback(() => adminRequests.batches().then(setData, (problem) => setError(apiErrorMessage(problem, "Failed to load the batch registrations."))), []);
  useEffect(() => { load(); }, [load, refreshKey]);
  // A batch sent or decided by someone else shows up without reloading.
  useVisibleInterval(useCallback(() => adminRequests.batches().then(setData, () => {}), []), 60_000);

  const decide = async (kind) => {
    setError("");
    try {
      const answer = kind === "approve" ? await store.actions.approveBatch(open.id) : await adminRequests.rejectBatch(open.id, note.trim());
      setNotice(answer?.message ?? "Saved.");
      setOpen(null);
      setNote("");
      await load();
    } catch (problem) {
      setError(problem instanceof Error && !problem.response ? problem.message : apiErrorMessage(problem, "Failed to save the decision."));
    } finally {
      setConfirming(null);
    }
  };

  // Off the list for good; the section goes away once nothing is left in it.
  const closeBatch = async () => {
    setError("");
    try {
      await adminRequests.closeBatch(closing.id);
      await load();
    } catch (problem) {
      setError(apiErrorMessage(problem, "Failed to close the batch."));
    } finally {
      setClosing(null);
    }
  };

  if (!data) return error ? <FeedbackBanner type="error" onDismiss={() => setError("")}>{error}</FeedbackBanner> : null;
  const recent = data.decided.slice(0, 3);
  if (!data.pending.length && !recent.length && !notice) return null;

  return (
    <section className="rounded-2xl border border-stone-200 bg-white shadow-sm" aria-label="Batch registrations">
      <header className="flex items-center gap-3 border-b border-stone-100 px-5 py-4">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-red-50 text-school-red"><UsersRound className="h-5 w-5" /></span>
        <div>
          <h2 className="font-semibold text-stone-900">Batch registrations</h2>
          <p className="text-xs text-stone-500">{owner ? "Admins send up to 50 students; no account is made until you approve." : "Accounts are made once the Super Admin approves."}</p>
        </div>
      </header>
      <div className="space-y-3 px-5 py-4">
        {notice && <FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner>}
        {error && <FeedbackBanner type="error" onDismiss={() => setError("")}>{error}</FeedbackBanner>}
        {data.pending.map((batch) => (
          <div key={batch.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-stone-900">{plural(batch.student_count, "student")}{batch.note ? ` · ${batch.note}` : ""}</p>
              <p className="mt-0.5 text-xs text-stone-500">Sent by {batch.requested_by} on {formatDateTime(batch.created_at)} · waiting for the Super Admin</p>
            </div>
            <button type="button" onClick={() => { setOpen(batch); setNote(""); }} className={owner ? adminPrimaryButton : adminSecondaryButton}>{owner ? "Review" : "View"}</button>
          </div>
        ))}
        {recent.length > 0 && (
          <ul className="divide-y divide-stone-100 text-sm">
            {recent.map((batch) => (
              <li key={batch.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-stone-600">
                <span>
                  <b className="text-stone-800">{batch.status === "approved" ? "Approved" : "Rejected"}</b> · {plural(batch.student_count, "student")}
                  {batch.status === "approved" ? ` · ${batch.created_count} created` : batch.decision_note ? ` · ${batch.decision_note}` : ""} · sent by {batch.requested_by}, decided by {batch.decided_by} on {formatDateTime(batch.decided_at)}
                </span>
                <span className="flex items-center gap-3">
                  {batch.status === "approved" ? (
                    <button type="button" onClick={() => setOpen(batch)} className="text-sm font-semibold text-school-red hover:underline">View list</button>
                  ) : (
                    <button type="button" onClick={() => onResend(batch.rows)} className="text-sm font-semibold text-school-red hover:underline">Fix and send again</button>
                  )}
                  <button type="button" onClick={() => setClosing(batch)} className="flex items-center gap-1 text-sm font-semibold text-stone-500 hover:text-school-red hover:underline" aria-label={`Close this ${batch.status} batch`}>
                    <X className="h-4 w-4" />Close
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {open && (
        <AdminModal
          wide
          eyebrow="Batch registration"
          title={`${plural(open.student_count, "student")} · sent by ${open.requested_by}`}
          onClose={() => setOpen(null)}
          footer={open.status === "pending" && owner ? (
            <>
              <input maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Note (optional, sent with a rejection)" aria-label="Rejection note" className={`mr-auto min-w-[14rem] flex-1 ${adminFieldClass}`} />
              <button type="button" onClick={() => setConfirming("reject")} className={adminSecondaryButton}><span className="flex items-center gap-2"><X className="h-4 w-4" />Reject</span></button>
              <button type="button" onClick={() => setConfirming("approve")} className={adminPrimaryButton}><span className="flex items-center gap-2"><Check className="h-4 w-4" />Approve and create</span></button>
            </>
          ) : open.status === "approved" ? (
            <>
              <button type="button" onClick={() => setOpen(null)} className={adminSecondaryButton}>Close</button>
              <button type="button" onClick={() => downloadBatchList(open)} className={adminPrimaryButton}><span className="flex items-center gap-2"><Download className="h-4 w-4" />Download login list</span></button>
            </>
          ) : (
            <button type="button" onClick={() => setOpen(null)} className={adminSecondaryButton}>Close</button>
          )}
        >
          {open.note && <p className="mb-3 text-sm text-stone-600">Note: {open.note}</p>}
          {open.status === "pending" && owner && <p className="mb-3 text-sm text-stone-600">Each student is checked again when you approve. Anyone who already has an account by then is skipped.</p>}
          <BatchStudents batch={open} />
        </AdminModal>
      )}
      <ConfirmDialog
        open={Boolean(confirming)}
        title={confirming === "approve" ? `Create ${plural(open?.student_count ?? 0, "student account")}?` : "Reject this batch?"}
        message={confirming === "approve" ? "Each student gets the temporary password shown (last name + LRN) and changes it at first login." : "No account is made. The admin is told in School Mail and can fix the list and send it again."}
        confirmLabel={confirming === "approve" ? "Create accounts" : "Reject"}
        processingLabel="Saving..."
        variant={confirming === "approve" ? "success" : "warning"}
        onCancel={() => setConfirming(null)}
        onConfirm={() => decide(confirming)}
      />
      <ConfirmDialog
        open={Boolean(closing)}
        title="Close this batch?"
        message={closing?.status === "approved"
          ? "It is taken off this list, and its login list can no longer be downloaded here. The accounts it made are not changed."
          : "It is taken off this list, and it can no longer be fixed and sent again from here. No account is affected."}
        confirmLabel="Close batch"
        processingLabel="Closing..."
        variant="warning"
        onCancel={() => setClosing(null)}
        onConfirm={closeBatch}
      />
    </section>
  );
}
