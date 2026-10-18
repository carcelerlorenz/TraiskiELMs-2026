import { useMemo, useState } from "react";
import { useUnsavedChanges } from "../../contexts/unsavedChanges";
import { useStudentData } from "../../contexts/studentData";
import {
  BookOpen,
  ChevronDown,
  CircleHelp,
  Mail,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Upload,
} from "lucide-react";
import LegalLinks from "../../components/LegalLinks";
import {
  ConfirmDialog,
  EmptyState,
  FeedbackBanner,
} from "../../components/UIFeedback";

const faqs = [
  [
    "How do I submit an assignment?",
    "Open a subject, select Assignments, choose the required task, then use Prepare answer to attach your file and submit it for grading.",
  ],
  [
    "Where can I see my scores?",
    "Scores are shown in each subject's Assignments tab (Subjects → choose the subject → Assignments). A dash (–) means the teacher has not graded the work yet.",
  ],
  [
    "Why is my uploaded file not showing?",
    "Check that the selected file format is allowed and within the upload limit. Save it as a draft first, then try submitting again.",
  ],
  [
    "How do I contact my subject teacher?",
    "Open Messages and select your teacher from the conversation list. You can also view teacher details inside the subject workspace.",
  ],
  [
    "How does Peer Learning work?",
    "Peer Learning lets SRTVHS students ask academic questions, share study tips, comment, and react. Posts must follow school community guidelines.",
  ],
  [
    "How do I turn notifications off?",
    "Use Do Not Disturb in Messages, mute a specific conversation from its three-dot menu, or mark notifications as read from the Header bell.",
  ],
  [
    "Can I change incorrect student information?",
    "Student records cannot be edited directly. Contact the registrar or submit a support request with the correct information.",
  ],
];

