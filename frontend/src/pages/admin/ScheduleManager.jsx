import { Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AdminModal, adminFieldClass, adminPrimaryButton, adminSecondaryButton } from "../../components/admin/AdminUI";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import TimeField from "../../components/TimeField";
import { adminRequests, apiErrorMessage } from "../../utils/adminApi";
import { clock, loadSchedule, weekdayNames } from "../../utils/schedule";

// Classes & Subjects > Schedule: a section's Monday to Friday timetable, like
// My Schedule. Click a slot to edit it; "Add slot" adds one. The server
// refuses overlaps (section, teacher, room) and says why.
const cardStyles = {
  class: "border-stone-200 bg-white text-stone-800 hover:border-school-red/40",
  asynchronous: "border-dashed border-stone-300 bg-amber-50/60 text-stone-700 hover:border-school-red/40",
  break: "border-transparent bg-stone-100 text-stone-500 hover:border-school-red/40",
};
const kindLabels = { class: "Class", asynchronous: "Asynchronous", break: "Break" };

function ScheduleManager() {
  const [data, setData] = useState(null);
  const [section, setSection] = useState("");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback((name) => {
    adminRequests.schedule(name).then(
      (loaded) => { setData(loaded); setSection(loaded.section); },
      () => setNotice("Failed to load the schedule."),
    );
  }, []);
  useEffect(() => { load(""); }, [load]);

  const room = data?.sections.find((item) => item.name === section)?.room ?? "";
  const openNew = () => {
    setError("");
    setEditing({ weekday: 1, start: "", end: "", kind: "class", class_id: data.classes[0]?.class_id ?? "", room });
  };
  const openSlot = (slot) => {
    setError("");
    setEditing({ id: slot.id, weekday: slot.weekday, start: slot.start, end: slot.end, kind: slot.kind, class_id: slot.class_id ?? data.classes[0]?.class_id ?? "", room: slot.room ?? room });
  };
  const change = (field) => (event) => setEditing((current) => ({ ...current, [field]: event.target.value }));
  const classOf = (id) => data.classes.find((item) => String(item.class_id) === String(id));

  const refresh = async (message) => {
    setNotice(message);
    load(section);
    // Teachers and students read the schedule live; the admin's own copy too.
    loadSchedule();
  };
  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const body = { ...editing, section, class_id: editing.kind === "break" ? null : Number(editing.class_id) };
      const answer = await adminRequests.saveSlot(editing.id, body);
      setEditing(null);
      await refresh(answer.message);
    } catch (saveError) {
      setError(apiErrorMessage(saveError, "Failed to save the slot."));
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    try {
      const answer = await adminRequests.deleteSlot(editing.id);
      setEditing(null);
      await refresh(answer.message);
    } catch (deleteError) {
      setError(apiErrorMessage(deleteError, "Failed to delete the slot."));
    } finally {
      setDeleting(false);
    }
  };

  if (!data) return <p className="px-5 py-6 text-sm text-stone-500">{notice || "Loading the schedule..."}</p>;
  const teacher = editing && editing.kind !== "break" ? classOf(editing.class_id)?.teacher : "";

  return (
    <div className="p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="text-sm font-semibold text-stone-700">
          Section
          <select value={section} onChange={(event) => load(event.target.value)} className={`${adminFieldClass} sm:w-72`}>
            {data.sections.map((item) => <option key={item.name} value={item.name}>{item.grade_level} · {item.name}</option>)}
          </select>
        </label>
        <button type="button" onClick={openNew} className={adminPrimaryButton}><span className="flex items-center gap-2"><Plus className="h-4 w-4" />Add slot</span></button>
      </div>
      {notice && <div className="mt-3"><FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner></div>}

      <section className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-5" aria-label="Weekly timetable">
        {[1, 2, 3, 4, 5].map((weekday) => (
          <div key={weekday} className="min-w-0 rounded-2xl border border-stone-200 bg-[#fffaf2] p-2.5">
            <h3 className="px-1.5 pb-2 text-sm font-bold text-stone-800">{weekdayNames[weekday]}</h3>
            <ul className="space-y-2">
              {data.slots.filter((slot) => slot.weekday === weekday).map((slot) => (
                <li key={slot.id}>
                  <button type="button" onClick={() => openSlot(slot)} className={`w-full rounded-xl border px-3 py-2 text-left transition ${cardStyles[slot.kind]}`} aria-label={`Edit ${slot.subject ?? "Break"} ${weekdayNames[weekday]} ${clock(slot.start)}`}>
                    <span className="block text-xs font-semibold tabular-nums">{clock(slot.start)} – {clock(slot.end)}</span>
                    <span className="block break-words text-sm font-semibold leading-snug">{slot.kind === "break" ? "Break" : slot.subject}</span>
                    <span className="mt-0.5 block text-xs text-stone-500">
                      {slot.kind === "asynchronous" ? "Asynchronous" : slot.kind === "class" ? slot.room : ""}{slot.teacher ? ` · ${slot.teacher}` : ""}
                    </span>
                  </button>
                </li>
              ))}
              {!data.slots.some((slot) => slot.weekday === weekday) && <li className="px-1.5 pb-1 text-xs text-stone-400">No slots</li>}
            </ul>
          </div>
        ))}
      </section>

      {editing && (
        <AdminModal
          eyebrow={editing.id ? "Edit slot" : "New slot"}
          title={`${section} · ${weekdayNames[Number(editing.weekday)]}`}
          onClose={() => setEditing(null)}
          footer={<>
            {editing.id && <button type="button" onClick={() => setDeleting(true)} className="mr-auto rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-school-red hover:bg-red-50">Delete</button>}
            <button type="button" onClick={() => setEditing(null)} className={adminSecondaryButton}>Cancel</button>
            <button type="button" onClick={save} disabled={saving} className={adminPrimaryButton}>{saving ? "Saving..." : "Save slot"}</button>
          </>}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-stone-700">Day
              <select value={editing.weekday} onChange={change("weekday")} className={adminFieldClass}>
                {[1, 2, 3, 4, 5].map((day) => <option key={day} value={day}>{weekdayNames[day]}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-stone-700">Type
              <select value={editing.kind} onChange={change("kind")} className={adminFieldClass}>
                {Object.entries(kindLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <div className="text-sm font-semibold text-stone-700">
              <label htmlFor="slot-start">Start</label>
              <TimeField id="slot-start" value={editing.start} onChange={(start) => setEditing((current) => ({ ...current, start }))} />
            </div>
            <div className="text-sm font-semibold text-stone-700">
              <label htmlFor="slot-end">End</label>
              <TimeField id="slot-end" value={editing.end} onChange={(end) => setEditing((current) => ({ ...current, end }))} />
            </div>
            {editing.kind !== "break" && (
              <>
                <label className="text-sm font-semibold text-stone-700 sm:col-span-2">Subject (class)
                  <select value={editing.class_id} onChange={change("class_id")} className={adminFieldClass}>
                    {data.classes.map((item) => <option key={item.class_id} value={item.class_id}>{item.subject}</option>)}
                  </select>
                  <span className="mt-1 block text-xs font-normal text-stone-500">Teacher: {teacher || "none assigned"} (set on the class)</span>
                </label>
                <label className="text-sm font-semibold text-stone-700 sm:col-span-2">Room
                  <input value={editing.room} maxLength={50} onChange={change("room")} className={adminFieldClass} />
                </label>
              </>
            )}
          </div>
          {error && <p role="alert" className="mt-4 text-sm font-semibold text-school-red">{error}</p>}
        </AdminModal>
      )}
      <ConfirmDialog
        open={deleting}
        title="Delete this slot?"
        message="It disappears from the schedule and calendars of its teacher and students."
        confirmLabel="Delete"
        processingLabel="Deleting..."
        variant="danger"
        onConfirm={remove}
        onCancel={() => setDeleting(false)}
      />
    </div>
  );
}

export default ScheduleManager;
