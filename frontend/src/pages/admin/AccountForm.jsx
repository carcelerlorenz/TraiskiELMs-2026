import { useEffect, useRef, useState } from "react";
import { Crown, GraduationCap, Presentation, ShieldCheck } from "lucide-react";
import { savedUserIsOwner } from "../../utils/savedUser";
import { AdminFieldGroup, AdminModal, adminFieldClass, adminGroupInputClass, adminPrimaryButton, adminSecondaryButton } from "../../components/admin/AdminUI";
import { ageFrom, schoolDomain, suffixOptions, suggestUsername } from "../../utils/accountHelpers";
import { accountErrors, accountFieldOrder, adminDisplayName, isAdminRole, nameCharactersOnly, personalTemporaryPassword, tidyName } from "../../utils/accountForm";
import { adminRequests } from "../../utils/adminApi";
import { localMobile, meetsPhoneRule } from "../../utils/phone";
import DateField from "../../components/DateField";

const invalidBorder = "!border-school-red";
// The suffix list opens on this until the admin picks one, N/A included.
const unchosen = "__select";
// Shown under a name field once it is full (the field takes no more letters).
const limitNote = (value, max) => (value.length >= max ? `Maximum ${max} characters.` : "");

// Scrolls to a field (account-<field>) in the form and puts the cursor in it.
function focusField(root, field) {
  const input = root?.querySelector(`#account-${field}`);
  input?.scrollIntoView({ block: "center", behavior: "smooth" });
  input?.focus({ preventScroll: true });
}

// A labelled field with its problem right under it. `id` is what the
// "fields need fixing" link and the first-problem focus jump to.
function Field({ id, label, hint, error, note, children, className = "" }) {
  return (
    <div className={`text-sm font-semibold text-stone-700 ${className}`}>
      <label htmlFor={id}>
        {label}
        {hint && <span className="ml-1 font-normal text-stone-500">{hint}</span>}
      </label>
      {children}
      {error ? (
        <span id={`${id}-error`} role="alert" className="mt-1 block text-xs font-semibold text-school-red">{error}</span>
      ) : note ? (
        <span className="mt-1 block text-xs font-normal text-stone-500">{note}</span>
      ) : null}
    </div>
  );
}

// +63 is fixed; the admin types the 10 digits after it.
function PhoneInput({ id, value, onChange, onBlur, invalid }) {
  return (
    <AdminFieldGroup before="+63" invalid={invalid}>
      <input maxLength={20}
        id={id}
        value={value}
        onChange={(event) => onChange(localMobile(event.target.value))}
        onBlur={onBlur}
        inputMode="numeric"
        autoComplete="off"
        placeholder="9XX XXX XXXX"
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        className={adminGroupInputClass}
      />
    </AdminFieldGroup>
  );
}

