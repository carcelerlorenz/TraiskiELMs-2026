import { Search } from "lucide-react";
import { useState } from "react";
import { AdminModal, adminFieldClass, adminPrimaryButton, adminSecondaryButton } from "../../components/admin/AdminUI";
import { FeedbackBanner } from "../../components/UIFeedback";

// Create a section (e.g. STEM 12-Aristotle) with all its subjects at once,
// or add subjects to one that exists: tick a subject, pick its teacher.
// Students are added afterwards in the section's Manage students.
export default function SectionCreator({ store, sectionName = "", onClose, onCreated }) {
  const adding = Boolean(sectionName);
  const [name, setName] = useState(sectionName);
  const [level, setLevel] = useState("All grade levels");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const teachers = store.users.filter((user) => user.role === "Teacher" && user.status === "Active").sort((a, b) => a.name.localeCompare(b.name));
  const subjects = store.subjects.filter((subject) => subject.status === "Active");
  const levels = ["All grade levels", ...new Set(subjects.map((subject) => subject.gradeLevel).filter(Boolean))];
  const already = new Set(
    store.classes
      .filter((item) => item.status === "Active" && item.name.trim().toLowerCase() === name.trim().toLowerCase())
      .map((item) => item.subjectId),
  );
  const term = query.trim().toLowerCase();
  const shown = subjects
    .filter((subject) => level === "All grade levels" || subject.gradeLevel === level)
    .filter((subject) => !term || `${subject.code} ${subject.name}`.toLowerCase().includes(term))
    .sort((a, b) => a.name.localeCompare(b.name));
  const chosen = Object.entries(picked).filter(([id]) => !already.has(Number(id)));

  const toggle = (id) =>
    setPicked((current) => {
      const next = { ...current };
      if (next[id]) delete next[id];
      else next[id] = { teacherId: "", schedule: "" };
      return next;
    });
  const setField = (id, key, value) => setPicked((current) => ({ ...current, [id]: { ...current[id], [key]: value } }));

  const save = async () => {
    if (!name.trim()) return setError("Enter the section name, for example STEM 12-Aristotle.");
    if (!chosen.length) return setError("Tick at least one subject.");
    setSaving(true);
    setError("");
    try {
      await store.actions.createSection(name.trim(), chosen.map(([id, row]) => ({ subject_id: Number(id), teacher_id: row.teacherId ? Number(String(row.teacherId).replace("USR-", "")) : null, schedule: row.schedule })));
      onCreated(name.trim(), chosen.length);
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
          <button type="button" onClick={save} disabled={saving || !chosen.length || !name.trim()} className={adminPrimaryButton}>
            {saving ? "Creating..." : chosen.length ? `Create ${chosen.length} ${chosen.length === 1 ? "class" : "classes"}` : "Tick the subjects"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <FeedbackBanner type="error" onDismiss={() => setError("")}>{error}</FeedbackBanner>}
        {!adding && (
          <label className="block text-sm font-semibold text-stone-700">
            Section name
            <input maxLength={50} value={name} onChange={(event) => setName(event.target.value)} className={adminFieldClass} placeholder="e.g. STEM 12-Aristotle" />
          </label>
        )}
        <p className="text-sm text-stone-600">
          Tick each subject this section takes and choose its teacher. You add the students next.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-stone-200 px-3">
            <Search className="h-4 w-4 text-stone-400" />
            <input maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search subjects" aria-label="Search subjects" className="w-full bg-transparent py-2.5 text-sm outline-none" />
          </div>
          <select value={level} onChange={(event) => setLevel(event.target.value)} aria-label="Grade level" className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700">
            {levels.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        <div className="max-h-[22rem] space-y-2 overflow-y-auto pr-1">
          {shown.map((subject) => {
            const isAlready = already.has(subject.id);
            const row = picked[subject.id];
            return (
              <div key={subject.id} className={`rounded-xl border p-3 ${row && !isAlready ? "border-school-red/40 bg-red-50" : "border-stone-200 bg-white"}`}>
                <label className={`flex items-center gap-3 ${isAlready ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
                  <input type="checkbox" checked={Boolean(row) || isAlready} disabled={isAlready} onChange={() => toggle(subject.id)} className="h-4 w-4 accent-school-red" />
                  <span className="min-w-0 flex-1">
                    <b className="block text-sm font-semibold text-stone-800">{subject.name}</b>
                    <span className="text-xs text-stone-500">{subject.code}{subject.gradeLevel ? ` • ${subject.gradeLevel}` : ""}{isAlready ? " • already in this section" : ""}</span>
                  </span>
                </label>
                {row && !isAlready && (
                  <div className="mt-3 grid grid-cols-1 gap-2 pl-7 sm:grid-cols-2">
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
          {!shown.length && <p className="rounded-xl bg-stone-50 p-4 text-center text-sm text-stone-500">No subjects match. Add subjects in the Subjects tab first.</p>}
        </div>
      </div>
    </AdminModal>
  );
}
