import { useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, NotebookPen, Pencil, Plus, Trash2 } from "lucide-react";
import useRememberedState from "../hooks/useRememberedState";
import useCalendarNotes from "../hooks/useCalendarNotes";
import { getMonthMeta } from "../utils/dateTime";
import { AdminModal, adminFieldClass, adminPrimaryButton, adminSecondaryButton } from "./admin/AdminUI";
import DateField from "./DateField";
import TimeField from "./TimeField";
import { ConfirmDialog, FeedbackBanner } from "./UIFeedback";
import { plural } from "../utils/plural";

// The teacher's and the student's calendar: Month / Week / Agenda views, the
// selected day's items, a legend, and the user's own private notes.
// Pages pass `eventsForMonth(year, monthIndex)`: their items for that month,
// each { id, year, monthIndex, day, kind, chip, title, subtitle, time, onOpen }.

// How each kind of item looks (light colours have dark-mode versions).
// Every chip is a soft tint of its own colour, so a full day reads as one
// calm block instead of a wall of red. Solid red is kept for the exam alone:
// the loudest colour marks the one item that cannot be made up later.
const calendarKinds = {
  class: { label: "Class", chip: "bg-red-50 text-school-red", dot: "bg-red-400", icon: "bg-red-50 text-school-red" },
  assignment: { label: "Assignment due", chip: "bg-amber-100 text-amber-800", dot: "bg-school-gold", icon: "bg-amber-100 text-amber-800" },
  quiz: { label: "Online quiz", chip: "bg-violet-50 text-violet-700", dot: "bg-violet-500", icon: "bg-violet-50 text-violet-700" },
  exam: { label: "Exam", chip: "bg-school-red text-white", dot: "bg-school-red", icon: "bg-red-50 text-school-red" },
};

