import {
  Eye,
  FileSpreadsheet,
  KeyRound,
  Pencil,
  Power,
  ShieldCheck,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  AdminEmptyState,
  AdminModal,
  AdminPageHeader,
  AdminStatusBadge,
  AdminToolbar,
  AdminPagination,
  adminFieldClass,
  adminPrimaryButton,
  adminSecondaryButton,
} from "../../components/admin/AdminUI";
import usePaged from "../../hooks/usePaged";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import { useUnsavedChanges } from "../../contexts/unsavedChanges";
import { splitName } from "../../utils/adminApi";
import ImportAccounts from "./ImportAccounts";
import PhotoRequests from "./PhotoRequests";

const emptyUser = {
  name: "",
  email: "",
  username: "",
  password: "",
  role: "Student",
  advisory: "",
  lrn: "",
  status: "Active",
  contactNumber: "",
  address: "",
  guardianName: "",
  guardianContact: "",
};

function validateUser(user) {
  if (!splitName(user.name).first_name) return "Enter the user's first and last name.";
  if (!user.email.trim()) return "Enter the user's school email.";
  if (!user.username?.trim()) return "Enter a username for signing in.";
  if (user.role === "Student" && user.lrn?.trim() && !/^\d{12}$/.test(user.lrn.replace(/\s+/g, ""))) {
    return "The LRN must be exactly 12 digits.";
  }
  if (!user.dbId && (user.password ?? "").length < 8) {
    return "The initial password must contain at least 8 characters.";
  }
  return "";
}

