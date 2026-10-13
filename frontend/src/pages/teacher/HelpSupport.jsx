import { useMemo, useRef, useState } from "react";
import { useUnsavedChanges } from "../../contexts/unsavedChanges";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Mail,
  MessageCircle,
  MonitorCog,
  Paperclip,
  Search,
  Send,
  ShieldCheck,
  UsersRound,
  X,
} from "lucide-react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import LegalLinks from "../../components/LegalLinks";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import { useTeacherData } from "../../contexts/teacherData";

const guides = [
  { id: "class", icon: GraduationCap, title: "Manage a class", text: "Open sections and move between workspace tools.", steps: ["Select Classes from the sidebar.", "Choose an assigned subject and section.", "Use the workspace tabs for students, assignments, grades, modules, and announcements."] },
  { id: "grade", icon: ClipboardCheck, title: "Review submissions", text: "Filter work and record grades efficiently.", steps: ["Open Assignments and select a class activity.", "Use the summary cards to filter submitted, late, missing, graded, or ungraded work.", "Open a student submission, enter a score and feedback, then save the grade."] },
  { id: "module", icon: BookOpen, title: "Publish modules", text: "Prepare learning materials for each section.", steps: ["Open Modules and locate the correct subject.", "Choose a section to enter its Class Workspace.", "Review each module and use the publish control when the material is ready."] },
  { id: "community", icon: UsersRound, title: "Moderate Peer Learning", text: "Keep school-wide discussions safe and academic.", steps: ["Open Peer Learning from the sidebar.", "Review posts and expand their comments when needed.", "Use Remove on inappropriate content. Teacher moderation can remove any post or comment."] },
];

const faqs = [
  ["How do I see only work that still needs grading?", "Open Assignments, then select the To Grade summary card. Inside an assignment, select Ungraded to narrow the student submission list further."],
  ["Can I open a specific section without losing my selected subject?", "Yes. Classes and all teacher overview pages preserve the selected subject and section when opening the Class Workspace."],
  ["Where can I post a reminder for one section?", "Open the section's Class Workspace and select Announcements. Enter the title and message, then post it to that class."],
  ["Why can a student not see a module yet?", "Check the Modules tab and confirm that the module is marked Published rather than Draft."],
  ["Can teachers remove inappropriate Peer Learning content?", "Yes. Teacher accounts have moderator controls that can remove any post or comment from the learning community."],
  ["How do I create a class group chat?", "Open Messages and select Create group. Choose the participating students, add a group name, and create the teacher-managed conversation."],
  ["When do profile changes take effect?", "Saved profile updates appear immediately in your current TraiSki session. Contact the ICT Support Desk if an official school record also needs correction."],
];

const supportContacts = [
  ["ICT Support Desk", "Portal access, display errors, uploads", "ictsupport@srtvhs.edu.ph", MonitorCog],
  ["SHS Coordinator", "Classes, schedules, and faculty records", "shscoordinator@srtvhs.edu.ph", GraduationCap],
  ["Guidance Office", "Learner welfare and sensitive concerns", "guidance@srtvhs.edu.ph", ShieldCheck],
];

