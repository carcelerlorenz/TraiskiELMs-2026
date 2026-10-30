import {
  Eye,
  FileSpreadsheet,
  KeyRound,
  Pencil,
  Archive,
  ArchiveRestore,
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
  adminPrimaryButton,
  adminSecondaryButton,
} from "../../components/admin/AdminUI";
import usePaged from "../../hooks/usePaged";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import { useUnsavedChanges } from "../../contexts/unsavedChanges";
import { fullName, nameTemporaryPassword, schoolDomain, temporaryPassword } from "../../utils/accountHelpers";
import SignInDetails from "../../components/admin/SignInDetails";
import ImportAccounts from "./ImportAccounts";
import { BatchRegistration, BatchRequests } from "./BatchRegistration";
import IdPhotoCard from "./IdPhotoCard";
import AccountSecurityCard from "./AccountSecurityCard";
import AccountForm from "./AccountForm";
import { accountErrors, adminDisplayName, emptyAccount as emptyUser, isAdminRole, toAccountDraft } from "../../utils/accountForm";
import { formatMobile } from "../../utils/phone";
import { savedUserIsOwner } from "../../utils/savedUser";
import UserAvatar from "../../components/UserAvatar";
import { meetsPasswordRules, passwordRuleMessage } from "../../utils/passwordRules";

// Admin and Super Admin passwords are at least 12 characters.
const adminPasswordLength = (user) => (isAdminRole(user?.role) ? 12 : 10);