function UserManagement({ store }) {
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All roles");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [passwordReset, setPasswordReset] = useState(null);
  const [passwordNotice, setPasswordNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");
  const [passwordResetError, setPasswordResetError] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [editingBaseline, setEditingBaseline] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);

  const openEditor = (user) => {
    const draft = { ...user };
    setSaveError("");
    setEditingBaseline(JSON.stringify(draft));
    setEditing(draft);
  };

  useUnsavedChanges(
    Boolean(
      (editing && JSON.stringify(editing) !== editingBaseline) ||
        passwordReset?.password ||
        passwordReset?.confirmPassword,
    ),
  );

  const visibleUsers = useMemo(() => {
    const term = query.trim().toLowerCase();
    return store.users.filter(
      (user) =>
        (!term || `${user.name} ${user.email} ${user.username} ${user.lrn} ${user.className} ${user.assignment}`.toLowerCase().includes(term)) &&
        (roleFilter === "All roles" || user.role === roleFilter) &&
        (statusFilter === "All statuses" || user.status === statusFilter),
    );
  }, [query, roleFilter, statusFilter, store.users]);

  const pager = usePaged(visibleUsers, 10, `${query}|${roleFilter}|${statusFilter}`);

  const submitUser = async (user) => {
    setSaving(true);
    setSaveError("");
    try {
      await store.actions.saveUser(user);
      setErrorNotice("");
      setPasswordNotice(`${user.name}'s account was saved.`);
      setEditing(null);
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    const problem = validateUser(editing);
    if (problem) {
      setSaveError(problem);
      return;
    }
    const currentUser = store.users.find((user) => user.id === editing.id);
    if (currentUser?.status === "Active" && editing.status === "Inactive") {
      setConfirmation({
        type: "saveUser",
        user: editing,
        title: `Deactivate ${editing.name}?`,
        message: "Saving these changes will prevent this user from accessing the portal. Existing records will be kept.",
        confirmLabel: "Save and deactivate",
        variant: "danger",
      });
      return;
    }
    await submitUser(editing);
  };

  const openPasswordReset = (user) => {
    setViewing(null);
    setPasswordNotice("");
    setPasswordResetError("");
    setPasswordReset({
      user,
      password: "",
      confirmPassword: "",
      forceChange: true,
    });
  };

  const submitPasswordReset = () => {
    if (!passwordReset.password || !passwordReset.confirmPassword) {
      setPasswordResetError("Enter and confirm the temporary password.");
      return;
    }
    if (passwordReset.password.length < 8) {
      setPasswordResetError(
        "The temporary password must contain at least 8 characters.",
      );
      return;
    }
    if (passwordReset.password !== passwordReset.confirmPassword) {
      setPasswordResetError("The temporary passwords do not match.");
      return;
    }
    setPasswordResetError("");
    setConfirmation({
      type: "password",
      user: passwordReset.user,
      title: `Reset ${passwordReset.user.name}'s password?`,
      message: passwordReset.forceChange
        ? "This will replace the current password and require the user to create a new one at the next sign-in."
        : "This will immediately replace the user's current password with the temporary password.",
      confirmLabel: "Reset password",
    });
  };

  const confirmPasswordReset = async () => {
    const { user, password, forceChange } = passwordReset;
    try {
      await store.actions.resetUserPassword(user.id, password, forceChange);
    } catch (error) {
      setPasswordResetError(error.message);
      setConfirmation(null);
      return;
    }
    setErrorNotice("");
    setPasswordNotice(
      `Password reset for ${user.name}. Sign-in account: ${user.username || user.email}. Provide the temporary password securely.`,
    );
    setPasswordReset(null);
    setConfirmation(null);
  };

  const requestStatusChange = (user) => {
    const deactivating = user.status === "Active";
    setConfirmation({
      type: "status",
      user,
      title: `${deactivating ? "Deactivate" : "Reactivate"} ${user.name}?`,
      message: deactivating
        ? "The user will no longer be able to access the portal until the account is reactivated. Existing records will be kept."
        : "The user will regain access to the portal with their current account credentials.",
      confirmLabel: deactivating ? "Deactivate account" : "Reactivate account",
      variant: deactivating ? "danger" : "success",
    });
  };

  const confirmStatusChange = async () => {
    const user = confirmation.user;
    const nextStatus = user.status === "Active" ? "Inactive" : "Active";
    try {
      await store.actions.toggleUser(user.id);
      setErrorNotice("");
      setPasswordNotice(`${user.name}'s account is now ${nextStatus.toLowerCase()}.`);
    } catch (error) {
      setPasswordNotice("");
      setErrorNotice(error.message);
    }
    setConfirmation(null);
  };

  const confirmUserSave = async () => {
    await submitUser(confirmation.user);
    setConfirmation(null);
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow="Accounts and access"
        title="User Management"
        description="Search, review, create, and maintain student and teacher accounts without permanently deleting records."
        action={<div className="flex flex-wrap gap-2"><button type="button" onClick={() => setImporting(true)} className="flex items-center gap-2 rounded-xl border border-white/40 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10"><FileSpreadsheet className="h-4 w-4" />Import from Excel</button><button type="button" onClick={() => openEditor(emptyUser)} className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-school-red shadow-sm hover:bg-amber-50"><UserPlus className="h-4 w-4" />Add account</button></div>}
      />

      {errorNotice && (
        <FeedbackBanner type="error" onDismiss={() => setErrorNotice("")}>{errorNotice}</FeedbackBanner>
      )}
      {importing && <ImportAccounts store={store} onClose={() => setImporting(false)} onDone={() => setPasswordNotice("")} />}

      {passwordNotice && (
        <FeedbackBanner onDismiss={() => setPasswordNotice("")}>
          <span className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />{passwordNotice}</span>
        </FeedbackBanner>
      )}

      <PhotoRequests store={store} />

      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <AdminToolbar query={query} onQueryChange={setQuery} placeholder="Search name, ID, email, or class">
          <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700">
            <option>All roles</option><option>Student</option><option>Teacher</option>
          </select>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700">
            <option>All statuses</option><option>Active</option><option>Inactive</option>
          </select>
        </AdminToolbar>

        <div className="hidden grid-cols-[minmax(210px,1.2fr)_120px_minmax(180px,1fr)_110px_230px] bg-stone-50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-400 xl:grid">
          <span>User</span><span>Role</span><span>Class / Assignment</span><span>Status</span><span className="text-right">Actions</span>
        </div>
        <div className="divide-y divide-stone-100">
          {pager.items.map((user) => (
            <article key={user.id} className="grid grid-cols-1 gap-3 px-4 py-4 sm:px-5 xl:grid-cols-[minmax(210px,1.2fr)_120px_minmax(180px,1fr)_110px_230px] xl:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-school-red text-xs font-semibold text-white">{user.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
                <span className="min-w-0"><b className="block truncate text-sm font-semibold text-stone-800">{user.name}</b><span className="block truncate text-xs text-stone-500">{user.username || user.id} • {user.email}</span></span>
              </div>
              <div><span className="mr-2 text-xs font-semibold text-stone-400 xl:hidden">Role</span><AdminStatusBadge value={user.role} /></div>
              <div className="text-sm text-stone-600"><span className="font-semibold text-stone-800">{user.className}</span><span className="block text-xs text-stone-400">{user.assignment}</span></div>
              <AdminStatusBadge value={user.status} />
              <div className="flex flex-wrap justify-start gap-1.5 xl:justify-end">
                <button type="button" onClick={() => setViewing(user)} className="grid h-9 w-9 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-amber-50 hover:text-school-red" aria-label={`View ${user.name}`}><Eye className="h-4 w-4" /></button>
                <button type="button" onClick={() => openEditor(user)} className="grid h-9 w-9 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-amber-50 hover:text-school-red" aria-label={`Edit ${user.name}`}><Pencil className="h-4 w-4" /></button>
                <button type="button" onClick={() => openPasswordReset(user)} className="grid h-9 w-9 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-amber-50 hover:text-school-red" aria-label={`Reset password for ${user.name}`}><KeyRound className="h-4 w-4" /></button>
                <button type="button" onClick={() => requestStatusChange(user)} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${user.status === "Active" ? "bg-red-50 text-school-red hover:bg-red-100" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}><Power className="h-4 w-4" />{user.status === "Active" ? "Deactivate" : "Reactivate"}</button>
              </div>
            </article>
          ))}
        </div>
        <AdminPagination pager={pager} noun="accounts" />
        {!visibleUsers.length && <AdminEmptyState icon={UsersRound} title={store.users.length ? "No users match these filters" : "No user accounts yet"} text={store.users.length ? "Clear the search or adjust the role and status filters." : "Add the first student or teacher account to get started."} action={!store.users.length ? <button type="button" onClick={() => openEditor(emptyUser)} className={adminPrimaryButton}>Add account</button> : undefined} />}
      </section>

      {editing && (
        <AdminModal eyebrow={editing.id ? "Edit account" : "New account"} title={editing.id ? editing.name : "Add student or teacher"} onClose={() => setEditing(null)} footer={<><button type="button" onClick={() => setEditing(null)} className={adminSecondaryButton}>Cancel</button><button type="button" onClick={save} disabled={saving || !editing.name.trim() || !editing.email.trim()} className={adminPrimaryButton}>{saving ? "Saving..." : "Save account"}</button></>}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-stone-700 sm:col-span-2">Full name<input value={editing.name} onChange={(event) => setEditing((current) => ({ ...current, name: event.target.value }))} className={adminFieldClass} /></label>
            <label className="text-sm font-semibold text-stone-700 sm:col-span-2">School email<input type="email" value={editing.email} onChange={(event) => setEditing((current) => ({ ...current, email: event.target.value }))} className={adminFieldClass} /></label>
            <label className="text-sm font-semibold text-stone-700">Username<input value={editing.username ?? ""} onChange={(event) => setEditing((current) => ({ ...current, username: event.target.value }))} className={adminFieldClass} placeholder="Used to sign in" autoComplete="off" /></label>
            {!editing.dbId && <label className="text-sm font-semibold text-stone-700">Initial password<input type="password" value={editing.password ?? ""} onChange={(event) => setEditing((current) => ({ ...current, password: event.target.value }))} className={adminFieldClass} placeholder="At least 8 characters" autoComplete="new-password" /></label>}
            <label className="text-sm font-semibold text-stone-700">Role<select value={editing.role} onChange={(event) => setEditing((current) => ({ ...current, role: event.target.value }))} className={adminFieldClass}><option>Student</option><option>Teacher</option></select></label>
            <label className="text-sm font-semibold text-stone-700">Account status<select value={editing.status} onChange={(event) => setEditing((current) => ({ ...current, status: event.target.value }))} className={adminFieldClass}><option>Active</option><option>Inactive</option></select></label>
            {editing.role === "Student" && <label className="text-sm font-semibold text-stone-700 sm:col-span-2">LRN <span className="font-normal text-stone-500">(Learner Reference Number, 12 digits)</span><input value={editing.lrn ?? ""} onChange={(event) => setEditing((current) => ({ ...current, lrn: event.target.value }))} inputMode="numeric" maxLength={14} className={adminFieldClass} placeholder="e.g. 136512090001" /></label>}
            {editing.role === "Teacher" && <label className="text-sm font-semibold text-stone-700 sm:col-span-2">Advisory section <span className="font-normal text-stone-500">(optional)</span><input value={editing.advisory ?? ""} onChange={(event) => setEditing((current) => ({ ...current, advisory: event.target.value }))} className={adminFieldClass} placeholder="e.g. STEM 11-A Adviser" /></label>}
            <p className="rounded-xl bg-stone-50 px-3 py-2.5 text-sm text-stone-600 sm:col-span-2">
              {editing.role === "Teacher" ? "Classes and subjects come from the classes this teacher is assigned to" : "Section and subjects come from the classes this student is enrolled in"} under <b className="text-stone-800">Classes &amp; Subjects</b>.
            </p>
            {editing.role === "Student" && <><label className="text-sm font-semibold text-stone-700">Contact number<input value={editing.contactNumber ?? ""} onChange={(event) => setEditing((current) => ({ ...current, contactNumber: event.target.value }))} className={adminFieldClass} placeholder="e.g. +63 917 000 0000" /></label><label className="text-sm font-semibold text-stone-700">Guardian name<input value={editing.guardianName ?? ""} onChange={(event) => setEditing((current) => ({ ...current, guardianName: event.target.value }))} className={adminFieldClass} /></label><label className="text-sm font-semibold text-stone-700">Guardian contact<input value={editing.guardianContact ?? ""} onChange={(event) => setEditing((current) => ({ ...current, guardianContact: event.target.value }))} className={adminFieldClass} /></label><label className="text-sm font-semibold text-stone-700 sm:col-span-2">Home address<textarea rows="3" value={editing.address ?? ""} onChange={(event) => setEditing((current) => ({ ...current, address: event.target.value }))} className={`${adminFieldClass} resize-none`} /></label></>}
          </div>
          {saveError && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{saveError}</p>}
        </AdminModal>
      )}

      {viewing && (
        <AdminModal eyebrow="Account profile" title={viewing.name} onClose={() => setViewing(null)} footer={<><button type="button" onClick={() => openPasswordReset(viewing)} className={adminSecondaryButton}><span className="flex items-center gap-2"><KeyRound className="h-4 w-4" />Reset password</span></button><button type="button" onClick={() => { openEditor(viewing); setViewing(null); }} className={adminPrimaryButton}>Edit account</button></>}>
          <div className="flex items-center gap-4 rounded-2xl bg-stone-50 p-4"><span className="grid h-16 w-16 place-items-center rounded-full bg-school-red text-lg font-semibold text-white">{viewing.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span><div><p className="text-lg font-semibold text-stone-900">{viewing.name}</p><p className="text-sm text-stone-500">{viewing.email}</p><div className="mt-2 flex gap-2"><AdminStatusBadge value={viewing.role} /><AdminStatusBadge value={viewing.status} /></div></div></div>
          <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">{[...(viewing.role === "Student" ? [["LRN", viewing.lrn || "Not set"]] : []), ["Username", viewing.username || "Not set"], ...(viewing.role === "Teacher"
            ? [["Classes", viewing.className], ["Subjects", viewing.assignment]]
            : [["Section", viewing.className], ["Subjects", viewing.assignment]]),["Last active", viewing.lastActive], ["Password last reset", viewing.passwordUpdatedAt || "Never"], ["Password status", viewing.mustChangePassword ? "Change required on next sign-in" : "Current"], ...(viewing.role === "Student" ? [["Contact number", viewing.contactNumber || "Not provided"], ["Guardian", viewing.guardianName || "Not provided"], ["Guardian contact", viewing.guardianContact || "Not provided"], ["Home address", viewing.address || "Not provided"]] : [])].map(([label, value]) => <div key={label} className={`rounded-xl border border-stone-200 p-4 ${label === "Home address" ? "sm:col-span-2" : ""}`}><dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">{label}</dt><dd className="mt-1 text-sm font-semibold text-stone-800">{value}</dd></div>)}</dl>
        </AdminModal>
      )}

      {passwordReset && (
        <AdminModal eyebrow="Admin security control" title={`Reset ${passwordReset.user.name}'s password`} onClose={() => setPasswordReset(null)} footer={<><button type="button" onClick={() => setPasswordReset(null)} className={adminSecondaryButton}>Cancel</button><button type="button" onClick={submitPasswordReset} className={adminPrimaryButton}>Reset and issue temporary password</button></>}>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-stone-600"><KeyRound className="mr-2 inline h-4 w-4 text-school-red" />Only an administrator can reset this password. Share the temporary password privately; it will not be shown in activity logs.</div>
          <div className="mt-4 space-y-4"><label className="block text-sm font-semibold text-stone-700">New temporary password<input type="password" value={passwordReset.password} onChange={(event) => { setPasswordResetError(""); setPasswordReset((current) => ({ ...current, password: event.target.value })); }} className={adminFieldClass} placeholder="At least 8 characters" autoComplete="new-password" /></label><label className="block text-sm font-semibold text-stone-700">Confirm password<input type="password" value={passwordReset.confirmPassword} onChange={(event) => { setPasswordResetError(""); setPasswordReset((current) => ({ ...current, confirmPassword: event.target.value })); }} className={adminFieldClass} autoComplete="new-password" /></label>{passwordResetError && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{passwordResetError}</p>}<label className="flex items-start gap-3 rounded-xl bg-stone-50 p-3 text-sm text-stone-600"><input type="checkbox" checked={passwordReset.forceChange} onChange={(event) => setPasswordReset((current) => ({ ...current, forceChange: event.target.checked }))} className="mt-1 h-4 w-4 accent-school-red" /><span><b className="block text-stone-800">Require a new password on next sign-in</b>The user must replace the temporary password after logging in.</span></label></div>
        </AdminModal>
      )}

      <ConfirmDialog
        open={Boolean(confirmation)}
        title={confirmation?.title}
        message={confirmation?.message}
        confirmLabel={confirmation?.confirmLabel}
        processingLabel={confirmation?.type === "password" ? "Resetting..." : "Updating..."}
        variant={confirmation?.variant}
        onCancel={() => setConfirmation(null)}
        onConfirm={confirmation?.type === "password" ? confirmPasswordReset : confirmation?.type === "saveUser" ? confirmUserSave : confirmStatusChange}
      />
    </div>
  );
}

export default UserManagement;
