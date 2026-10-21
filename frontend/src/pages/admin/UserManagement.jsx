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
import { schoolDomain, suggestUsername, temporaryPassword } from "../../utils/accountHelpers";
import SignInDetails from "../../components/admin/SignInDetails";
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
  // Shown once after an account is made: the username and temporary password.
  const [signInDetails, setSignInDetails] = useState(null);
  const [resetting, setResetting] = useState(false);

  const openEditor = (user) => {
    const draft = user.dbId ? { ...user } : { ...user, password: temporaryPassword(), autoUsername: true, autoEmail: true };
    setSaveError("");
    setEditingBaseline(JSON.stringify(draft));
    setEditing(draft);
  };

  useUnsavedChanges(Boolean(editing && JSON.stringify(editing) !== editingBaseline));

  // Typing a new person's name fills in the username and email (until the
  // admin changes those fields themselves).
  const takenUsernames = store.users.map((user) => user.username);
  const changeName = (name) =>
    setEditing((current) => {
      const next = { ...current, name };
      if (current.dbId) return next;
      const { first_name, last_name } = splitName(name);
      if (current.autoUsername) next.username = suggestUsername(first_name, last_name, takenUsernames);
      if (current.autoEmail) next.email = next.username ? `${next.username}@${schoolDomain}` : "";
      return next;
    });
  const changeUsername = (username) =>
    setEditing((current) => ({
      ...current,
      username,
      autoUsername: false,
      email: current.autoEmail && !current.dbId ? (username ? `${username}@${schoolDomain}` : "") : current.email,
    }));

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
      if (!user.dbId) setSignInDetails({ name: user.name, username: user.username, password: user.password });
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
    setPasswordReset({ user, password: temporaryPassword(), forceChange: true, done: false });
  };

  const submitPasswordReset = async () => {
    const { user, password, forceChange } = passwordReset;
    setResetting(true);
    setPasswordResetError("");
    try {
      await store.actions.resetUserPassword(user.id, password, forceChange);
      setPasswordReset((current) => ({ ...current, done: true }));
    } catch (error) {
      setPasswordResetError(error.message);
    } finally {
      setResetting(false);
    }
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
            <label className="text-sm font-semibold text-stone-700 sm:col-span-2">Full name<input value={editing.name} onChange={(event) => changeName(event.target.value)} className={adminFieldClass} placeholder="e.g. Juan Dela Cruz" /></label>
            <label className="text-sm font-semibold text-stone-700 sm:col-span-2">School email<input type="email" value={editing.email} onChange={(event) => setEditing((current) => ({ ...current, email: event.target.value, autoEmail: false }))} className={adminFieldClass} /></label>
            <label className="text-sm font-semibold text-stone-700">Username<input value={editing.username ?? ""} onChange={(event) => changeUsername(event.target.value)} className={adminFieldClass} placeholder="Used to sign in" autoComplete="off" /></label>
            {!editing.dbId && <div className="text-sm font-semibold text-stone-700">Temporary password<p className="mt-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 font-mono text-stone-800">{editing.password}</p><span className="mt-1 block text-xs font-normal text-stone-500">Made by TraiSki. You can copy it after saving.</span></div>}
            <label className="text-sm font-semibold text-stone-700">Role<select value={editing.role} onChange={(event) => setEditing((current) => ({ ...current, role: event.target.value }))} className={adminFieldClass}><option>Student</option><option>Teacher</option></select></label>
            <label className="text-sm font-semibold text-stone-700">Account status<select value={editing.status} onChange={(event) => setEditing((current) => ({ ...current, status: event.target.value }))} className={adminFieldClass}><option>Active</option><option>Inactive</option></select></label>
            {editing.role === "Student" && <label className="text-sm font-semibold text-stone-700 sm:col-span-2">LRN <span className="font-normal text-stone-500">(Learner Reference Number, 12 digits)</span><input value={editing.lrn ?? ""} onChange={(event) => setEditing((current) => ({ ...current, lrn: event.target.value }))} inputMode="numeric" maxLength={14} className={adminFieldClass} placeholder="e.g. 136512090001" /></label>}
            {editing.role === "Teacher" && <label className="text-sm font-semibold text-stone-700 sm:col-span-2">Advisory section <span className="font-normal text-stone-500">(optional)</span><input value={editing.advisory ?? ""} onChange={(event) => setEditing((current) => ({ ...current, advisory: event.target.value }))} className={adminFieldClass} placeholder="e.g. STEM 11-A Adviser" /></label>}
            <p className="rounded-xl bg-stone-50 px-3 py-2.5 text-sm text-stone-600 sm:col-span-2">
              {editing.role === "Teacher" ? "Classes and subjects come from the classes this teacher is assigned to" : "Section and subjects come from the classes this student is enrolled in"} under <b className="text-stone-800">Classes &amp; Subjects</b>.
            </p>
            {editing.role === "Student" && <details className="group sm:col-span-2" open={Boolean(editing.contactNumber || editing.guardianName || editing.guardianContact || editing.address)}><summary className="cursor-pointer select-none rounded-xl bg-stone-50 px-3 py-2.5 text-sm font-semibold text-stone-700 hover:bg-amber-50">More details (optional): contact, guardian, address</summary><div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-stone-700">Contact number<input value={editing.contactNumber ?? ""} onChange={(event) => setEditing((current) => ({ ...current, contactNumber: event.target.value }))} className={adminFieldClass} placeholder="e.g. +63 917 000 0000" /></label><label className="text-sm font-semibold text-stone-700">Guardian name<input value={editing.guardianName ?? ""} onChange={(event) => setEditing((current) => ({ ...current, guardianName: event.target.value }))} className={adminFieldClass} /></label><label className="text-sm font-semibold text-stone-700">Guardian contact<input value={editing.guardianContact ?? ""} onChange={(event) => setEditing((current) => ({ ...current, guardianContact: event.target.value }))} className={adminFieldClass} /></label><label className="text-sm font-semibold text-stone-700 sm:col-span-2">Home address<textarea rows="3" value={editing.address ?? ""} onChange={(event) => setEditing((current) => ({ ...current, address: event.target.value }))} className={`${adminFieldClass} resize-none`} /></label></div></details>}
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
        <AdminModal
          eyebrow="Reset password"
          title={passwordReset.done ? `${passwordReset.user.name}'s new sign-in` : `Reset ${passwordReset.user.name}'s password`}
          onClose={() => setPasswordReset(null)}
          footer={passwordReset.done
            ? <button type="button" onClick={() => setPasswordReset(null)} className={adminPrimaryButton}>Done</button>
            : <><button type="button" onClick={() => setPasswordReset(null)} className={adminSecondaryButton}>Cancel</button><button type="button" onClick={submitPasswordReset} disabled={resetting} className={adminPrimaryButton}>{resetting ? "Resetting..." : "Reset password"}</button></>}
        >
          {passwordReset.done ? (
            <SignInDetails name={passwordReset.user.name} username={passwordReset.user.username || passwordReset.user.email} password={passwordReset.password} mustChange={passwordReset.forceChange} />
          ) : (
            <div className="space-y-4">
              <p className="text-sm leading-6 text-stone-600">
                TraiSki makes a temporary password. Their old password stops working, and devices signed in with it are signed out.
              </p>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Temporary password</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-stone-900">{passwordReset.password}</p>
                </div>
                <button type="button" onClick={() => setPasswordReset((current) => ({ ...current, password: temporaryPassword() }))} className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-semibold text-stone-600 hover:bg-amber-50 hover:text-school-red">Make another</button>
              </div>
              <label className="flex items-start gap-3 rounded-xl bg-stone-50 p-3 text-sm text-stone-600"><input type="checkbox" checked={passwordReset.forceChange} onChange={(event) => setPasswordReset((current) => ({ ...current, forceChange: event.target.checked }))} className="mt-1 h-4 w-4 accent-school-red" /><span><b className="block text-stone-800">They choose a new password at next sign-in</b>Recommended, so only they know their password.</span></label>
              {passwordResetError && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{passwordResetError}</p>}
            </div>
          )}
        </AdminModal>
      )}

      {signInDetails && (
        <AdminModal eyebrow="Account created" title={`${signInDetails.name}'s sign-in`} onClose={() => setSignInDetails(null)} footer={<button type="button" onClick={() => setSignInDetails(null)} className={adminPrimaryButton}>Done</button>}>
          <SignInDetails name={signInDetails.name} username={signInDetails.username} password={signInDetails.password} />
        </AdminModal>
      )}

      <ConfirmDialog
        open={Boolean(confirmation)}
        title={confirmation?.title}
        message={confirmation?.message}
        confirmLabel={confirmation?.confirmLabel}
        processingLabel="Updating..."
        variant={confirmation?.variant}
        onCancel={() => setConfirmation(null)}
        onConfirm={confirmation?.type === "saveUser" ? confirmUserSave : confirmStatusChange}
      />
    </div>
  );
}

export default UserManagement;