function UserManagement({ store, onNavigate }) {
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All roles");
  // Archived accounts are also in Records > Archived Accounts.
  const [statusFilter, setStatusFilter] = useState("Active");
  // "Authenticator not set up": students and teachers who have not linked an
  // authenticator app yet (admins and the Super Admin do not need one).
  const [securityFilter, setSecurityFilter] = useState("Any authenticator");
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [passwordReset, setPasswordReset] = useState(null);
  const [passwordNotice, setPasswordNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");
  const [passwordResetError, setPasswordResetError] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [editingBaseline, setEditingBaseline] = useState("");
  const [saveError, setSaveError] = useState("");
  // A save refused by the server for one field: { field, message }, shown under that field.
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  // Batch registration: true, or the rows of a rejected batch to fix and send again.
  const [batching, setBatching] = useState(null);
  const [batchSent, setBatchSent] = useState(0);
  // Shown once after an account is made: the username and temporary password.
  const [signInDetails, setSignInDetails] = useState(null);
  const [resetting, setResetting] = useState(false);

  const [showErrors, setShowErrors] = useState(false);
  const openEditor = (user) => {
    const draft = toAccountDraft(user.dbId ? user : { ...user, password: temporaryPassword(12), autoUsername: true });
    setSaveError("");
    setServerError(null);
    setShowErrors(false);
    setEditingBaseline(JSON.stringify(draft));
    setEditing(draft);
  };

  useUnsavedChanges(Boolean(editing && JSON.stringify(editing) !== editingBaseline));


  const visibleUsers = useMemo(() => {
    const term = query.trim().toLowerCase();
    return store.users.filter(
      (user) =>
        (!term || `${user.name} ${user.email} ${user.username} ${user.lrn} ${user.className} ${user.assignment}`.toLowerCase().includes(term)) &&
        (roleFilter === "All roles" || user.role === roleFilter) &&
        (statusFilter === "All accounts" || user.status === statusFilter) &&
        (securityFilter === "Any authenticator" || (!user.authenticatorLinked && user.role !== "Admin")),
    );
  }, [query, roleFilter, securityFilter, statusFilter, store.users]);

  const pager = usePaged(visibleUsers, 10, `${query}|${roleFilter}|${statusFilter}|${securityFilter}`);

  // "Haze Michael's account was archived." with a link to Records > Archived Accounts.
  const archivedNotice = (name) => (
    <>
      {name}&apos;s account was archived.{" "}
      {onNavigate && <button type="button" onClick={() => onNavigate("Archived Accounts")} className="font-semibold underline">View archived</button>}
    </>
  );

  const submitUser = async (user) => {
    setSaving(true);
    setSaveError("");
    setServerError(null);
    try {
      const archiving = store.users.find((item) => item.id === user.id)?.status === "Active" && user.status === "Archived";
      const saved = await store.actions.saveUser(user);
      setErrorNotice("");
      setPasswordNotice(archiving ? archivedNotice(user.name) : `${user.name}'s account was saved.`);
      setEditing(null);
      // The temporary password (a student: last name + LRN; others: the random one), shown once.
      if (!user.dbId) setSignInDetails({ name: user.name, username: user.username, email: `${user.emailName.trim()}@${schoolDomain}`, password: saved?.temporary_password ?? user.password });
    } catch (error) {
      const field = error.cause?.response?.data?.field;
      if (field) setServerError({ field, message: error.message });
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    // The form only calls this once its own checks pass; this is a last guard.
    if (Object.keys(accountErrors(editing)).length) {
      setShowErrors(true);
      return;
    }
    // Teachers and administrators get a random temporary password (students: last name + LRN).
    if (!editing.dbId && editing.role !== "Student" && !meetsPasswordRules(editing.password ?? "", adminPasswordLength(editing))) {
      setSaveError(`The temporary password is too weak. ${passwordRuleMessage}`);
      return;
    }
    // Administrators are named by their position (or username).
    const user = { ...editing, name: isAdminRole(editing.role) ? adminDisplayName(editing) : fullName({ ...editing, middleName: editing.noMiddleName ? "" : editing.middleName }, { initial: true }) };
    // A new account: confirm the role first; it can't be changed later.
    if (!user.dbId) {
      setConfirmation({
        type: "saveUser",
        user,
        title: `Create ${user.role.toLowerCase()} account?`,
        message: user.role === "Super Admin"
          ? `${user.name} will be added as a Super Admin: full control of TraiSki, including administrator accounts and System Settings. They log in through the System owner login. The role can't be changed later.`
          : `${user.name} will be added as ${user.role === "Admin" ? "an" : "a"} ${user.role}. The role can't be changed later.`,
        confirmLabel: "Create account",
        variant: "warning",
      });
      return;
    }
    const currentUser = store.users.find((item) => item.id === user.id);
    if (currentUser?.status === "Active" && user.status === "Archived") {
      setConfirmation({
        type: "saveUser",
        user,
        title: `Archive ${user.name}'s account?`,
        message: "This user can't log in until the account is restored. Records are kept.",
        confirmLabel: "Archive",
        variant: "danger",
      });
      return;
    }
    await submitUser(user);
  };

  const openPasswordReset = (user) => {
    setViewing(null);
    setPasswordNotice("");
    setPasswordResetError("");
    // Their own name, as the server will work it out: "Maria.Santos".
    setPasswordReset({
      user,
      password: nameTemporaryPassword(user.firstName, user.lastName, user.lrn || user.employeeId || ""),
      fromName: true,
      forceChange: true,
      done: false,
    });
  };

  const submitPasswordReset = async () => {
    const { user, password, forceChange, fromName } = passwordReset;
    setResetting(true);
    setPasswordResetError("");
    try {
      await store.actions.resetUserPassword(user.id, password, fromName || forceChange, fromName);
      setPasswordReset((current) => ({ ...current, done: true }));
    } catch (error) {
      setPasswordResetError(error.message);
    } finally {
      setResetting(false);
    }
  };

  const requestStatusChange = (user) => {
    const archiving = user.status === "Active";
    setConfirmation({
      type: "status",
      user,
      title: `${archiving ? "Archive" : "Restore"} ${user.name}'s account?`,
      message: archiving
        ? "This user can't log in until the account is restored. Records are kept."
        : "This user can log in again.",
      confirmLabel: archiving ? "Archive" : "Restore",
      variant: archiving ? "danger" : "success",
    });
  };

  const confirmStatusChange = async () => {
    const user = confirmation.user;
    const archiving = user.status === "Active";
    try {
      await store.actions.toggleUser(user.id);
      setErrorNotice("");
      setPasswordNotice(archiving ? archivedNotice(user.name) : `${user.name}'s account was restored.`);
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
        description={savedUserIsOwner() ? "Search, review, create, and archive student, teacher and administrator accounts. Archived accounts can be restored." : "Search, review, create, and archive student and teacher accounts. Archived accounts can be restored."}
        action={<div className="flex flex-wrap gap-2"><button type="button" onClick={() => setImporting(true)} className="flex items-center gap-2 rounded-xl border border-white/40 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10"><FileSpreadsheet className="h-4 w-4" />Import from Excel</button><button type="button" onClick={() => setBatching(true)} className="flex items-center gap-2 rounded-xl border border-white/40 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10"><UsersRound className="h-4 w-4" />Batch registration</button><button type="button" onClick={() => openEditor(emptyUser)} className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-school-red shadow-sm hover:bg-amber-50"><UserPlus className="h-4 w-4" />Add account</button></div>}
      />

      {errorNotice && (
        <FeedbackBanner type="error" onDismiss={() => setErrorNotice("")}>{errorNotice}</FeedbackBanner>
      )}
      {importing && <ImportAccounts store={store} onClose={() => setImporting(false)} onDone={() => setPasswordNotice("")} />}
      {batching && (
        <BatchRegistration
          resend={Array.isArray(batching) ? batching : null}
          onClose={() => setBatching(null)}
          onSent={(message) => { setBatching(null); setErrorNotice(""); setPasswordNotice(message); setBatchSent((count) => count + 1); }}
        />
      )}
      <BatchRequests store={store} refreshKey={batchSent} onResend={(rows) => setBatching(rows)} />

      {passwordNotice && (
        <FeedbackBanner onDismiss={() => setPasswordNotice("")}>
          <span className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />{passwordNotice}</span>
        </FeedbackBanner>
      )}


      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <AdminToolbar query={query} onQueryChange={setQuery} placeholder="Search name, ID, email, or class">
          <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700">
            <option>All roles</option><option>Student</option><option>Teacher</option><option>Admin</option>
          </select>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Status" className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700">
            <option>All accounts</option><option>Active</option><option>Archived</option>
          </select>
          <select value={securityFilter} onChange={(event) => setSecurityFilter(event.target.value)} aria-label="Authenticator" className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700">
            <option>Any authenticator</option><option>Authenticator not set up</option>
          </select>
        </AdminToolbar>

        <div className="hidden grid-cols-[minmax(210px,1.2fr)_120px_minmax(180px,1fr)_110px_230px] bg-stone-50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-400 xl:grid">
          <span>User</span><span>Role</span><span>Class / Assignment</span><span>Status</span><span className="text-right">Actions</span>
        </div>
        <div className="divide-y divide-stone-100">
          {pager.items.map((user) => (
            <article key={user.id} className="grid grid-cols-1 gap-3 px-4 py-4 sm:px-5 xl:grid-cols-[minmax(210px,1.2fr)_120px_minmax(180px,1fr)_110px_230px] xl:items-center">
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar userId={user.dbId} name={user.name} className="h-10 w-10 bg-school-red text-xs font-semibold text-white" />
                <span className="min-w-0"><b className="block truncate text-sm font-semibold text-stone-800">{user.name}</b><span className="block truncate text-xs text-stone-500">{user.username || user.id} • {user.email}</span></span>
              </div>
              <div><span className="mr-2 text-xs font-semibold text-stone-400 xl:hidden">Role</span><AdminStatusBadge value={user.role} />{user.isOwner && <span className="ml-1"><AdminStatusBadge value="Super Admin" /></span>}</div>
              <div className="text-sm text-stone-600"><span className="font-semibold text-stone-800">{user.className}</span><span className="block text-xs text-stone-400">{user.assignment}</span></div>
              <span className="flex flex-wrap gap-1"><AdminStatusBadge value={user.status} />{user.lockedUntil && new Date(user.lockedUntil) > new Date() && <AdminStatusBadge value="Locked" />}</span>
              {user.role === "Admin" && !savedUserIsOwner() ? (
                <p className="text-xs text-stone-400 xl:text-right">Managed by the school</p>
              ) : (
                <div className="flex flex-wrap justify-start gap-1.5 xl:justify-end">
                  <button type="button" onClick={() => setViewing(user)} className="grid h-9 w-9 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-amber-50 hover:text-school-red" aria-label={`View ${user.name}`}><Eye className="h-4 w-4" /></button>
                  <button type="button" onClick={() => openEditor(user)} className="grid h-9 w-9 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-amber-50 hover:text-school-red" aria-label={`Edit ${user.name}`}><Pencil className="h-4 w-4" /></button>
                  <button type="button" onClick={() => openPasswordReset(user)} className="grid h-9 w-9 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-amber-50 hover:text-school-red" aria-label={`Reset password for ${user.name}`}><KeyRound className="h-4 w-4" /></button>
                  <button type="button" onClick={() => requestStatusChange(user)} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${user.status === "Active" ? "bg-red-50 text-school-red hover:bg-red-100" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}>{user.status === "Active" ? <><Archive className="h-4 w-4" />Archive</> : <><ArchiveRestore className="h-4 w-4" />Restore</>}</button>
              </div>
              )}
            </article>
          ))}
        </div>
        <AdminPagination pager={pager} noun="accounts" />
        {!visibleUsers.length && <AdminEmptyState icon={UsersRound} title={store.users.length ? "No users match these filters" : "No user accounts yet"} text={store.users.length ? "Clear the search or adjust the role and status filters." : "Add the first student or teacher account to get started."} action={!store.users.length ? <button type="button" onClick={() => openEditor(emptyUser)} className={adminPrimaryButton}>Add account</button> : undefined} />}
      </section>

      {editing && (
        <AccountForm
          draft={editing}
          setDraft={setEditing}
          showErrors={showErrors}
          saving={saving}
          saveError={saveError}
          serverError={serverError}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}

      {viewing && (
        <AdminModal eyebrow="Account profile" title={viewing.name} onClose={() => setViewing(null)} footer={<><button type="button" onClick={() => openPasswordReset(viewing)} className={adminSecondaryButton}><span className="flex items-center gap-2"><KeyRound className="h-4 w-4" />Reset password</span></button><button type="button" onClick={() => { openEditor(viewing); setViewing(null); }} className={adminPrimaryButton}>Edit account</button></>}>
          <IdPhotoCard key={viewing.dbId} user={viewing} /><AccountSecurityCard user={store.users.find((item) => item.id === viewing.id) ?? viewing} store={store} /><div className="mt-5 flex items-center gap-4 rounded-2xl bg-stone-50 p-4"><span className="grid h-16 w-16 place-items-center rounded-full bg-school-red text-lg font-semibold text-white">{viewing.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span><div><p className="text-lg font-semibold text-stone-900">{viewing.name}</p><p className="text-sm text-stone-500">{viewing.email}</p><div className="mt-2 flex gap-2"><AdminStatusBadge value={viewing.role} /><AdminStatusBadge value={viewing.status} /></div></div></div>
          <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">{[...(viewing.role === "Student" ? [["LRN", viewing.lrn || "Not set"]] : []), ["Username", viewing.username || "Not set"], ...(viewing.role === "Teacher"
            ? [["Classes", viewing.className], ["Subjects", viewing.assignment]]
            : viewing.role === "Admin"
              ? [["Position", viewing.position || "Not set"]]
              : [["Section", viewing.className], ["Subjects", viewing.assignment]]),...(viewing.lastActive ? [["Last login", viewing.lastActive]] : []), ["Password last reset", viewing.passwordUpdatedAt || "Never"], ["Password status", viewing.mustChangePassword ? "Change required on next login" : "Current"], ["Contact number", viewing.contactNumber ? formatMobile(viewing.contactNumber) : "Not provided"], ...(viewing.role === "Student" ? [["Guardian", viewing.guardianName || "Not provided"], ["Guardian contact", viewing.guardianContact ? formatMobile(viewing.guardianContact) : "Not provided"], ["Home address", viewing.address || "Not provided"]] : [])].map(([label, value]) => <div key={label} className={`rounded-xl border border-stone-200 p-4 ${label === "Home address" ? "sm:col-span-2" : ""}`}><dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">{label}</dt><dd className="mt-1 text-sm font-semibold text-stone-800">{value}</dd></div>)}</dl>
        </AdminModal>
      )}

      {passwordReset && (
        <AdminModal
          eyebrow="Reset password"
          title={passwordReset.done ? `${passwordReset.user.name}'s new login` : `Reset ${passwordReset.user.name}'s password`}
          onClose={() => setPasswordReset(null)}
          footer={passwordReset.done
            ? <button type="button" onClick={() => setPasswordReset(null)} className={adminPrimaryButton}>Done</button>
            : <><button type="button" onClick={() => setPasswordReset(null)} className={adminSecondaryButton}>Cancel</button><button type="button" onClick={submitPasswordReset} disabled={resetting} className={adminPrimaryButton}>{resetting ? "Resetting..." : "Reset password"}</button></>}
        >
          {passwordReset.done ? (
            <SignInDetails username={passwordReset.user.username || passwordReset.user.email} email={passwordReset.user.email} password={passwordReset.password} mustChange={passwordReset.forceChange} />
          ) : (
            <div className="space-y-4">
              <p className="text-sm leading-6 text-stone-600">
                TraiSki makes a temporary password. Their old password stops working, and devices logged in with it are logged out.
              </p>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Temporary password</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-stone-900">{passwordReset.password}</p>
                </div>
                {/* A random one instead, for an account that should not have a
                    password anyone could guess. */}
                <button type="button" onClick={() => setPasswordReset((current) => ({ ...current, password: temporaryPassword(adminPasswordLength(current.user)), fromName: false }))} className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-semibold text-stone-600 hover:bg-amber-50 hover:text-school-red">{passwordReset.fromName ? "Use a random one" : "Make another"}</button>
              </div>
              {/* A password made from someone's name is easy to guess, so
                  changing it at the next login is not optional. */}
              <label className="flex items-start gap-3 rounded-xl bg-stone-50 p-3 text-sm text-stone-600"><input type="checkbox" checked={passwordReset.fromName || passwordReset.forceChange} disabled={passwordReset.fromName} onChange={(event) => setPasswordReset((current) => ({ ...current, forceChange: event.target.checked }))} className="mt-1 h-4 w-4 accent-school-red disabled:opacity-60" /><span><b className="block text-stone-800">They choose a new password at next login</b>{passwordReset.fromName ? "Always on for a password made from their name: anyone who knows it could guess this one." : "Recommended, so only they know their password."}</span></label>
              {passwordResetError && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{passwordResetError}</p>}
            </div>
          )}
        </AdminModal>
      )}

      {signInDetails && (
        <AdminModal eyebrow="Account created" title={`${signInDetails.name}'s login`} onClose={() => setSignInDetails(null)} footer={<button type="button" onClick={() => setSignInDetails(null)} className={adminPrimaryButton}>Done</button>}>
          <SignInDetails username={signInDetails.username} email={signInDetails.email} password={signInDetails.password} />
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