// serverError: { field, message } from the last save, shown under its field
// until that field changes.
// batch: { title, saveLabel } when filling in a student for Batch
// registration: the role is Student and the form has no role choice.
export default function AccountForm({ draft, setDraft, showErrors, saving, saveError, serverError, onSave, onClose, batch }) {
  const isNew = !draft.dbId;
  // Fields the admin has typed in or left: only those show problems, until Create is pressed.
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  // Username, school email and mobile number already used by another account (checked on the server).
  const [remote, setRemote] = useState({});
  const [checking, setChecking] = useState(false);
  const [dismissedServerError, setDismissedServerError] = useState(null);
  const formRef = useRef(null);
  // A teacher's advisory is one of the sections, by grade level; each section
  // has one adviser, so a section another teacher advises cannot be picked.
  // null while loading.
  const [advisorySections, setAdvisorySections] = useState(null);
  useEffect(() => {
    let active = true;
    adminRequests.advisorySections().then((rows) => { if (active) setAdvisorySections(rows ?? []); }, () => { if (active) setAdvisorySections([]); });
    return () => { active = false; };
  }, []);
  // An advisory typed before the list existed (not a section) stays offered
  // until it is changed; while the list loads, the saved one is just shown.
  const [savedAdvisory] = useState(() => (draft.advisory ?? "").trim());
  const sectionsLoaded = Array.isArray(advisorySections);
  const isSection = (name) => sectionsLoaded && advisorySections.some((section) => section.name === name);
  const oldAdvisory = savedAdvisory && !isSection(savedAdvisory) ? savedAdvisory : "";
  const advisoryGroups = Object.entries(
    (advisorySections ?? []).reduce((groups, section) => ({ ...groups, [section.grade_level]: [...(groups[section.grade_level] ?? []), section] }), {}),
  );

  const allErrors = { ...accountErrors(draft) };
  if (!allErrors.username && remote.username?.taken && remote.username.value === draft.username.trim().toLowerCase()) allErrors.username = "Username already exists.";
  if (!allErrors.emailName && remote.email?.taken && remote.email.value === draft.emailName.trim().toLowerCase()) allErrors.emailName = "School email already exists.";
  if (!allErrors.contactNumber && remote.contact?.taken && remote.contact.value === draft.contactNumber) allErrors.contactNumber = "Mobile number already exists.";
  if (!allErrors.gmail && remote.gmail?.taken && remote.gmail.value === (draft.gmail ?? "").trim().toLowerCase()) allErrors.gmail = "This Gmail is already used by another account.";
  if (serverError?.field && serverError !== dismissedServerError && !allErrors[serverError.field]) allErrors[serverError.field] = serverError.message;
  const showAll = submitted || showErrors;
  // Already used by another account: shown at once, even before the field is touched.
  const takenFields = ["username", "emailName", "contactNumber", "gmail"].filter((field) => /already (exists|used)/.test(allErrors[field] ?? ""));
  const errors = Object.fromEntries(Object.entries(allErrors).filter(([field]) => showAll || touched[field] || takenFields.includes(field) || field === serverError?.field));
  const problemFields = accountFieldOrder.filter((field) => allErrors[field]);

  const touch = (field) => setTouched((current) => (current[field] ? current : { ...current, [field]: true }));
  // Changing a field does not mark it touched: a problem with it shows once
  // the admin leaves it (onBlur) or presses Create. Before this, the browser
  // filling in the school email was enough to put "School email is required."
  // under an empty field the admin had not reached yet.
  const set = (changes) => {
    if (serverError && serverError.field in changes) setDismissedServerError(serverError);
    setDraft((current) => ({ ...current, ...changes }));
  };

  // Checks the username, school email and mobile number half a second after typing stops.
  const username = draft.username.trim().toLowerCase();
  const emailName = draft.emailName.trim().toLowerCase();
  const contact = meetsPhoneRule(draft.contactNumber) ? draft.contactNumber : "";
  // Only a Gmail that is spelled right is worth asking about.
  const gmail = /^[^\s@]+@gmail\.com$/.test((draft.gmail ?? "").trim().toLowerCase())
    ? (draft.gmail ?? "").trim().toLowerCase()
    : "";
  useEffect(() => {
    if (!username && !emailName && !contact && !gmail) return undefined;
    const timer = window.setTimeout(async () => {
      setChecking(true);
      try {
        const data = await adminRequests.checkAccount({
          username: username.length >= 3 ? username : undefined,
          email: emailName ? `${emailName}@${schoolDomain}` : undefined,
          contact: contact ? `+63${contact}` : undefined,
          gmail: gmail || undefined,
          exclude: draft.dbId,
        });
        setRemote({
          username: data.username && { ...data.username, value: username },
          email: data.email && { ...data.email, value: emailName },
          contact: data.contact && { ...data.contact, value: contact },
          gmail: data.gmail && { ...data.gmail, value: gmail },
        });
      } catch {
        // No answer: the server still checks on save.
      } finally {
        setChecking(false);
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [username, emailName, contact, gmail, draft.dbId]);

  // Typing a new person's name fills in the username and email until the
  // admin changes the username themselves.
  const changeName = (key, value) => {
    if (serverError?.field === key) setDismissedServerError(serverError);
    setDraft((current) => {
      const next = { ...current, [key]: value };
      if (isNew && current.autoUsername) {
        next.username = suggestUsername(next.firstName, next.lastName);
        next.emailName = next.username;
      }
      return next;
    });
  };
  const tidy = (key) => setDraft((current) => ({ ...current, [key]: tidyName(current[key]) }));
  const changeUsername = (value) => set({ username: value, autoUsername: false, ...(isNew ? { emailName: value } : {}) });


  // A problem from the server goes to its field.
  useEffect(() => {
    if (serverError?.field) focusField(formRef.current, serverError.field);
  }, [serverError]);

  const submit = () => {
    setSubmitted(true);
    setTouched(Object.fromEntries(accountFieldOrder.map((field) => [field, true])));
    if (problemFields.length) {
      focusField(formRef.current, problemFields[0]);
      return;
    }
    onSave();
  };

  const inputProps = (field) => ({
    id: `account-${field}`,
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `account-${field}-error` : undefined,
    className: `${adminFieldClass} ${errors[field] ? invalidBorder : ""}`,
    autoComplete: "off",
  });

  const nameInput = (key, label, placeholder) => (
    <Field id={`account-${key}`} label={label} error={errors[key]} note={limitNote(draft[key], 50)}>
      <input {...inputProps(key)} maxLength={50} value={draft[key]} onChange={(event) => changeName(key, nameCharactersOnly(event.target.value))} onBlur={() => { touch(key); tidy(key); }} placeholder={placeholder} />
    </Field>
  );

  const age = ageFrom(draft.birthdate);
  const today = new Date().toISOString().slice(0, 10);
  const shownProblems = submitted ? problemFields.length : 0;
  // What the new account's temporary password will be (the server makes the same).
  const personalNumber = draft.role === "Student" ? draft.lrn : draft.role === "Teacher" ? draft.employeeId : "";
  const temporaryPreview = isAdminRole(draft.role)
    ? draft.password
    : draft.lastName.trim() && personalNumber ? personalTemporaryPassword(draft.lastName, personalNumber) : "";
  // Until it can be worked out, say which fields it is waiting for rather
  // than showing a bare dash.
  const personalNumberLabel = draft.role === "Student" ? "LRN" : "employee ID";
  const temporaryWaitingFor = isAdminRole(draft.role)
    ? "Generated when the account is created."
    : !draft.lastName.trim() && !personalNumber
      ? `Fill in last name and ${personalNumberLabel}`
      : !draft.lastName.trim()
        ? "Fill in last name"
        : `Fill in ${personalNumberLabel}`;

  // Administrators: no name, birthdate or sex; a position (it names the
  // account, or the username does) and a required Gmail.
  const admin = isAdminRole(draft.role);
  // The form's parts, numbered in the order this account's form shows them.
  const sectionTitles = [
    ...(isNew && !batch ? ["Account type"] : []),
    ...(admin ? ["Position"] : ["Full name", "Personal information"]),
    "Login details",
    "Contact information",
  ];
  const heading = (label) => `${sectionTitles.indexOf(label) + 1}. ${label}`;
  const typeLabel = draft.isOwner ? "Super Admin" : draft.role;
  // The chosen advisory section, when another teacher advises it now (only
  // once it is picked: that is what replace_adviser goes with).
  const advisoryTakenBy = draft.role === "Teacher" && draft.advisory && draft.replaceAdviser
    ? (advisorySections ?? []).find((section) => section.name === draft.advisory && section.adviser_id && Number(section.adviser_id) !== Number(draft.dbId ?? 0)) ?? null
    : null;

  return (
    <AdminModal
      eyebrow={batch ? "Batch registration" : isNew ? "New account" : "Edit account"}
      title={batch ? batch.title : isNew ? "Create an account" : (admin ? adminDisplayName(draft) : `${draft.firstName} ${draft.lastName}`.trim()) || "Edit account"}
      onClose={onClose}
      footer={
        <>
          {shownProblems > 0 && (
            <button type="button" onClick={() => focusField(formRef.current, problemFields[0])} className="mr-auto self-center text-sm font-semibold text-school-red hover:underline">
              {shownProblems} {shownProblems === 1 ? "field needs" : "fields need"} fixing.
            </button>
          )}
          {saveError && !serverError?.field && <p role="alert" className="mr-auto self-center text-sm font-semibold text-school-red">{saveError}</p>}
          <button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button>
          <button type="button" onClick={submit} disabled={saving} className={adminPrimaryButton}>{saving ? "Saving..." : batch ? batch.saveLabel : isNew ? "Create account" : "Save changes"}</button>
        </>
      }
    >
      <div ref={formRef} className="space-y-6">
        {/* The role is chosen once, when the account is created. */}
        {batch ? (
          <p className="text-sm text-stone-600">
            Account type: <b className="font-semibold text-stone-900">Student</b>
          </p>
        ) : !isNew ? (
          <p className="text-sm text-stone-600">
            Account type: <b className="font-semibold text-stone-900">{typeLabel}</b>
          </p>
        ) : (
        <section>
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">{heading("Account type")}</p>
          <div className="mt-2 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Role">
            {/* Administrator accounts are the Super Admin's to make. */}
            {[["Student", GraduationCap], ["Teacher", Presentation], ...(savedUserIsOwner() ? [["Admin", ShieldCheck], ["Super Admin", Crown]] : [])].map(([role, Icon]) => (
              <button
                key={role}
                type="button"
                role="radio"
                aria-checked={draft.role === role}
                onClick={() => setDraft((current) => ({ ...current, role }))}
                className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-sm font-semibold transition ${draft.role === role ? "border-school-red bg-red-50 text-school-red" : "border-stone-200 text-stone-600 hover:bg-amber-50"}`}
              >
                <Icon className="h-5 w-5" /> {role}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-stone-500">
            The account type can&apos;t be changed later.
            {draft.role === "Super Admin" && " A Super Admin can do everything you can, including making and changing administrator accounts, and logs in through the System owner login."}
          </p>
        </section>
        )}

        {admin ? (
          <section>
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">{heading("Position")}</p>
            <Field id="account-position" label="Position" hint="(optional)" error={errors.position} note={limitNote(draft.position ?? "", 80) || "Shown as the account's name, e.g. ICT Coordinator. Without one, the username is shown."} className="mt-2">
              <input {...inputProps("position")} maxLength={80} value={draft.position ?? ""} onChange={(event) => set({ position: event.target.value })} onBlur={() => touch("position")} placeholder="e.g. ICT Coordinator" />
            </Field>
          </section>
        ) : (
        <section>
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">{heading("Full name")}</p>
          <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {nameInput("firstName", "First name", "e.g. Juan")}
            <div>
              <Field id="account-middleName" label="Middle name" error={errors.middleName} note={limitNote(draft.middleName ?? "", 50)}>
                <input
                  {...inputProps("middleName")}
                  maxLength={50}
                  value={draft.noMiddleName ? "N/A" : draft.middleName ?? ""}
                  disabled={Boolean(draft.noMiddleName)}
                  onChange={(event) => changeName("middleName", nameCharactersOnly(event.target.value))}
                  onBlur={() => { touch("middleName"); tidy("middleName"); }}
                  placeholder="e.g. Santos"
                  className={`${inputProps("middleName").className} disabled:bg-stone-100 disabled:text-stone-500`}
                />
              </Field>
              <label className="mt-2 flex items-center gap-2 text-sm font-normal text-stone-600">
                <input
                  type="checkbox"
                  checked={Boolean(draft.noMiddleName)}
                  onChange={(event) => {
                    const ticked = event.target.checked;
                    touch("middleName");
                    // Ticked: nothing is kept, and the field reads N/A.
                    setDraft((current) => ({ ...current, noMiddleName: ticked, middleName: ticked ? "" : current.middleName }));
                  }}
                  className="h-4 w-4 accent-school-red"
                />
                No middle name (N/A)
              </label>
            </div>
            {nameInput("lastName", "Last name", "e.g. Dela Cruz")}
            <Field id="account-suffix" label="Suffix" error={errors.suffix}>
              {/* "Nothing chosen yet" needs a value of its own: N/A is the
                  empty one, and two options sharing it would make N/A
                  unpickable. */}
              <select
                {...inputProps("suffix")}
                value={draft.suffix ?? unchosen}
                onChange={(event) => { touch("suffix"); set({ suffix: event.target.value }); }}
                onBlur={() => touch("suffix")}
              >
                <option value={unchosen} disabled hidden>Select suffix</option>
                <option value="">N/A</option>
                {suffixOptions.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </Field>
          </div>
          <p className="mt-1.5 text-xs text-stone-500">As written on school records. Select N/A if not applicable.</p>
          {draft.role === "Student" ? (
            <Field id="account-lrn" label="LRN" hint="(12 digits)" error={errors.lrn} className="mt-4">
              <input {...inputProps("lrn")} maxLength={12} value={draft.lrn} onChange={(event) => set({ lrn: event.target.value.replace(/\D/g, "").slice(0, 12) })} onBlur={() => touch("lrn")} inputMode="numeric" placeholder="e.g. 136512090001" />
            </Field>
          ) : draft.role === "Teacher" ? (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="account-employeeId" label="Employee ID" hint="(letters and numbers)" error={errors.employeeId}>
                <input {...inputProps("employeeId")} maxLength={20} value={draft.employeeId ?? ""} onChange={(event) => set({ employeeId: event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20) })} onBlur={() => touch("employeeId")} placeholder="e.g. 4512345" />
              </Field>
              {/* One class adviser per section (the section's other teachers
                  are its subject teachers, from Classes & Subjects). Picking a
                  section that has one replaces them, after the warning below. */}
              <Field id="account-advisory" label="Advisory section" hint="(optional)" error={errors.advisory} note={advisoryTakenBy ? "" : "Their main (homeroom) section. They can still teach classes in other grades and sections."}>
                <select
                  {...inputProps("advisory")}
                  value={draft.advisory ?? ""}
                  onChange={(event) => {
                    const name = event.target.value;
                    const section = (advisorySections ?? []).find((item) => item.name === name);
                    touch("advisory");
                    set({ advisory: name, replaceAdviser: Boolean(section?.adviser_id && Number(section.adviser_id) !== Number(draft.dbId ?? 0)) });
                  }}
                  onBlur={() => touch("advisory")}
                >
                  <option value="">None</option>
                  {oldAdvisory && <option value={oldAdvisory}>{sectionsLoaded ? `${oldAdvisory} (old entry, not a section)` : oldAdvisory}</option>}
                  {advisoryGroups.map(([gradeLevel, sections]) => (
                    <optgroup key={gradeLevel} label={gradeLevel}>
                      {sections.map((section) => {
                        const takenByOther = section.adviser_id && Number(section.adviser_id) !== Number(draft.dbId ?? 0);
                        return (
                          <option key={section.name} value={section.name}>
                            {section.name}{takenByOther ? ` (adviser: ${section.adviser})` : ""}
                          </option>
                        );
                      })}
                    </optgroup>
                  ))}
                </select>
              </Field>
              {advisoryTakenBy && (
                <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-900 sm:col-span-2">
                  <b>{advisoryTakenBy.adviser}</b> is the class adviser of <b>{advisoryTakenBy.name}</b> now. Saving makes this teacher its adviser instead; {advisoryTakenBy.adviser} keeps their classes and is told in School Mail.
                </p>
              )}
            </div>
          ) : null}
        </section>
        )}

        {/* Administrators are not asked for a birthdate or sex. */}
        {!admin && (
        <section>
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">{heading("Personal information")}</p>
          <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="account-birthdate" label="Birthdate" error={errors.birthdate}>
              <DateField
                id="account-birthdate"
                min="1940-01-01"
                max={today}
                allowClear={false}
                invalid={Boolean(errors.birthdate)}
                value={draft.birthdate ?? ""}
                onChange={(birthdate) => { set({ birthdate }); touch("birthdate"); }}
              />
            </Field>
            <div className="text-sm font-semibold text-stone-700">
              Age
              {/* Worked out from the birthdate every time it is shown, so it
                  never goes out of date; only the birthdate is stored. */}
              <p className={`mt-2 rounded-xl border border-stone-200 bg-stone-100 px-3 py-2.5 ${age === null ? "text-sm font-normal text-stone-500" : "text-stone-800"}`}>
                {age === null ? "From the birthdate" : `${age} years old`}
              </p>
            </div>
          </div>
          <Field id="account-sex" label="Sex" error={errors.sex} className="mt-4">
            {/* The id is on the group, not on Male: a label pointing at the
                button would make its name "Sex" instead of "Male". tabIndex
                lets "fields need fixing" jump here. */}
            <div id="account-sex" tabIndex={-1} className="mt-2 grid grid-cols-2 gap-3 outline-none" role="radiogroup" aria-label="Sex">
              {["Male", "Female"].map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={draft.sex === option}
                  onClick={() => { touch("sex"); set({ sex: option }); }}
                  className={`rounded-xl border-2 px-3 py-3 text-sm font-semibold transition ${draft.sex === option ? "border-school-red bg-red-50 text-school-red" : "border-stone-200 text-stone-600 hover:bg-amber-50"}`}
                >
                  {option}
                </button>
              ))}
            </div>
          </Field>
        </section>
        )}

        <section className="rounded-2xl border border-stone-200 bg-stone-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">{heading("Login details")}</p>
          <p className="mt-1 text-xs text-stone-500">{!isNew ? "What this person types to log in." : admin ? "Type the username; the school email follows it." : "The username and school email are made from the name; you can change them."}</p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="account-username" label="Username" error={errors.username} note={checking && touched.username ? "Checking..." : ""}>
              <input {...inputProps("username")} maxLength={30} value={draft.username} onChange={(event) => changeUsername(event.target.value.replace(/\s/g, ""))} onBlur={() => touch("username")} />
            </Field>
            <Field id="account-emailName" label="School email" error={errors.emailName} className="sm:col-span-2">
              <AdminFieldGroup after={`@${schoolDomain}`} invalid={Boolean(errors.emailName)}>
                <input {...inputProps("emailName")} maxLength={30} value={draft.emailName} onChange={(event) => set({ emailName: event.target.value.replace(/[\s@]/g, "") })} onBlur={() => touch("emailName")} placeholder="e.g. juan.delacruz" className={adminGroupInputClass} />
              </AdminFieldGroup>
            </Field>
            <Field
              id="account-gmail"
              label="Personal Gmail"
              hint={admin ? "(required: for account recovery and login codes)" : "(optional: the person can add it after linking the authenticator app)"}
              error={errors.gmail}
              note={checking && touched.gmail ? "Checking..." : ""}
              className="sm:col-span-2"
            >
              <input
                {...inputProps("gmail")}
                type="email"
                maxLength={150}
                value={draft.gmail ?? ""}
                onChange={(event) => set({ gmail: event.target.value.replace(/\s/g, "") })}
                onBlur={() => touch("gmail")}
                placeholder="e.g. juan.delacruz@gmail.com"
              />
            </Field>
            {draft.oldEmail && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 sm:col-span-2">This account used <b>{draft.oldEmail}</b>. Saving changes it to the school email above.</p>}
            {isNew ? (
              <div className="text-sm font-semibold text-stone-700 sm:col-span-2">
                Temporary password
                <p className={`mt-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2.5 ${temporaryPreview ? "font-mono text-stone-800" : "text-sm font-normal text-stone-500"}`}>
                  {temporaryPreview || temporaryWaitingFor}
                </p>
                <span className="mt-1 block text-xs font-normal text-stone-500">
                  {isAdminRole(draft.role) ? "Auto-generated." : `Last name + ${draft.role === "Student" ? "LRN" : "Employee ID"}.`} Must be changed at first login; expires after 7 days if unused.
                </span>
              </div>
            ) : (
              <Field id="account-status" label="Account status">
                <select id="account-status" value={draft.status} onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value }))} className={adminFieldClass}><option>Active</option><option>Archived</option></select>
              </Field>
            )}
          </div>
        </section>

        {/* The school needs a way to reach every student (and their guardian) and teacher. */}
        <section className="rounded-2xl border border-stone-200 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">{heading("Contact information")}</p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="account-contactNumber" label="Mobile number" error={errors.contactNumber} note={checking && touched.contactNumber ? "Checking..." : ""}>
              <PhoneInput id="account-contactNumber" value={draft.contactNumber} onChange={(contactNumber) => set({ contactNumber })} onBlur={() => touch("contactNumber")} invalid={Boolean(errors.contactNumber)} />
            </Field>
            {draft.role === "Student" && (
              <>
                <Field id="account-guardianName" label="Guardian's name" error={errors.guardianName} note={limitNote(draft.guardianName, 100)}>
                  <input {...inputProps("guardianName")} maxLength={100} value={draft.guardianName} onChange={(event) => set({ guardianName: nameCharactersOnly(event.target.value) })} onBlur={() => { touch("guardianName"); tidy("guardianName"); }} placeholder="e.g. Maria Dela Cruz" />
                </Field>
                <Field id="account-guardianContact" label="Guardian's mobile number" error={errors.guardianContact}>
                  <PhoneInput id="account-guardianContact" value={draft.guardianContact} onChange={(guardianContact) => set({ guardianContact })} onBlur={() => touch("guardianContact")} invalid={Boolean(errors.guardianContact)} />
                </Field>
                <Field id="account-address" label="Home address" error={errors.address} className="sm:col-span-2">
                  <textarea {...inputProps("address")} maxLength={200} rows="2" value={draft.address} onChange={(event) => set({ address: event.target.value })} onBlur={() => touch("address")} placeholder="e.g. 123 Rizal St., Brgy. San Rafael" className={`${adminFieldClass} resize-none ${errors.address ? invalidBorder : ""}`} />
                </Field>
              </>
            )}
          </div>
        </section>

        <p className="rounded-xl bg-stone-50 px-3 py-2.5 text-xs text-stone-600">
          {draft.role === "Teacher" ? "Classes and subjects come from the classes this teacher is assigned to" : "Section and subjects come from the classes this student is enrolled in"} under <b className="text-stone-800">Classes &amp; Subjects</b>.
        </p>
      </div>
    </AdminModal>
  );
}