const noteTags = {
  reminder: { label: "Reminder", chip: "border border-dashed border-sky-600/60 bg-sky-50 text-sky-700", dot: "bg-sky-500" },
  meeting: { label: "Meeting", chip: "border border-dashed border-emerald-600/60 bg-emerald-50 text-emerald-700", dot: "bg-emerald-600" },
  todo: { label: "To-do", chip: "border border-dashed border-stone-500/60 bg-stone-100 text-stone-700", dot: "bg-stone-500" },
};

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (value) => String(value).padStart(2, "0");
const isoDate = ({ year, monthIndex, day }) => `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
const partsOf = (date) => ({ year: date.getFullYear(), monthIndex: date.getMonth(), day: date.getDate() });
const addDays = (parts, amount) => partsOf(new Date(parts.year, parts.monthIndex, parts.day + amount));
const sameDay = (a, b) => a.year === b.year && a.monthIndex === b.monthIndex && a.day === b.day;
const longDate = (parts) =>
  new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date(parts.year, parts.monthIndex, parts.day));
const shortDate = (parts) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(parts.year, parts.monthIndex, parts.day));
// "14:30" -> "2:30 PM"
const timeLabel = (time) => {
  if (!time) return "";
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
};

function noteToItem(note) {
  const [year, month, day] = note.note_date.split("-").map(Number);
  return {
    id: `note-${note.note_id}`,
    year,
    monthIndex: month - 1,
    day,
    kind: "note",
    chip: note.title,
    title: note.title,
    time: timeLabel(note.note_time),
    sortTime: note.note_time ?? "99:99",
    note,
  };
}

export default function CalendarBoard({ today, initialDate = null, eventsForMonth, legendKinds, emptyHint }) {
  const [view, setView] = useRememberedState("calendar.view", "month");
  const [selected, setSelected] = useState(initialDate ?? today);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState(null);
  const { notes, loadError, saveNote, deleteNote } = useCalendarNotes();
  const month = getMonthMeta(selected.year, selected.monthIndex);
  const weekStart = addDays(selected, -new Date(selected.year, selected.monthIndex, selected.day).getDay());
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

  // Items of the months on screen (a week can cross two months), plus notes.
  const items = useMemo(() => {
    const months = new Map();
    for (const parts of [selected, weekDays[0], weekDays[6]]) months.set(`${parts.year}-${parts.monthIndex}`, parts);
    return [
      ...[...months.values()].flatMap((parts) => eventsForMonth(parts.year, parts.monthIndex)),
      ...notes.map(noteToItem),
    ];
    // weekDays follows `selected`; eventsForMonth changes with the page's data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventsForMonth, notes, selected.year, selected.monthIndex, selected.day]);
  const itemsOn = (parts) =>
    items
      .filter((item) => sameDay(item, parts))
      .sort((a, b) => (a.kind === "note") - (b.kind === "note") || (a.sortTime ?? "").localeCompare(b.sortTime ?? ""));

  const move = (amount) => {
    if (view === "week") return setSelected((current) => addDays(current, amount * 7));
    const target = new Date(selected.year, selected.monthIndex + amount, 1);
    const sameAsToday = target.getFullYear() === today.year && target.getMonth() === today.monthIndex;
    setSelected(sameAsToday ? today : partsOf(target));
  };
  const heading = view === "week"
    ? `${shortDate(weekDays[0])} – ${shortDate(weekDays[6])}, ${weekDays[6].year}`
    : `${month.name} ${month.year}`;

  const selectedItems = itemsOn(selected);
  const agendaDays = Array.from({ length: month.days }, (_, index) => ({ year: month.year, monthIndex: month.monthIndex, day: index + 1 }))
    .map((parts) => ({ parts, dayItems: itemsOn(parts) }))
    .filter((entry) => entry.dayItems.length);

  // What a chip or a card does when there is nowhere to navigate to: a note
  // opens for editing, and anything else shows its details.
  const [showing, setShowing] = useState(null);
  const openItem = (item) => {
    if (item.kind === "note") return setEditing({ note: item.note });
    if (item.onOpen) return item.onOpen();
    if (item.details) return setShowing(item.details);
    return setSelected({ year: item.year, monthIndex: item.monthIndex, day: item.day });
  };

  const panelRef = useRef(null);
  // On a wide screen the panel is already beside the grid, so nothing moves.
  const showPanel = () => {
    if (window.matchMedia("(min-width: 1280px)").matches) return;
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const chipClass = (item) => (item.kind === "note" ? noteTags[item.note.tag].chip : calendarKinds[item.kind].chip);
  const dotClass = (item) => (item.kind === "note" ? noteTags[item.note.tag].dot : calendarKinds[item.kind].dot);

  const confirmDelete = async () => {
    try {
      await deleteNote(deleting.note_id);
      setNotice({ type: "success", message: "Note deleted." });
    } catch (error) {
      setNotice({ type: "error", message: error.response?.data?.message ?? "Failed to delete the note." });
    } finally {
      setDeleting(null);
    }
  };

  const dayButton = (parts, compact) => {
    const dayItems = itemsOn(parts);
    const isSelected = sameDay(parts, selected);
    const isToday = sameDay(parts, today);
    const shown = compact ? 3 : 8;
    const hidden = dayItems.length - shown;
    return (
      <div
        key={isoDate(parts)}
        onClick={() => { setSelected(parts); showPanel(); }}
        className={`flex w-full min-w-0 cursor-pointer flex-col items-start overflow-hidden rounded-lg border p-1.5 text-left transition sm:rounded-xl sm:p-2 ${compact ? "min-h-14 sm:min-h-24" : "min-h-28"} ${
          isSelected ? "border-school-red bg-red-50" : "border-stone-100 hover:border-school-gold hover:bg-amber-50"
        }`}
      >
        {/* The day itself: what Tab reaches, and what names the date. */}
        <button
          type="button"
          onClick={() => { setSelected(parts); showPanel(); }}
          aria-pressed={isSelected}
          aria-label={`${longDate(parts)}${dayItems.length ? `, ${plural(dayItems.length, "item")}` : ""}`}
          className={`rounded-md text-sm ${isSelected ? "text-school-red" : isToday ? "bg-school-red px-1.5 text-white" : "text-stone-700"} font-bold`}
        >
          {parts.day}
        </button>
        {compact && dayItems.length > 0 && (
          <span className="mt-1 flex gap-0.5 sm:hidden" aria-hidden="true">
            {dayItems.slice(0, 4).map((item) => <span key={item.id} className={`h-1.5 w-1.5 rounded-full ${dotClass(item)}`} />)}
          </span>
        )}
        {/* The chips only say what is on that day. They are plain text, not
            buttons: when each one opened its own page, aiming at a packed day
            meant hitting a subject by accident and losing the calendar, and
            the only safe place left to press was the gap between them. Now
            the whole tile is one target that picks the day, and the panel
            beside it is where an item is opened on purpose. */}
        {dayItems.slice(0, shown).map((item) => {
          // `tooltip` when the page gives one, else the title and whatever
          // sits under it.
          const label = item.kind === "note"
            ? `${noteTags[item.note.tag].label}: ${item.title}`
            : item.tooltip ?? [item.title, item.subtitle].filter(Boolean).join(" – ");
          return (
            <span
              key={item.id}
              title={label}
              className={`mt-1 w-full ${compact ? "hidden sm:flex" : "flex"} items-center gap-1 truncate rounded px-1.5 py-1 text-xs font-bold ${chipClass(item)}`}
            >
              {item.kind === "note" && <NotebookPen className="h-3 w-3 shrink-0" aria-hidden="true" />}
              <span className="truncate">{item.chip}</span>
            </span>
          );
        })}
        {hidden > 0 && (
          // The tile itself shows the day's whole list, the hidden ones
          // included, in the panel; this only says there is more to see.
          <span className={`mt-1 ${compact ? "hidden sm:block" : "block"} text-xs font-bold text-stone-500`}>
            +{hidden} more
          </span>
        )}
      </div>
    );
  };

  return (
    <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <article className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button type="button" aria-label={view === "week" ? "Previous week" : "Previous month"} onClick={() => move(-1)} className="grid h-10 w-10 place-items-center rounded-xl border border-stone-200 text-stone-600 hover:bg-amber-50">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <h2 className="min-w-0 text-lg font-black text-stone-900 sm:text-xl">{heading}</h2>
            <button type="button" aria-label={view === "week" ? "Next week" : "Next month"} onClick={() => move(1)} className="grid h-10 w-10 place-items-center rounded-xl border border-stone-200 text-stone-600 hover:bg-amber-50">
              <ChevronRight className="h-5 w-5" />
            </button>
            {!sameDay(selected, today) && (
              <button type="button" onClick={() => setSelected(today)} className="rounded-lg px-2 py-1 text-sm font-semibold text-school-red hover:underline">
                Today
              </button>
            )}
          </div>
          <div role="group" aria-label="Calendar view" className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1">
            {[["month", "Month"], ["week", "Week"], ["agenda", "Agenda"]].map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => setView(key)}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${view === key ? "bg-school-red text-white" : "text-stone-600 hover:bg-stone-100"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {view === "month" && (
          <>
            <div className="mt-4 grid grid-cols-7 text-center text-xs font-black uppercase text-stone-500">
              {weekdays.map((day) => <span key={day} className="py-2">{day}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: month.firstWeekday }, (_, index) => <span key={`blank-${index}`} />)}
              {Array.from({ length: month.days }, (_, index) => dayButton({ year: month.year, monthIndex: month.monthIndex, day: index + 1 }, true))}
            </div>
          </>
        )}

        {view === "week" && (
          <div className="mt-4 grid grid-cols-1 gap-1 sm:grid-cols-7">
            {weekDays.map((parts) => (
              <div key={isoDate(parts)} className="min-w-0">
                <p className="py-1 text-center text-xs font-black uppercase text-stone-500">{weekdays[new Date(parts.year, parts.monthIndex, parts.day).getDay()]}</p>
                {dayButton(parts, false)}
              </div>
            ))}
          </div>
        )}

        {view === "agenda" && (
          <div className="mt-4 space-y-3">
            {!agendaDays.length && <p className="py-10 text-center text-sm font-semibold text-stone-500">Nothing scheduled in {month.name}.</p>}
            {agendaDays.map(({ parts, dayItems }) => (
              <div key={isoDate(parts)} className={`rounded-xl border p-3 ${sameDay(parts, selected) ? "border-school-red" : "border-stone-200"}`}>
                <button type="button" onClick={() => setSelected(parts)} className="text-sm font-black text-stone-900 hover:text-school-red">
                  {longDate(parts)}{sameDay(parts, today) ? " · Today" : ""}
                </button>
                <ul className="mt-2 space-y-1.5">
                  {dayItems.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center gap-2 text-sm">
                      <span className={`inline-flex max-w-full items-center gap-1 truncate rounded px-2 py-0.5 text-xs font-bold ${chipClass(item)}`}>
                        {item.kind === "note" && <NotebookPen className="h-3 w-3 shrink-0" aria-hidden="true" />}
                        {item.kind === "note" ? noteTags[item.note.tag].label : calendarKinds[item.kind].label}
                      </span>
                      <button
                        type="button"
                        title={item.tooltip ?? item.title}
                        onClick={() => openItem(item)}
                        className="min-w-0 cursor-pointer truncate text-left font-semibold text-stone-800 hover:text-school-red hover:underline"
                      >
                        {item.title}
                      </button>
                      {item.time && <span className="text-xs text-stone-500">{item.time}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-stone-100 pt-3 text-xs font-semibold text-stone-600" aria-label="Legend">
          {legendKinds.map((kind) => (
            <span key={kind} className="inline-flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${calendarKinds[kind].dot}`} />
              {calendarKinds[kind].label}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <NotebookPen className="h-3.5 w-3.5 text-sky-700" />
            My notes (only you can see them)
          </span>
        </div>
      </article>

      <aside ref={panelRef} className="self-start rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex items-start justify-between gap-3 border-b border-stone-100 p-5">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-school-red">Selected date</p>
            <h2 className="mt-1 text-xl font-black text-stone-900">{longDate(selected)}</h2>
          </div>
          <button type="button" onClick={() => setEditing({ date: isoDate(selected) })} className={`${adminPrimaryButton} inline-flex shrink-0 items-center gap-1.5`}>
            <Plus className="h-4 w-4" /> Add note
          </button>
        </div>
        <div className="space-y-3 p-4">
          {notice && <FeedbackBanner type={notice.type} onDismiss={() => setNotice(null)}>{notice.message}</FeedbackBanner>}
          {loadError && <FeedbackBanner type="error">{loadError}</FeedbackBanner>}
          {selectedItems.map((item) =>
            item.kind === "note" ? (
              <div key={item.id} className={`rounded-xl p-4 ${noteTags[item.note.tag].chip}`}>
                <button
                  type="button"
                  onClick={() => setEditing({ note: item.note })}
                  className="group flex w-full cursor-pointer items-start gap-3 rounded-lg text-left"
                >
                  <NotebookPen className="mt-0.5 h-5 w-5 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-black uppercase">{noteTags[item.note.tag].label}{item.time ? ` · ${item.time}` : ""}</span>
                    <b className="mt-1 block break-words text-sm text-stone-900">{item.title}</b>
                    {item.note.description && <span className="mt-1 block whitespace-pre-wrap break-words text-sm text-stone-700">{item.note.description}</span>}
                  </span>
                  <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 opacity-50 group-hover:opacity-100" />
                </button>
                <div className="mt-3 flex justify-end gap-2">
                  <button type="button" onClick={() => setEditing({ note: item.note })} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-white/60">
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button type="button" onClick={() => setDeleting(item.note)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-school-red hover:bg-white/60">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ) : (
              <button
                key={item.id}
                type="button"
                onClick={() => openItem(item)}
                className="group flex w-full cursor-pointer gap-3 rounded-xl border border-stone-200 p-4 text-left transition hover:border-school-red hover:bg-amber-50"
              >
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${calendarKinds[item.kind].icon}`}>
                  {item.kind === "class" ? <CalendarDays className="h-5 w-5" /> : <Clock3 className="h-5 w-5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-xs font-black uppercase text-school-red">{calendarKinds[item.kind].label}</span>
                  <b className="mt-1 block text-sm text-stone-900">{item.title}</b>
                  <span className="mt-1 block text-xs text-stone-500">{[item.subtitle, item.time].filter(Boolean).join(" • ")}</span>
                </span>
                <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-stone-300 group-hover:text-school-red" />
              </button>
            ),
          )}
          {!selectedItems.length && (
            <div className="py-10 text-center">
              <CalendarDays className="mx-auto h-9 w-9 text-stone-300" />
              <p className="mt-3 text-sm font-bold text-stone-500">{emptyHint}</p>
              <button type="button" onClick={() => setEditing({ date: isoDate(selected) })} className="mt-2 text-sm font-semibold text-school-red hover:underline">
                Add a note for this day
              </button>
            </div>
          )}
        </div>
      </aside>

      {editing && (
        <NoteForm
          note={editing.note}
          defaultDate={editing.date}
          onClose={() => setEditing(null)}
          onSave={async (values) => {
            const saved = await saveNote(values, editing.note?.note_id);
            setEditing(null);
            const [year, monthNumber, day] = saved.note_date.split("-").map(Number);
            setSelected({ year, monthIndex: monthNumber - 1, day });
            setNotice({ type: "success", message: editing.note ? "Note saved." : "Note added." });
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this note?"
        message={deleting ? `“${deleting.title}” will be removed from your calendar. This cannot be undone.` : ""}
        confirmLabel="Delete note"
        processingLabel="Deleting..."
        variant="danger"
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
      {/* An item with no page of its own (a class in a subject this person is
          not in): what is known about it, rather than a card that does
          nothing when pressed. */}
      {showing && (
        <AdminModal
          eyebrow="Calendar"
          title={showing.title}
          onClose={() => setShowing(null)}
          footer={<button type="button" onClick={() => setShowing(null)} className={adminPrimaryButton}>Close</button>}
        >
          <ul className="space-y-2 text-sm text-stone-600">
            {showing.lines.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </AdminModal>
      )}
    </section>
  );
}

function NoteForm({ note, defaultDate, onClose, onSave }) {
  const [form, setForm] = useState({
    title: note?.title ?? "",
    description: note?.description ?? "",
    date: note?.note_date ?? defaultDate,
    time: note?.note_time ?? "",
    tag: note?.tag ?? "reminder",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) return setError("Title is required.");
    if (!form.date) return setError("Date is required.");
    setSaving(true);
    setError("");
    try {
      await onSave({ ...form, title: form.title.trim(), description: form.description.trim() });
    } catch (saveError) {
      setError(saveError.response?.data?.message ?? "Failed to save the note.");
      setSaving(false);
    }
  };

  return (
    <AdminModal
      eyebrow="My calendar"
      title={note ? "Edit note" : "Add a note"}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button>
          <button type="submit" form="calendar-note-form" disabled={saving} className={adminPrimaryButton}>{saving ? "Saving..." : note ? "Save note" : "Add note"}</button>
        </>
      }
    >
      <form id="calendar-note-form" onSubmit={submit} className="space-y-3">
        <label className="block text-sm font-semibold text-stone-700">
          Title
          <input maxLength={100} autoFocus value={form.title} onChange={update("title")} className={adminFieldClass} placeholder="e.g. Faculty meeting, Check quizzes" />
          <span className="mt-1 block text-right text-xs font-normal text-stone-500">{form.title.length}/100</span>
        </label>
        <label className="block text-sm font-semibold text-stone-700">
          Description <span className="font-normal text-stone-500">(optional)</span>
          <textarea maxLength={1000} rows={3} value={form.description} onChange={update("description")} className={`${adminFieldClass} resize-none`} />
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="block text-sm font-semibold text-stone-700">
            <label htmlFor="calendar-note-date">Date</label>
            <DateField
              id="calendar-note-date"
              value={form.date}
              onChange={(date) => setForm((current) => ({ ...current, date }))}
            />
          </div>
          <div className="block text-sm font-semibold text-stone-700">
            <label htmlFor="calendar-note-time">Time <span className="font-normal text-stone-500">(optional)</span></label>
            <TimeField
              id="calendar-note-time"
              value={form.time}
              onChange={(time) => setForm((current) => ({ ...current, time }))}
            />
          </div>
          <label className="block text-sm font-semibold text-stone-700">
            Tag
            <select value={form.tag} onChange={update("tag")} className={adminFieldClass}>
              {Object.entries(noteTags).map(([value, tag]) => <option key={value} value={value}>{tag.label}</option>)}
            </select>
          </label>
        </div>
        <p className="text-xs text-stone-500">Only you can see your notes.</p>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{error}</p>}
      </form>
    </AdminModal>
  );
}