const helpGuides = [
  {
    icon: BookOpen,
    title: "Portal guides",
    text: "Learn how to use courses and assignments.",
    steps: [
      "Open Subjects and choose an enrolled course.",
      "Select Modules or Assignments inside the course workspace.",
      "Review instructions before submitting files for grading.",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Account safety",
    text: "Protect your account and school information.",
    steps: [
      "Never share your school password or verification code.",
      "Log out after using a shared computer.",
      "Report unfamiliar account activity to the school administrator.",
    ],
  },
  {
    icon: MessageCircle,
    title: "Community help",
    text: "Understand Messages and Peer Learning.",
    steps: [
      "Use Messages for direct school-related conversations.",
      "Keep Peer Learning posts academic and respectful.",
      "Use Report when a post or comment violates community rules.",
    ],
  },
];

function HelpSupportPage({ onNavigate }) {
  const { actions } = useStudentData();
  const [search, setSearch] = useState("");
  const [openFaq, setOpenFaq] = useState(0);
  const [form, setForm] = useState({
    category: "Technical issue",
    subject: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmingRequest, setConfirmingRequest] = useState(false);
  const [activeGuide, setActiveGuide] = useState(null);
  useUnsavedChanges(Boolean(form.subject.trim() || form.message.trim()));
  const visibleFaqs = useMemo(
    () =>
      faqs.filter(([question, answer]) =>
        `${question} ${answer}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [search],
  );

  const submitRequest = () => {
    if (!form.subject.trim() || !form.message.trim()) return;
    setConfirmingRequest(true);
  };

  const confirmRequest = async () => {
    try {
      await actions.submitConcern({
        category: form.category,
        subject: form.subject.trim(),
        details: form.message.trim(),
        priority: "normal",
      });
      setSubmitted(true);
      setSubmitError("");
      setForm({ category: "Technical issue", subject: "", message: "" });
      setConfirmingRequest(false);
    } catch (error) {
      setSubmitted(false);
      setSubmitError(error.message);
      setConfirmingRequest(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl bg-school-red px-4 py-5 text-white shadow-lg sm:px-8 sm:py-7">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-school-gold/20 blur-2xl" />
        <div className="relative">
          <div className="flex items-center gap-2 text-amber-100">
            <CircleHelp className="h-5 w-5" />
            <span className="text-xs font-black uppercase tracking-widest">
              Student Assistance
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-black sm:text-3xl">Help & Support</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-red-100">
            Find answers, troubleshoot portal concerns, or send a request to the
            SRTVHS support team.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-xl font-black text-stone-900">
              Frequently Asked Questions
            </h2>
            <label className="mt-4 flex items-center gap-2 rounded-xl bg-stone-100 px-3 py-2.5 text-stone-500">
              <Search className="h-4 w-4" />
              <input
                aria-label="Search help topics"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search help topics"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </label>
            <div className="mt-4 space-y-2">
              {visibleFaqs.map(([question, answer], index) => (
                <div
                  key={question}
                  className="overflow-hidden rounded-xl border border-stone-200"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left font-bold text-stone-800 hover:bg-amber-50"
                  >
                    <span>{question}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-school-red transition ${openFaq === index ? "rotate-180" : ""}`}
                    />
                  </button>
                  {openFaq === index && (
                    <p className="border-t border-stone-100 bg-stone-50/70 px-4 py-3 text-sm leading-6 text-stone-600">
                      {answer}
                    </p>
                  )}
                </div>
              ))}
              {!visibleFaqs.length && <EmptyState compact icon={CircleHelp} title="No help topics match your search" description="Try a shorter keyword or clear the search to view every help topic." />}
            </div>
          </article>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {helpGuides.map((guide, index) => {
              const Icon = guide.icon;
              return (
                <button
                  key={guide.title}
                  type="button"
                  onClick={() =>
                    setActiveGuide(activeGuide === index ? null : index)
                  }
                  className={`rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-school-red/40 hover:shadow-md ${activeGuide === index ? "border-school-red ring-2 ring-school-red/10" : "border-stone-200"}`}
                >
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-red-50 text-school-red">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="mt-3 block font-black text-stone-900">
                    {guide.title}
                  </span>
                  <span className="mt-1 block text-sm leading-5 text-stone-500">
                    {guide.text}
                  </span>
                  <span className="mt-3 block text-xs font-black text-school-red">
                    {activeGuide === index ? "Close guide ↑" : "Open guide →"}
                  </span>
                </button>
              );
            })}
          </div>
          {activeGuide !== null && (
            <article className="rounded-2xl border border-school-red/30 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-red-50 text-school-red">
                  {(() => {
                    const Icon = helpGuides[activeGuide].icon;
                    return <Icon className="h-5 w-5" />;
                  })()}
                </span>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-school-red">
                    Quick guide
                  </p>
                  <h3 className="font-black text-stone-900">
                    {helpGuides[activeGuide].title}
                  </h3>
                </div>
              </div>
              <ol className="mt-4 space-y-3">
                {helpGuides[activeGuide].steps.map((step, index) => (
                  <li
                    key={step}
                    className="flex gap-3 text-sm leading-6 text-stone-600"
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-school-red text-xs font-black text-white">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </article>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="border-b border-stone-100 px-5 py-4">
            <p className="text-xs font-black uppercase tracking-wider text-school-red">
              Still need help?
            </p>
            <h2 className="mt-1 text-xl font-black text-stone-900">
              Contact Support
            </h2>
          </div>
          <div className="space-y-4 p-5">
            {submitted && (
              <FeedbackBanner onDismiss={() => setSubmitted(false)}>
                Request submitted. Support will reply through your school email.
              </FeedbackBanner>
            )}
            {submitError && (
              <FeedbackBanner type="error" onDismiss={() => setSubmitError("")}>
                {submitError}
              </FeedbackBanner>
            )}
            <label className="block text-sm font-bold text-stone-700">
              Category
              <select
                value={form.category}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    category: event.target.value,
                  }))
                }
                className="mt-2 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 outline-none focus:border-school-red"
              >
                <option>Technical issue</option>
                <option>Assignment submission</option>
                <option>Student information</option>
                <option>Account access</option>
                <option>Other concern</option>
              </select>
            </label>
            <label className="block text-sm font-bold text-stone-700">
              Subject
              <input
                value={form.subject}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    subject: event.target.value,
                  }))
                }
                className="mt-2 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 outline-none focus:border-school-red"
                placeholder="Briefly describe the concern"
              />
            </label>
            <label className="block text-sm font-bold text-stone-700">
              Details
              <textarea
                value={form.message}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    message: event.target.value,
                  }))
                }
                rows="5"
                className="mt-2 w-full resize-none rounded-xl border border-stone-200 bg-white px-3 py-2.5 outline-none focus:border-school-red"
                placeholder="What happened, and what have you tried?"
              />
            </label>
            <button
              type="button"
              className="flex items-center gap-2 text-sm font-bold text-school-red hover:underline"
            >
              <Upload className="h-4 w-4" /> Attach screenshot
            </button>
            <button
              type="button"
              onClick={submitRequest}
              disabled={!form.subject.trim() || !form.message.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-school-red px-4 py-3 text-sm font-black text-white hover:bg-school-red-dark disabled:cursor-not-allowed disabled:bg-stone-300"
            >
              <Send className="h-4 w-4" /> Submit request
            </button>
            <div className="border-t border-stone-100 pt-4">
              <p className="flex items-center gap-2 text-sm font-bold text-stone-700">
                <Mail className="h-4 w-4 text-school-red" />{" "}
                support@srtvhs.edu.ph
              </p>
              <p className="mt-2 text-xs text-stone-500">
                Support hours: Monday–Friday, 8:00 AM–5:00 PM
              </p>
            </div>
          </div>
        </aside>
      </section>
      <LegalLinks onNavigate={onNavigate} />
      <ConfirmDialog
        open={confirmingRequest}
        title="Submit This Support Request?"
        message={`Your “${form.subject || "support"}” concern will be sent to the SRTVHS support team under ${form.category}.`}
        confirmLabel="Submit request"
        processingLabel="Submitting..."
        variant="warning"
        onCancel={() => setConfirmingRequest(false)}
        onConfirm={confirmRequest}
      />
    </div>
  );
}

export default HelpSupportPage;
