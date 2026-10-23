import { Search, UserMinus, UsersRound } from "lucide-react";
import { useState } from "react";
import { AdminEmptyState, AdminModal, adminPrimaryButton, adminSecondaryButton } from "../../components/admin/AdminUI";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import UserAvatar from "../../components/UserAvatar";
import { plural } from "../../utils/plural";


// The admin's section view: everyone in a section (e.g. STEM 11-A) and adding
// or removing students in all of its classes at once, instead of ticking them
// class by class.
export default function SectionEnrollment({ store, section, onClose }) {
  const [query, setQuery] = useState("");
  const [onlyUnplaced, setOnlyUnplaced] = useState(true);
  const [selected, setSelected] = useState([]);
  const [removing, setRemoving] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const classCount = section.classes.length;
  const students = store.users.filter((user) => user.role === "Student" && user.status === "Active");
  const members = students
    .filter((student) => section.students.has(student.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  const term = query.trim().toLowerCase();
  const candidates = students
    .filter((student) => !section.students.has(student.id))
    .filter((student) => !onlyUnplaced || student.className === "Not enrolled")
    .filter((student) => !term || `${student.name} ${student.email} ${student.className}`.toLowerCase().includes(term))
    .sort((a, b) => a.name.localeCompare(b.name));
  const unplacedCount = students.filter((student) => student.className === "Not enrolled").length;
  const subjectNames = section.classes
    .map((item) => store.subjects.find((subject) => subject.id === item.subjectId)?.name)
    .filter(Boolean)
    .sort();

  const toggle = (id) => setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  const allShown = candidates.length > 0 && candidates.every((student) => selected.includes(student.id));
  const toggleAllShown = () =>
    setSelected((current) => (allShown
      ? current.filter((id) => !candidates.some((student) => student.id === id))
      : [...new Set([...current, ...candidates.map((student) => student.id)])]));

  const enroll = async (ids, message) => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await store.actions.enrollSection(section.name, ids);
      setSelected([]);
      setNotice(message);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await store.actions.removeFromSection(section.name, [removing.id]);
      setError("");
      setNotice(`${removing.name} was removed from ${section.name}.`);
    } catch (problem) {
      setError(problem.message);
    }
    setRemoving(null);
  };

  return (
    <>
      <AdminModal
        wide
        eyebrow="Section enrollment"
        title={section.name}
        onClose={onClose}
        footer={
          <>
            <button type="button" onClick={onClose} className={adminSecondaryButton}>Close</button>
            <button
              type="button"
              disabled={!selected.length || saving}
              onClick={() => enroll(selected, `${selected.length} ${selected.length === 1 ? "student was" : "students were"} enrolled in all ${classCount} ${section.name} classes.`)}
              className={adminPrimaryButton}
            >
              {saving ? "Enrolling..." : selected.length ? `Enroll ${selected.length} in ${classCount === 1 ? "the 1 class" : `all ${classCount} classes`}` : "Choose students to enroll"}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          {notice && <FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner>}
          {error && <FeedbackBanner type="error" onDismiss={() => setError("")}>{error}</FeedbackBanner>}
          <p className="text-sm leading-6 text-stone-600">
            Students added here join all <b>{classCount}</b> active {section.name} classes: {subjectNames.join(", ")}.
          </p>

          <section>
            <h3 className="text-sm font-semibold text-stone-800">In this section ({members.length})</h3>
            <div className="mt-2 max-h-60 space-y-1.5 overflow-y-auto rounded-xl border border-stone-200 p-2">
              {members.map((student) => {
                const classesIn = section.students.get(student.id);
                return (
                  <div key={student.id} className="flex flex-wrap items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-stone-50">
                    <UserAvatar userId={student.dbId} name={student.name} className="h-8 w-8 bg-school-red text-xs font-semibold text-white" />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-sm font-semibold text-stone-800">{student.name}</b>
                      <span className="block truncate text-xs text-stone-500">{student.email}</span>
                    </span>
                    {classesIn < classCount && (
                      <button type="button" disabled={saving} onClick={() => enroll([student.id], `${student.name} is now in all ${classCount} ${section.name} classes.`)} className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100">
                        In {classesIn} of {plural(classCount, "class", "classes")} · Add to all
                      </button>
                    )}
                    <button type="button" onClick={() => setRemoving(student)} aria-label={`Remove ${student.name} from ${section.name}`} title="Remove from section" className="grid h-8 w-8 place-items-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-school-red">
                      <UserMinus className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
              {!members.length && <AdminEmptyState icon={UsersRound} title="No students yet" text="Choose students below to enroll them." />}
            </div>
          </section>

          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-stone-800">Add students</h3>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setOnlyUnplaced(true)} aria-pressed={onlyUnplaced} className={`rounded-full px-3 py-1 text-xs font-semibold ${onlyUnplaced ? "bg-school-red text-white" : "bg-stone-100 text-stone-600 hover:bg-amber-50"}`}>Not in any class ({unplacedCount})</button>
                <button type="button" onClick={() => setOnlyUnplaced(false)} aria-pressed={!onlyUnplaced} className={`rounded-full px-3 py-1 text-xs font-semibold ${!onlyUnplaced ? "bg-school-red text-white" : "bg-stone-100 text-stone-600 hover:bg-amber-50"}`}>All students</button>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-stone-200 px-3">
              <Search className="h-4 w-4 text-stone-400" />
              <input maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search students" aria-label="Search students" className="w-full bg-transparent py-2.5 text-sm outline-none" />
            </div>
            {candidates.length > 0 && (
              <button type="button" onClick={toggleAllShown} className="mt-2 text-xs font-semibold text-school-red hover:underline">
                {allShown ? "Clear these" : `Select all ${candidates.length} shown`}
              </button>
            )}
            <div className="mt-2 grid max-h-72 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
              {candidates.map((student) => (
                <label key={student.id} className={`flex cursor-pointer items-center gap-3 rounded-xl p-3 ${selected.includes(student.id) ? "bg-red-50" : "bg-stone-50 hover:bg-amber-50"}`}>
                  <input type="checkbox" checked={selected.includes(student.id)} onChange={() => toggle(student.id)} className="h-4 w-4 accent-school-red" />
                  <span className="min-w-0">
                    <b className="block truncate text-sm font-semibold text-stone-800">{student.name}</b>
                    <span className="block truncate text-xs text-stone-500">{student.className}</span>
                  </span>
                </label>
              ))}
            </div>
            {!candidates.length && (
              <p className="mt-2 rounded-xl bg-stone-50 p-4 text-center text-sm text-stone-500">
                {onlyUnplaced && !term ? "Every student is already in a class. Choose All students to see everyone." : "No students match."}
              </p>
            )}
          </section>
        </div>
      </AdminModal>
      <ConfirmDialog
        open={Boolean(removing)}
        title={removing ? `Remove ${removing.name} from ${section.name}?` : ""}
        message={`They leave all ${classCount} ${section.name} classes. Their submitted work and grades are kept.`}
        confirmLabel="Remove from section"
        processingLabel="Removing..."
        variant="danger"
        onCancel={() => setRemoving(null)}
        onConfirm={remove}
      />
    </>
  );
}
