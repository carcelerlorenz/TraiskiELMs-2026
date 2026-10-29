import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, GalleryHorizontal, ImageUp, Pencil, Plus, Trash2 } from "lucide-react";
import {
  AdminEmptyState,
  AdminModal,
  AdminPageHeader,
  AdminStatusBadge,
  adminFieldClass,
  adminPrimaryButton,
  adminSecondaryButton,
} from "../../components/admin/AdminUI";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import DateField from "../../components/DateField";
import SlideCard from "../../components/SlideCard";
import { apiErrorMessage } from "../../utils/adminApi";
import { formatEventDate, slideRequests } from "../../utils/slidesApi";
import { messages } from "../../utils/messages.js";

const maxImageBytes = 2 * 1024 * 1024;
const audienceLabels = { all: "Students and teachers", student: "Students only", teacher: "Teachers only" };
const newSlide = { title: "", details: "", eventDate: "", link: "", audience: "all", showFrom: "", showUntil: "", visible: true };

// Whether students and teachers see the slide today.
function slideState(slide, today) {
  if (!slide.visible) return "Hidden";
  if (slide.showFrom && slide.showFrom > today) return "Scheduled";
  if (slide.showUntil && slide.showUntil < today) return "Ended";
  return "Showing";
}

// School events and news that slide across the top of the student and
// teacher dashboards. Only the admin adds them.
export default function DashboardSlidesAdmin() {
  const [slides, setSlides] = useState([]);
  const [today, setToday] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() =>
    slideRequests.all()
      .then((data) => {
        setSlides(data.slides);
        setToday(data.today);
      })
      .catch((error) => setNotice({ type: "error", text: apiErrorMessage(error, "Failed to load the slides.") }))
      .finally(() => setLoading(false)), []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (slideId, action, success) => {
    setBusyId(slideId);
    try {
      await action();
      await load();
      setNotice(success ? { type: "success", text: success } : null);
    } catch (error) {
      setNotice({ type: "error", text: apiErrorMessage(error, "Action failed.") });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow="Learning content"
        title="Dashboard Slides"
        description="School events and news that slide across the top of every student's and teacher's dashboard, after their greeting. They change every 6 seconds."
        action={<button type="button" onClick={() => setEditing({ ...newSlide })} className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-school-red shadow-sm hover:bg-amber-50"><Plus className="h-4 w-4" /> New slide</button>}
      />
      {notice && <FeedbackBanner type={notice.type} onDismiss={() => setNotice(null)}>{notice.text}</FeedbackBanner>}

      <section className="rounded-2xl border border-stone-200 bg-white shadow-sm">
        <header className="border-b border-stone-100 px-5 py-4">
          <h2 className="text-lg font-semibold text-stone-900">Slides in order</h2>
          <p className="mt-1 text-sm text-stone-500">The greeting always comes first. Use the arrows to change the order.</p>
        </header>
        {!loading && !slides.length && (
          <AdminEmptyState icon={GalleryHorizontal} title="No slides yet" text="Add a school event, like a foundation day or the start of online classes. Dashboards show only the greeting until then." />
        )}
        <ul className="divide-y divide-stone-100">
          {slides.map((slide, position) => {
            const state = slideState(slide, today);
            return (
              <li key={slide.id} className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center">
                <div className="w-full shrink-0 overflow-hidden rounded-xl lg:w-80">
                  <div className="pointer-events-none origin-top-left scale-[0.5] [width:200%] [margin-bottom:-115px]" aria-hidden="true">
                    <SlideCard slide={slide} />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <b className="text-stone-900">{slide.title}</b>
                    <AdminStatusBadge value={state} />
                  </div>
                  <p className="mt-1 text-sm text-stone-500">
                    {audienceLabels[slide.audience]}
                    {slide.eventDate && ` • ${formatEventDate(slide.eventDate)}`}
                  </p>
                  <p className="mt-0.5 text-xs text-stone-400">
                    {slide.showFrom || slide.showUntil ? `Shown ${slide.showFrom ? `from ${slide.showFrom}` : ""}${slide.showFrom && slide.showUntil ? " " : ""}${slide.showUntil ? `until ${slide.showUntil}` : ""}` : "Shown every day"}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1">
                  <button type="button" disabled={busyId === slide.id || position === 0} onClick={() => run(slide.id, () => slideRequests.move(slide.id, "up"))} aria-label={`Move ${slide.title} earlier`} className="rounded-lg p-2 text-stone-500 hover:bg-amber-50 hover:text-school-red disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" disabled={busyId === slide.id || position === slides.length - 1} onClick={() => run(slide.id, () => slideRequests.move(slide.id, "down"))} aria-label={`Move ${slide.title} later`} className="rounded-lg p-2 text-stone-500 hover:bg-amber-50 hover:text-school-red disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                  <button type="button" disabled={busyId === slide.id} onClick={() => run(slide.id, () => slideRequests.save({ ...slide, visible: !slide.visible }), slide.visible ? `${slide.title} is hidden.` : `${slide.title} is showing again.`)} aria-label={slide.visible ? `Hide ${slide.title}` : `Show ${slide.title}`} title={slide.visible ? "Hide" : "Show"} className="rounded-lg p-2 text-stone-500 hover:bg-amber-50 hover:text-school-red">{slide.visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                  <button type="button" onClick={() => setEditing({ ...slide })} aria-label={`Edit ${slide.title}`} className="rounded-lg p-2 text-stone-500 hover:bg-amber-50 hover:text-school-red"><Pencil className="h-4 w-4" /></button>
                  <button type="button" onClick={() => setRemoving(slide)} aria-label={`Delete ${slide.title}`} className="rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-school-red"><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {editing && (
        <SlideForm
          slide={editing}
          onClose={() => setEditing(null)}
          onSaved={async (message) => {
            setEditing(null);
            await load();
            setNotice({ type: "success", text: message });
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(removing)}
        title="Delete this slide?"
        message={`“${removing?.title ?? ""}” will be removed from every dashboard. To bring it back later, hide it instead.`}
        confirmLabel="Delete slide"
        processingLabel="Deleting..."
        variant="danger"
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          const slide = removing;
          setRemoving(null);
          await run(slide.id, () => slideRequests.remove(slide.id), `${slide.title} was deleted.`);
        }}
      />
    </div>
  );
}

function SlideForm({ slide, onClose, onSaved }) {
  const [form, setForm] = useState(slide);
  // undefined: keep the saved picture; null: remove it; a data URL: new picture.
  const [image, setImage] = useState(undefined);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (changes) => setForm((current) => ({ ...current, ...changes }));
  const previewImage = image === undefined ? slide.imageUrl : image;

  const choosePicture = (file) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return setError(messages.fileType);
    if (file.size > maxImageBytes) return setError("Image exceeds 2 MB limit.");
    const reader = new FileReader();
    reader.onload = () => {
      setImage(String(reader.result));
      setError("");
    };
    reader.readAsDataURL(file);
  };

  const save = async () => {
    if (!form.title.trim()) return setError("Title is required.");
    if (form.showFrom && form.showUntil && form.showFrom > form.showUntil) return setError("\"Show until\" must be on or after \"Show from\".");
    setSaving(true);
    setError("");
    try {
      await slideRequests.save(form, image);
      await onSaved(form.id ? `${form.title} was saved.` : `${form.title} was added to the dashboards.`);
    } catch (problem) {
      setError(apiErrorMessage(problem, "Failed to save the slide."));
      setSaving(false);
    }
  };

  return (
    <AdminModal
      wide
      eyebrow={form.id ? "Edit slide" : "New slide"}
      title={form.id ? form.title || "Edit slide" : "Add a school event or news"}
      onClose={onClose}
      footer={<><button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button><button type="button" onClick={save} disabled={saving} className={adminPrimaryButton}>{saving ? "Saving..." : form.id ? "Save slide" : "Add slide"}</button></>}
    >
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-500">Preview</p>
          <SlideCard slide={form} imageUrl={previewImage} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-stone-700 sm:col-span-2">
            Title <span className="font-normal text-stone-500">({form.title.length}/80)</span>
            <input value={form.title} maxLength={80} onChange={(event) => set({ title: event.target.value })} placeholder="e.g. Foundation Day Celebration" className={adminFieldClass} />
          </label>
          <label className="text-sm font-semibold text-stone-700 sm:col-span-2">
            Details <span className="font-normal text-stone-500">(optional, {form.details.length}/200)</span>
            <textarea rows="2" value={form.details} maxLength={200} onChange={(event) => set({ details: event.target.value })} placeholder="e.g. Wear your PE uniform. Program starts at 8:00 AM in the covered court." className={`${adminFieldClass} resize-none`} />
          </label>
          <div className="text-sm font-semibold text-stone-700">
            <label htmlFor="slide-event-date">Event date <span className="font-normal text-stone-500">(optional)</span></label>
            <DateField id="slide-event-date" value={form.eventDate} onChange={(eventDate) => set({ eventDate })} />
          </div>
          <label className="text-sm font-semibold text-stone-700">
            Who sees it
            <select value={form.audience} onChange={(event) => set({ audience: event.target.value })} className={adminFieldClass}>
              {Object.entries(audienceLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <div className="text-sm font-semibold text-stone-700">
            <label htmlFor="slide-show-from">Show from <span className="font-normal text-stone-500">(optional)</span></label>
            <DateField id="slide-show-from" value={form.showFrom} max={form.showUntil || undefined} onChange={(showFrom) => set({ showFrom })} />
          </div>
          <div className="text-sm font-semibold text-stone-700">
            <label htmlFor="slide-show-until">Show until <span className="font-normal text-stone-500">(optional)</span></label>
            <DateField id="slide-show-until" value={form.showUntil} min={form.showFrom || undefined} onChange={(showUntil) => set({ showUntil })} />
          </div>
          <label className="text-sm font-semibold text-stone-700 sm:col-span-2">
            Link for "Learn more" <span className="font-normal text-stone-500">(optional, like the school's Facebook post)</span>
            <input maxLength={500} value={form.link} inputMode="url" onChange={(event) => set({ link: event.target.value })} placeholder="https://www.facebook.com/..." className={adminFieldClass} />
          </label>
          <div className="text-sm font-semibold text-stone-700 sm:col-span-2">
            Picture <span className="font-normal text-stone-500">(optional; a wide photo works best, JPG, PNG or WebP under 2 MB)</span>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <label className={`${adminSecondaryButton} flex cursor-pointer items-center gap-2`}>
                <ImageUp className="h-4 w-4" /> {previewImage ? "Change picture" : "Add picture"}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label="Slide picture" onChange={(event) => { choosePicture(event.target.files?.[0]); event.target.value = ""; }} />
              </label>
              {previewImage && <button type="button" onClick={() => setImage(null)} className="rounded-lg px-3 py-2 text-sm font-semibold text-stone-500 hover:bg-red-50 hover:text-school-red">Remove picture</button>}
              {!previewImage && <span className="text-xs font-normal text-stone-500">Without a picture the slide uses the school colors.</span>}
            </div>
          </div>
        </div>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{error}</p>}
      </div>
    </AdminModal>
  );
}