function TeacherHelpSupport({ onNavigate }) {
  const { actions } = useTeacherData();
  const [query, setQuery] = useState("");
  const [activeGuide, setActiveGuide] = useState(guides[0].id);
  const [openFaq, setOpenFaq] = useState(0);
  const [attachment, setAttachment] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmingRequest, setConfirmingRequest] = useState(false);
  const [form, setForm] = useState({ category: "Technical issue", priority: "Normal", subject: "", details: "" });
  useUnsavedChanges(
    Boolean(form.subject.trim() || form.details.trim() || attachment),
  );
  const fileInputRef = useRef(null);
  const visibleFaqs = useMemo(() => faqs.filter(([question, answer]) => !query.trim() || `${question} ${answer}`.toLowerCase().includes(query.trim().toLowerCase())), [query]);
  const selectedGuide = guides.find((guide) => guide.id === activeGuide) ?? guides[0];

  const submitRequest = () => {
    if (!form.subject.trim() || !form.details.trim()) return;
    setConfirmingRequest(true);
  };

  const confirmRequest = async () => {
    const urgent = form.priority.startsWith("Urgent");
    try {
      await actions.submitConcern({
        category: form.category,
        subject: form.subject.trim(),
        details: urgent ? `[${form.priority}] ${form.details.trim()}` : form.details.trim(),
        priority: form.priority === "Normal" ? "normal" : "high",
      });
      setSubmitted(true);
      setSubmitError("");
      setForm({ category: "Technical issue", priority: "Normal", subject: "", details: "" });
      setAttachment(null);
      setConfirmingRequest(false);
    } catch (error) {
      setSubmitted(false);
      setSubmitError(error.message);
      setConfirmingRequest(false);
    }
  };

  return (
    <div className="space-y-5">
      <TeacherPageHeader eyebrow="Faculty assistance" title="Help & Support" description="Find teacher portal guides, troubleshoot common concerns, and contact the correct SRTVHS support team." action={<div className="rounded-xl border border-white/20 bg-white/10 px-5 py-3"><span className="flex items-center gap-2 text-sm font-black"><CheckCircle2 className="h-5 w-5 text-emerald-300" />All systems operational</span><span className="mt-1 block text-xs text-red-100">Last checked just now</span></div>} />

      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"><label className="flex items-center gap-3 rounded-xl bg-stone-100 px-4 py-3"><Search className="h-5 w-5 text-stone-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search teacher guides and frequently asked questions" className="min-w-0 flex-1 bg-transparent text-sm outline-none" /></label></section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">{guides.map((guide) => { const Icon = guide.icon; const active = guide.id === activeGuide; return <button key={guide.id} type="button" onClick={() => setActiveGuide(guide.id)} className={`rounded-2xl border p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${active ? "border-school-red bg-school-red text-white" : "border-stone-200 bg-white"}`}><span className={`grid h-11 w-11 place-items-center rounded-xl ${active ? "bg-white/15 text-amber-100" : "bg-red-50 text-school-red"}`}><Icon className="h-5 w-5" /></span><h2 className={`mt-4 font-black ${active ? "text-white" : "text-stone-900"}`}>{guide.title}</h2><p className={`mt-2 text-sm leading-5 ${active ? "text-red-100" : "text-stone-500"}`}>{guide.text}</p></button>; })}</section>

      <section className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1fr)_420px]">
        <main className="space-y-5">
          <article className="rounded-2xl border border-stone-200 bg-white shadow-sm"><div className="border-b border-stone-100 px-5 py-4 sm:px-6"><p className="text-xs font-black uppercase tracking-wider text-school-red">Quick walkthrough</p><h2 className="mt-1 text-xl font-black text-stone-900">{selectedGuide.title}</h2><p className="mt-1 text-sm text-stone-500">{selectedGuide.text}</p></div><ol className="space-y-4 p-5 sm:p-6">{selectedGuide.steps.map((step, index) => <li key={step} className="flex gap-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-school-red text-sm font-black text-white">{index + 1}</span><p className="pt-1 text-sm leading-6 text-stone-600">{step}</p></li>)}</ol></article>

          <article className="rounded-2xl border border-stone-200 bg-white shadow-sm"><div className="border-b border-stone-100 px-5 py-4 sm:px-6"><p className="text-xs font-black uppercase tracking-wider text-school-red">Knowledge base</p><h2 className="mt-1 text-xl font-black text-stone-900">Frequently asked questions</h2></div><div className="divide-y divide-stone-100">{visibleFaqs.map(([question, answer], index) => { const isOpen = openFaq === index; return <article key={question}><button type="button" onClick={() => setOpenFaq(isOpen ? null : index)} aria-expanded={isOpen} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-amber-50 sm:px-6"><span className="font-black text-stone-800">{question}</span><ChevronDown className={`h-5 w-5 shrink-0 text-stone-400 transition ${isOpen ? "rotate-180 text-school-red" : ""}`} /></button>{isOpen && <p className="px-5 pb-5 text-sm leading-6 text-stone-600 sm:px-6">{answer}</p>}</article>; })}{!visibleFaqs.length && <div className="p-10 text-center"><CircleHelp className="mx-auto h-9 w-9 text-stone-300" /><p className="mt-3 text-sm font-bold text-stone-500">No help articles match your search.</p></div>}</div></article>

          <article className="rounded-2xl border border-stone-200 bg-white shadow-sm"><div className="border-b border-stone-100 px-5 py-4 sm:px-6"><p className="text-xs font-black uppercase tracking-wider text-school-red">Directory</p><h2 className="mt-1 text-xl font-black text-stone-900">Support contacts</h2></div><div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-3">{supportContacts.map(([name, purpose, email, Icon]) => <article key={name} className="rounded-xl border border-stone-200 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-school-red"><Icon className="h-5 w-5" /></span><h3 className="mt-3 font-black text-stone-900">{name}</h3><p className="mt-1 text-xs leading-5 text-stone-500">{purpose}</p><a href={`mailto:${email}`} className="mt-3 block break-all text-xs font-bold text-school-red hover:underline">{email}</a></article>)}</div></article>
        </main>

        <aside className="h-fit rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="border-b border-stone-100 px-5 py-4">
            <p className="text-xs font-black uppercase tracking-wider text-school-red">Still need help?</p>
            <h2 className="mt-1 text-xl font-black text-stone-900">Submit a support request</h2>
            <p className="mt-1 text-xs text-stone-500">Include the affected class and a clear description so the support team can assist you.</p>
          </div>
          <div className="space-y-4 p-5">
            {submitted && <FeedbackBanner onDismiss={() => setSubmitted(false)}>Request submitted. Support will reply through your faculty email.</FeedbackBanner>}
            {submitError && <FeedbackBanner type="error" onDismiss={() => setSubmitError("")}>{submitError}</FeedbackBanner>}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-1">
              <label className="text-sm font-bold text-stone-700">Category<select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))} className="mt-2 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 outline-none focus:border-school-red"><option>Technical issue</option><option>Classes and sections</option><option>Assignments and grades</option><option>Modules and files</option><option>Account access</option><option>Other concern</option></select></label>
              <label className="text-sm font-bold text-stone-700">Priority<select value={form.priority} onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))} className="mt-2 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 outline-none focus:border-school-red"><option>Normal</option><option>High</option><option>Urgent — class blocked</option></select></label>
            </div>
            <label className="block text-sm font-bold text-stone-700">Subject<input value={form.subject} onChange={(event) => { setSubmitted(false); setForm((current) => ({ ...current, subject: event.target.value })); }} placeholder="Brief summary of the concern" className="mt-2 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 outline-none focus:border-school-red" /></label>
            <label className="block text-sm font-bold text-stone-700">Details<textarea rows="6" value={form.details} onChange={(event) => { setSubmitted(false); setForm((current) => ({ ...current, details: event.target.value })); }} placeholder="Describe what happened, the class affected, and what you already tried." className="mt-2 w-full resize-none rounded-xl border border-stone-200 bg-white px-3 py-2.5 outline-none focus:border-school-red" /></label>
            <input ref={fileInputRef} type="file" accept="image/*,.pdf" className="hidden" onChange={(event) => setAttachment(event.target.files?.[0] ?? null)} />
            {attachment ? <div className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-2.5"><span className="flex min-w-0 items-center gap-2 text-xs font-bold text-stone-600"><Paperclip className="h-4 w-4 shrink-0 text-school-red" /><span className="truncate">{attachment.name}</span></span><button type="button" onClick={() => setAttachment(null)} className="text-stone-400 hover:text-school-red" aria-label="Remove attachment"><X className="h-4 w-4" /></button></div> : <button type="button" onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 text-sm font-bold text-school-red hover:underline"><Paperclip className="h-4 w-4" />Attach screenshot or PDF</button>}
            <button type="button" disabled={!form.subject.trim() || !form.details.trim()} onClick={submitRequest} className="flex w-full items-center justify-center gap-2 rounded-xl bg-school-red px-4 py-3 text-sm font-black text-white hover:bg-school-red-dark disabled:cursor-not-allowed disabled:bg-stone-300"><Send className="h-4 w-4" />Submit request</button>
            <div className="border-t border-stone-100 pt-4"><p className="flex items-center gap-2 text-sm font-bold text-stone-700"><Mail className="h-4 w-4 text-school-red" />support@srtvhs.edu.ph</p><p className="mt-2 flex items-center gap-2 text-xs text-stone-500"><MessageCircle className="h-4 w-4" />Support hours: Monday–Friday, 8:00 AM–5:00 PM</p><p className="mt-3 flex items-center gap-2 text-xs text-stone-500"><FileText className="h-4 w-4" />Keep your subject line for reference when following up.</p></div>
          </div>
        </aside>
      </section>
      <LegalLinks onNavigate={onNavigate} />
      <ConfirmDialog
        open={confirmingRequest}
        title="Submit This Support Request?"
        message={`Your ${form.priority.toLowerCase()} priority “${form.subject || "support"}” concern will be sent to the SRTVHS support team.`}
        confirmLabel="Submit request"
        processingLabel="Submitting..."
        variant="warning"
        onCancel={() => setConfirmingRequest(false)}
        onConfirm={confirmRequest}
      />
    </div>
  );
}

export default TeacherHelpSupport;
