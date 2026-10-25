import { GraduationCap, Presentation, ShieldCheck } from "lucide-react";
import { savedUserIsOwner } from "../../utils/savedUser";
import { AdminModal, adminFieldClass, adminPrimaryButton, adminSecondaryButton } from "../../components/admin/AdminUI";
import { schoolDomain, suggestUsername } from "../../utils/accountHelpers";
import { accountErrors, notNameCharacters } from "../../utils/accountForm";
import { localMobile } from "../../utils/phone";

function Field({ label, hint, error, children, className = "" }) {
  return (
    <label className={`block text-sm font-semibold text-stone-700 ${className}`}>
      {label}
      {hint && <span className="ml-1 font-normal text-stone-500">{hint}</span>}
      {children}
      {error && <span className="mt-1 block text-xs font-semibold text-school-red">{error}</span>}
    </label>
  );
}

// +63 is fixed; the admin types the 10 digits after it.
function PhoneInput({ id, value, onChange, invalid }) {
  return (
    <span className={`mt-1.5 flex overflow-hidden rounded-xl border bg-white focus-within:border-school-red ${invalid ? "border-school-red" : "border-stone-200"}`}>
      <span className="grid place-items-center border-r border-stone-200 bg-stone-50 px-3 text-sm font-semibold text-stone-600">+63</span>
      <input maxLength={20}
        id={id}
        value={value}
        onChange={(event) => onChange(localMobile(event.target.value))}
        inputMode="numeric"
        autoComplete="off"
        placeholder="917 123 4567"
        className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-stone-900 outline-none"
      />
    </span>
  );
}

