import { Megaphone, Send, UsersRound } from "lucide-react";
import { useState } from "react";
import {
  AdminEmptyState,
  adminFieldClass,
  AdminPageHeader,
  AdminPagination,
  adminPrimaryButton,
  AdminStatusBadge,
} from "../../components/admin/AdminUI";
import usePaged from "../../hooks/usePaged";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import { useUnsavedChanges } from "../../contexts/unsavedChanges";

function Announcements({ store }) {
  // Archived classes are closed; only active classes can get an announcement.
  const activeClasses = store.classes.filter((item) => item.status === "Active");
  const pager = usePaged(store.announcements, 8);
  const [form, setForm] = useState({ title: "", message: "", audienceType: "All users", classId: activeClasses[0]?.id ?? "" });
  const [feedback, setFeedback] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const [pendingAnnouncement, setPendingAnnouncement] = useState(null);
  useUnsavedChanges(Boolean(form.title.trim() || form.message.trim()));
  const audience = form.audienceType === "Specific class" ? activeClasses.find((item) => item.id === form.classId)?.name ?? "Specific class" : form.audienceType;
  const requestPublish = () => {
    if (!form.title.trim() || !form.message.trim()) return;
    setPendingAnnouncement({
      title: form.title.trim(),
      message: form.message.trim(),
      audience,
      classId: form.audienceType === "Specific class" ? form.classId : null,
    });
  };
  const publish = async () => {
    if (!pendingAnnouncement) return;
    setPublishing(true);
    try {
      await store.actions.postAnnouncement(pendingAnnouncement);
      setForm((current) => ({ ...current, title: "", message: "" }));
      setFeedback({ type: "success", message: "Announcement posted." });
      setPendingAnnouncement(null);
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
      setPendingAnnouncement(null);
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader eyebrow="Portal communications" title="Announcements" description="Publish targeted portal updates for all users, a role, or a specific class, then review the announcement history." />
      <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.2fr)]">
        <article className="h-fit rounded-2xl border border-stone-200 bg-white shadow-sm">
          <header className="border-b border-stone-100 px-5 py-4"><p className="text-xs font-semibold uppercase tracking-wider text-school-red">New announcement</p><h2 className="mt-1 text-xl font-semibold text-stone-900">Compose update</h2></header>
          <div className="space-y-4 p-5">
            {feedback && <FeedbackBanner type={feedback.type} onDismiss={() => setFeedback(null)}>{feedback.message}</FeedbackBanner>}
            <label className="block text-sm font-semibold text-stone-700">Audience<select value={form.audienceType} onChange={(event) => { setFeedback(null); setForm((current) => ({ ...current, audienceType: event.target.value })); }} className={adminFieldClass}><option>All users</option><option>Students</option><option>Teachers</option><option>Specific class</option></select></label>
            {form.audienceType === "Specific class" && <label className="block text-sm font-semibold text-stone-700">Class<select value={form.classId} onChange={(event) => setForm((current) => ({ ...current, classId: event.target.value }))} className={adminFieldClass}>{activeClasses.map((item) => { const subject = store.subjects.find((entry) => entry.id === item.subjectId); return <option key={item.id} value={item.id}>{item.name} — {subject?.name}</option>; })}</select></label>}
            <label className="block text-sm font-semibold text-stone-700">Title<input maxLength={150} value={form.title} onChange={(event) => { setFeedback(null); setForm((current) => ({ ...current, title: event.target.value })); }} placeholder="Announcement title" className={adminFieldClass} /></label>
            <label className="block text-sm font-semibold text-stone-700">Message<textarea maxLength={2000} rows="6" value={form.message} onChange={(event) => { setFeedback(null); setForm((current) => ({ ...current, message: event.target.value })); }} placeholder="Write the complete portal announcement..." className={`${adminFieldClass} resize-none`} /></label>
            <button type="button" onClick={requestPublish} disabled={publishing || !form.title.trim() || !form.message.trim()} className={`flex w-full items-center justify-center gap-2 ${adminPrimaryButton}`}><Send className="h-4 w-4" />{publishing ? "Publishing..." : "Publish announcement"}</button>
            <p className="text-xs leading-5 text-stone-500">Review the audience and message before publishing. The announcement will also appear in the history.</p>
          </div>
        </article>

        <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <header className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-school-red">Published records</p><h2 className="mt-1 text-xl font-semibold text-stone-900">Announcement history</h2></div><span className="rounded-full bg-red-50 px-3 py-1 text-sm font-semibold text-school-red">{store.announcements.length} posts</span></header>
          <div className="divide-y divide-stone-100">
            {pager.items.map((item) => <article key={item.id} className="flex gap-4 p-5"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-school-red"><Megaphone className="h-5 w-5" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-stone-900">{item.title}</h3><AdminStatusBadge value={item.status} /></div><p className="mt-2 text-sm leading-6 text-stone-600">{item.message}</p><div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-stone-500"><span className="flex items-center gap-1"><UsersRound className="h-3.5 w-3.5" />{item.audience}</span><span>{item.author}</span><span>{item.postedAt}</span></div></div></article>)}
            {!store.announcements.length && <AdminEmptyState icon={Megaphone} title="No announcements yet" text="Published school and class updates will be listed here." />}
          </div>
          <AdminPagination pager={pager} noun="announcements" />
        </article>
      </section>
      <ConfirmDialog
        open={Boolean(pendingAnnouncement)}
        title="Publish this announcement?"
        message={pendingAnnouncement ? `“${pendingAnnouncement.title}” will be published to ${pendingAnnouncement.audience}.` : ""}
        confirmLabel="Publish announcement"
        processingLabel="Publishing..."
        variant="warning"
        onCancel={() => setPendingAnnouncement(null)}
        onConfirm={publish}
      />
    </div>
  );
}

export default Announcements;
