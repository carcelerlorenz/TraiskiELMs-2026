import { useState } from "react";
import { AdminModal, adminFieldClass, adminPrimaryButton, adminSecondaryButton } from "../../components/admin/AdminUI";
import { FeedbackBanner } from "../../components/UIFeedback";
import { schedule } from "../../utils/schedule";

// Create a section (e.g. EDISON) from one subject group: choose "Grade 11
// STEM subjects" and the section gets every subject in it, with a teacher
// chosen for each. Subjects are not picked one by one; a group is the
// subjects whose grade level reads the same (Subjects tab), so a new strand
// is added there, e.g. "Grade 11 ABM". On a section that exists this adds the
// subjects of its group it does not have yet. Students are added afterwards
// in the section's Manage students.
// onNewSubject(group): the section already has every subject of its group;
// the page opens "Create subject" with that group filled in and comes back here.
export default function SectionCreator({ store, sectionName = "", onClose, onCreated, onNewSubject }) {
  const adding = Boolean(sectionName);
  const subjects = store.subjects.filter((subject) => subject.status === "Active" && subject.gradeLevel.trim());
  const groups = [...new Set(subjects.map((subject) => subject.gradeLevel.trim()))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const sectionGroup = adding ? schedule.sections.find((item) => item.name === sectionName)?.grade_level ?? "" : "";
  const [name, setName] = useState(sectionName);
  const [group, setGroup] = useState(sectionGroup);
  const [picked, setPicked] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const teachers = store.users.filter((user) => user.role === "Teacher" && user.status === "Active").sort((a, b) => a.name.localeCompare(b.name));
  const already = new Set(
    store.classes
      .filter((item) => item.status === "Active" && item.name.trim().toLowerCase() === name.trim().toLowerCase())
      .map((item) => item.subjectId),
  );
  const inGroup = (value) => subjects.filter((subject) => subject.gradeLevel.trim().toLowerCase() === value.toLowerCase());
  const shown = inGroup(group).sort((a, b) => a.name.localeCompare(b.name));
  const missing = shown.filter((subject) => !already.has(subject.id));

  const setField = (id, key, value) => setPicked((current) => ({ ...current, [id]: { ...current[id], [key]: value } }));

  const save = async () => {
    if (!name.trim()) return setError("Section name is required.");
    if (!group) return setError("Subject group is required.");
    if (!missing.length) return setError(`${name.trim()} already has every ${group} subject.`);
    setSaving(true);
    setError("");
    try {
      await store.actions.createSection(
        name.trim(),
        group,
        missing.map((subject) => ({
          subject_id: subject.id,
          teacher_id: picked[subject.id]?.teacherId ? Number(String(picked[subject.id].teacherId).replace("USR-", "")) : null,
          schedule: picked[subject.id]?.schedule ?? "",
        })),
      );
      onCreated(name.trim(), missing.length);
    } catch (problem) {
      setError(problem.message);
      setSaving(false);
    }
  };

  return (
    <AdminModal
      wide
      eyebrow={adding ? "Add subjects" : "New section"}
      title={adding ? `Add subjects to ${sectionName}` : "Create a section"}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button>
          <button type="button" onClick={save} disabled={saving || !missing.length || !name.trim()} className={adminPrimaryButton}>
            {saving ? "Creating..." : !group ? "Choose the subjects" : missing.length ? `Create ${missing.length} ${missing.length === 1 ? "class" : "classes"}` : "Nothing to add"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FeedbackBanner type="error" onDismiss={() => setError("")}>{error}</FeedbackBanner>}
        {!adding && (
          <label className="block text-sm font-semibold text-stone-700">
            Section name
            <input maxLength={50} value={name} onChange={(event) => setName(event.target.value)} className={adminFieldClass} placeholder="e.g. EDISON" />
          </label>
        )}
        <fieldset>
          <legend className="text-sm font-semibold text-stone-700">Subjects</legend>
          {adding && sectionGroup ? (
            <p className="mt-1 text-sm text-stone-600">{sectionName} takes the <b>{sectionGroup} subjects</b>.</p>
          ) : (
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {groups.map((item) => (
                <label key={item} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${group === item ? "border-school-red/40 bg-red-50" : "border-stone-200 bg-white hover:bg-amber-50"}`}>
                  <input type="radio" name="subject-group" checked={group === item} onChange={() => { setGroup(item); setError(""); }} className="h-4 w-4 accent-school-red" />
                  <span>
                    <b className="block text-sm font-semibold text-stone-800">{item} subjects</b>
                    <span className="text-xs text-stone-500">{inGroup(item).length} {inGroup(item).length === 1 ? "subject" : "subjects"}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
          {!groups.length && <p className="mt-2 rounded-xl bg-stone-50 p-4 text-center text-sm text-stone-500">No subject groups yet. In the Subjects tab, give each subject a grade level such as Grade 11 STEM.</p>}
          {!adding && groups.length > 0 && <p className="mt-2 text-xs text-stone-500">A new strand, such as Grade 11 ABM, is added in the Subjects tab: create its subjects with that grade level.</p>}
        </fieldset>

        {group && (
          <>
            {missing.length ? (
              <p className="text-sm text-stone-600">
                {`${missing.length === 1 ? "This subject is" : `These ${missing.length} subjects are`} added. Choose each teacher now or later; you add the students next.`}
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                <p className="min-w-0 flex-1 text-sm text-stone-700">
                  {name.trim() || "This section"} already has all {shown.length} {group} subjects. To add another one, create it as a {group} subject first.
                </p>
                {onNewSubject && (
                  <button type="button" onClick={() => onNewSubject(group)} className={adminPrimaryButton}>
                    Create a new {group} subject
                  </button>
                )}
              </div>
            )}
            <div className="max-h-[22rem] space-y-2 overflow-y-auto pr-1">
              {shown.map((subject) => {
                const isAlready = already.has(subject.id);
                const row = picked[subject.id] ?? { teacherId: "", schedule: "" };
                return (
                  <div key={subject.id} className={`rounded-xl border p-3 ${isAlready ? "border-stone-200 bg-stone-50 opacity-60" : "border-stone-200 bg-white"}`}>
                    <b className="block text-sm font-semibold text-stone-800">{subject.name}</b>
                    <span className="text-xs text-stone-500">{subject.code}{isAlready ? " • already in this section" : ""}</span>
                    {!isAlready && (
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <select value={row.teacherId} onChange={(event) => setField(subject.id, "teacherId", event.target.value)} aria-label={`Teacher for ${subject.name}`} className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-700">
                          <option value="">Teacher to be assigned</option>
                          {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
                        </select>
                        <input maxLength={100} value={row.schedule} onChange={(event) => setField(subject.id, "schedule", event.target.value)} aria-label={`Schedule for ${subject.name}`} placeholder="Schedule (optional), e.g. Mon & Wed • 9:30 AM" className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </AdminModal>
  );
}