export default function AccountForm({ draft, setDraft, takenUsernames, showErrors, saving, saveError, onSave, onClose }) {
  const isNew = !draft.dbId;
  const errors = showErrors ? accountErrors(draft) : {};
  const set = (changes) => setDraft((current) => ({ ...current, ...changes }));

  // Typing a new person's name fills in the username and email until the
  // admin changes the username themselves.
  const changeName = (key, raw) =>
    setDraft((current) => {
      const value = raw.replace(notNameCharacters, "");
      const next = { ...current, [key]: value, [`${key}Stripped`]: value !== raw };
      if (isNew && current.autoUsername) {
        next.username = suggestUsername(next.firstName, next.lastName, takenUsernames);
        next.emailName = next.username;
      }
      return next;
    });
  const changeUsername = (username) =>
    set({ username, autoUsername: false, ...(isNew ? { emailName: username } : {}) });

  const nameInput = (key, label, placeholder) => (
    <Field label={label} error={errors[key] || (draft[`${key}Stripped`] ? "Numbers and symbols are not allowed in names." : "")}>
      <input maxLength={50} value={draft[key]} onChange={(event) => changeName(key, event.target.value)} maxLength={100} placeholder={placeholder} className={adminFieldClass} autoComplete="off" />
    </Field>
  );

  return (
    <AdminModal
      eyebrow={isNew ? "New account" : "Edit account"}
      title={isNew ? "Add a student or teacher" : `${draft.firstName} ${draft.lastName}`.trim() || "Edit account"}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button>
          <button type="button" onClick={onSave} disabled={saving} className={adminPrimaryButton}>{saving ? "Saving..." : isNew ? "Create account" : "Save changes"}</button>
        </>
      }
    >
      <div className="space-y-6">
        <section>
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">1. Who is this?</p>
          <div className="mt-2 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Role">
            {[["Student", GraduationCap], ["Teacher", Presentation], ...(savedUserIsOwner() ? [["Admin", ShieldCheck]] : [])].map(([role, Icon]) => (
              <button
                key={role}
                type="button"
                role="radio"
                aria-checked={draft.role === role}
                onClick={() => set({ role })}
                className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-sm font-semibold transition ${draft.role === role ? "border-school-red bg-red-50 text-school-red" : "border-stone-200 text-stone-600 hover:bg-amber-50"}`}
              >
                <Icon className="h-5 w-5" /> {role}
              </button>
            ))}
          </div>
        </section>

        <section>
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">2. Name</p>
          <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {nameInput("firstName", "First name", "e.g. Juan")}
            {nameInput("lastName", "Last name", "e.g. Dela Cruz")}
          </div>
          <p className="mt-1.5 text-xs text-stone-500">Letters only, as written on school records. Two-word names are fine (Ma. Clara, Dela Cruz).</p>
          {draft.role === "Student" ? (
            <Field label="LRN" hint="(optional, 12 digits)" error={errors.lrn} className="mt-4">
              <input maxLength={12} value={draft.lrn} onChange={(event) => set({ lrn: event.target.value.replace(/\D/g, "").slice(0, 12) })} inputMode="numeric" placeholder="e.g. 136512090001" className={adminFieldClass} autoComplete="off" />
            </Field>
          ) : (
            <Field label="Advisory section" hint="(optional)" className="mt-4">
              <input maxLength={60} value={draft.advisory ?? ""} onChange={(event) => set({ advisory: event.target.value })} maxLength={100} placeholder="e.g. STEM 11-A Adviser" className={adminFieldClass} />
            </Field>
          )}
        </section>

        <section className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">3. Sign-in details</p>
          <p className="mt-1 text-xs text-stone-500">{isNew ? "Filled in from the name. Change them only if needed." : "What this person types to log in."}</p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Username" error={errors.username}>
              <input maxLength={30} value={draft.username} onChange={(event) => changeUsername(event.target.value.replace(/\s/g, ""))} className={adminFieldClass} autoComplete="off" />
            </Field>
            <Field label="School email" error={errors.emailName} className="sm:col-span-2">
              <span className={`mt-1.5 flex overflow-hidden rounded-xl border bg-white focus-within:border-school-red ${errors.emailName ? "border-school-red" : "border-stone-200"}`}>
                <input maxLength={30} value={draft.emailName} onChange={(event) => set({ emailName: event.target.value.replace(/[\s@]/g, "") })} className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-stone-900 outline-none" autoComplete="off" />
                <span className="grid place-items-center border-l border-stone-200 bg-stone-50 px-3 text-sm text-stone-500">@{schoolDomain}</span>
              </span>
            </Field>
            {draft.oldEmail && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 sm:col-span-2">This account used <b>{draft.oldEmail}</b>. Saving changes it to the school email above.</p>}
            {isNew ? (
              <div className="text-sm font-semibold text-stone-700 sm:col-span-2">
                Temporary password
                <p className="mt-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2.5 font-mono text-stone-800">{draft.password}</p>
                <span className="mt-1 block text-xs font-normal text-stone-500">Made by TraiSki. You can copy it after saving; they choose their own password at first sign-in.</span>
              </div>
            ) : (
              <Field label="Account status">
                <select value={draft.status} onChange={(event) => set({ status: event.target.value })} className={adminFieldClass}><option>Active</option><option>Inactive</option></select>
              </Field>
            )}
          </div>
        </section>

        {/* The school needs a way to reach every student (and their guardian) and teacher. */}
        <section className="rounded-2xl border border-stone-200 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">4. Contact details</p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Mobile number" error={errors.contactNumber}>
              <PhoneInput id="account-contact" value={draft.contactNumber} onChange={(contactNumber) => set({ contactNumber })} invalid={Boolean(errors.contactNumber)} />
            </Field>
            <Field label="Email for login codes" hint="Optional. A real inbox (e.g. Gmail); without it, codes go by text." error={errors.codeEmail}>
              <input type="email" maxLength={100} value={draft.codeEmail} onChange={(event) => set({ codeEmail: event.target.value })} placeholder="e.g. juan.delacruz@gmail.com" className={adminFieldClass} />
            </Field>
            {draft.role === "Student" && (
              <>
                <Field label="Guardian's name" error={errors.guardianName || (draft.guardianNameStripped ? "Numbers and symbols are not allowed in names." : "")}>
                  <input maxLength={100} value={draft.guardianName} onChange={(event) => { const raw = event.target.value; const value = raw.replace(notNameCharacters, ""); set({ guardianName: value, guardianNameStripped: value !== raw }); }} placeholder="e.g. Maria Dela Cruz" className={adminFieldClass} />
                </Field>
                <Field label="Guardian's mobile number" error={errors.guardianContact}>
                  <PhoneInput id="account-guardian-contact" value={draft.guardianContact} onChange={(guardianContact) => set({ guardianContact })} invalid={Boolean(errors.guardianContact)} />
                </Field>
                <Field label="Home address" error={errors.address} className="sm:col-span-2">
                  <textarea maxLength={200} rows="2" value={draft.address} onChange={(event) => set({ address: event.target.value })} placeholder="e.g. 123 Rizal St., Brgy. San Rafael" className={`${adminFieldClass} resize-none`} />
                </Field>
              </>
            )}
          </div>
        </section>

        <p className="rounded-xl bg-stone-50 px-3 py-2.5 text-xs text-stone-600">
          {draft.role === "Teacher" ? "Classes and subjects come from the classes this teacher is assigned to" : "Section and subjects come from the classes this student is enrolled in"} under <b className="text-stone-800">Classes &amp; Subjects</b>.
        </p>
        {saveError && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{saveError}</p>}
      </div>
    </AdminModal>
  );
}
