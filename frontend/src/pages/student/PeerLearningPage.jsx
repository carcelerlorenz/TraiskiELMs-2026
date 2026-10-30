import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  Flag,
  Lightbulb,
  MessageCircle,
  Plus,
  Search,
  Send,
  Sparkles,
  ThumbsUp,
  Trash2,
  UsersRound,
  X,
} from "lucide-react";
import useCurrentTime from "../../hooks/useCurrentTime";
import useVisibleInterval from "../../hooks/useVisibleInterval";
import { formatRelativeTime } from "../../utils/dateTime";
import { ConfirmDialog, EmptyState, FeedbackBanner } from "../../components/UIFeedback";
import { apiErrorMessage, discussionRequests } from "../../utils/sharedApi";
import { useUnsavedChanges } from "../../contexts/unsavedChanges";
import UserAvatar from "../../components/UserAvatar";
import { messages } from "../../utils/messages.js";

// Subject filter option for the subjects the user teaches or is enrolled in.
const MY_SUBJECTS = "My subjects";

const typeStyles = {
  Question: "bg-red-50 text-school-red",
  "Study Tip": "bg-amber-100 text-amber-800",
  Resource: "bg-emerald-50 text-emerald-700",
  Idea: "bg-violet-50 text-violet-700",
};


// The signed-in user's id, saved at login.
function currentUserId() {
  try {
    const user = JSON.parse(localStorage.getItem("user"));
    return user?.user_id ?? user?.id ?? null;
  } catch {
    return null;
  }
}

function toDiscussion(row, myId) {
  const comments = row.replies.map((reply) => ({
    id: reply.reply_id,
    author: reply.author_name,
    authorId: reply.user_id,
    text: reply.content,
    helpful: Boolean(reply.helpful),
    // Who took the comment down ("author", "teacher", "moderator" or
    // "review"); null while it is visible.
    removed: reply.removed ?? null,
    approvedBy: reply.approved_by_name ?? null,
    mine: reply.user_id === myId,
    byTeacher: reply.author_role === "teacher",
    reported: Boolean(reply.reported),
    openReports: Number(reply.open_reports ?? 0),
  }));
  const openReports = Number(row.open_reports ?? 0) + comments.reduce((sum, comment) => sum + comment.openReports, 0);
  return {
    id: row.discussion_id,
    author: row.author_name,
    authorId: row.created_by,
    section: row.author_section,
    subject: row.subject_name,
    type: row.type,
    title: row.title,
    body: row.content,
    tags: row.tags ?? "",
    // Who the post is for: "all", "students", "teachers" or "section" (then
    // audienceSection names it). Only a teacher can post anything but "all".
    audience: row.audience ?? "all",
    audienceSection: row.audience_section ?? null,
    createdAt: new Date(row.created_at).getTime(),
    helpful: Number(row.helpful_count),
    liked: Boolean(row.liked),
    reported: Boolean(row.reported),
    mine: row.created_by === myId,
    byTeacher: row.author_role === "teacher",
    // Only on your own post: "pending" (waiting for an admin) or "rejected".
    approval: row.approval ?? null,
    reviewNote: row.review_note ?? null,
    openReports,
    comments,
    // Solved only when a teacher approved an answer, so a wrong answer that
    // the asker liked is never shown as correct.
    solved: comments.some((comment) => !comment.removed && comment.approvedBy),
    activeComments: comments.filter((comment) => !comment.removed).length,
  };
}

const emptyDiscussion = { subject: "", type: "Question", title: "", body: "", tags: "", audience: "all", sectionId: "" };

// The audience choices every teacher has, before their own sections. The
// value is what the server stores.
const audienceChoices = [
  { value: "all", label: "Everyone in this subject" },
  { value: "students", label: "Students only" },
  { value: "teachers", label: "Teachers only" },
];

// The chip on a post that is not for everyone.
const audienceLabel = (discussion) => {
  if (discussion.audience === "students") return "For students";
  if (discussion.audience === "teachers") return "For teachers";
  if (discussion.audience === "section") return `For ${discussion.audienceSection ?? "one section"}`;
  return null;
};

// How long a banner stays before clearing itself: "Posted." and the rest go
// on their own, the error stays a little longer so it can be read.
const noticeMs = 10000;
const errorNoticeMs = 12000;

function PeerLearningPage({ role = "student" }) {
  const currentTime = useCurrentTime();
  const isTeacher = role === "teacher";
  const [myId] = useState(currentUserId);
  const [subjectRows, setSubjectRows] = useState([]);
  const [discussions, setDiscussions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState("All subjects");
  const [selectedType, setSelectedType] = useState("All");
  const [answerFilter, setAnswerFilter] = useState("All answers");
  const [search, setSearch] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [expandedComments, setExpandedComments] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [newDiscussion, setNewDiscussion] = useState(emptyDiscussion);
  const [reportTarget, setReportTarget] = useState(null);
  const [discussionTypes, setDiscussionTypes] = useState([]);
  // A teacher's own sections, which they may address a post to.
  const [sections, setSections] = useState([]);
  const [reportReasons, setReportReasons] = useState([]);
  const [reviewOnly, setReviewOnly] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [pendingAction, setPendingAction] = useState(null);
  const [notice, setNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");
  useUnsavedChanges(
    Boolean(
      (composerOpen &&
        (newDiscussion.title.trim() ||
          newDiscussion.body.trim() ||
          newDiscussion.tags.trim())) ||
        (reportTarget && reportDetails.trim()) ||
        Object.values(commentDrafts).some((value) => value.trim()),
    ),
  );
  const mySubjectNames = useMemo(() => subjectRows.filter((row) => row.mine).map((row) => row.subject_name), [subjectRows]);
  // The user's own subjects first, then the rest of the school's.
  const subjectNames = [
    ...mySubjectNames,
    ...subjectRows.filter((row) => !row.mine).map((row) => row.subject_name),
  ];
  const subjects = ["All subjects", ...(mySubjectNames.length ? [MY_SUBJECTS] : []), ...subjectNames];

  const applyData = useCallback(
    (data) => {
      setSubjectRows(data.subjects);
      setDiscussionTypes(data.types);
      setSections(data.sections ?? []);
      setReportReasons(data.reportReasons);
      setDiscussions(data.discussions.map((row) => toDiscussion(row, myId)));
      setLoading(false);
    },
    [myId],
  );
  // The shownAt counters change on every message, so the same one twice over
  // still restarts the timer below.
  const [noticeShownAt, setNoticeShownAt] = useState(0);
  const showNotice = useCallback((message) => {
    setNotice(message);
    setNoticeShownAt((count) => count + 1);
  }, []);
  const [errorShownAt, setErrorShownAt] = useState(0);
  const showError = useCallback((error) => {
    setNotice("");
    setErrorNotice(apiErrorMessage(error, messages.connection));
    setErrorShownAt((count) => count + 1);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), noticeMs);
    return () => window.clearTimeout(timer);
  }, [notice, noticeShownAt]);

  useEffect(() => {
    if (!errorNotice) return undefined;
    const timer = window.setTimeout(() => setErrorNotice(""), errorNoticeMs);
    return () => window.clearTimeout(timer);
  }, [errorNotice, errorShownAt]);
  const reload = useCallback(() => discussionRequests.list().then(applyData, showError), [applyData, showError]);

  useEffect(() => {
    discussionRequests.list().then(applyData, showError);
  }, [applyData, showError]);
  // Other people's posts and replies appear without reloading the page: every
  // 30 seconds while the tab is in front, and on coming back to it. A failed
  // check keeps what is shown.
  useVisibleInterval(useCallback(() => discussionRequests.list().then(applyData, () => {}), [applyData]), 30_000);

  // Runs a change, then reloads; shows the server's message if it fails.
  // successMessage may be a function of the response.
  const run = async (request, successMessage) => {
    try {
      const response = await request();
      setErrorNotice("");
      const message = typeof successMessage === "function" ? successMessage(response) : successMessage;
      if (message) showNotice(message);
      await reload();
      return true;
    } catch (error) {
      showError(error);
      return false;
    }
  };

  const reportedItems = useMemo(
    () =>
      Object.fromEntries(
        discussions.flatMap((discussion) => [
          [`post-${discussion.id}`, discussion.reported],
          ...discussion.comments.map((comment) => [`comment-${discussion.id}-${comment.id}`, comment.reported]),
        ]),
      ),
    [discussions],
  );

  const trendingSubjects = useMemo(
    () =>
      Object.entries(
        discussions.reduce((counts, discussion) => {
          counts[discussion.subject] = (counts[discussion.subject] ?? 0) + 1;
          return counts;
        }, {}),
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3),
    [discussions],
  );

  const visibleDiscussions = useMemo(() => discussions.filter((discussion) => {
    const matchesSubject =
      selectedSubject === "All subjects" ||
      (selectedSubject === MY_SUBJECTS ? mySubjectNames.includes(discussion.subject) : discussion.subject === selectedSubject);
    const matchesType = selectedType === "All" || discussion.type === selectedType;
    const matchesAnswer =
      answerFilter === "All answers" ||
      (answerFilter === "Teacher-approved" ? discussion.solved : discussion.type === "Question" && !discussion.solved);
    const query = search.toLowerCase();
    return matchesSubject && matchesType && matchesAnswer && (!reviewOnly || discussion.openReports > 0) && (!query || `${discussion.title} ${discussion.body} ${discussion.author} ${discussion.tags}`.toLowerCase().includes(query));
  }), [answerFilter, discussions, mySubjectNames, reviewOnly, search, selectedSubject, selectedType]);
  const reviewCount = discussions.filter((discussion) => discussion.openReports > 0).length;

  // The sections the teacher may address this post to: their own classes in
  // the subject the post is for.
  const subjectSections = useMemo(() => {
    const subject = subjectRows.find((row) => row.subject_name === newDiscussion.subject);
    return subject ? sections.filter((section) => section.subject_id === subject.subject_id) : [];
  }, [newDiscussion.subject, sections, subjectRows]);

  // Changing the subject drops a section that belongs to another one.
  const chooseAudience = (value) => {
    setNewDiscussion((current) =>
      value.startsWith("section:")
        ? { ...current, audience: "section", sectionId: value.slice("section:".length) }
        : { ...current, audience: value, sectionId: "" },
    );
  };
  const chooseSubject = (subject) => {
    const subjectId = subjectRows.find((row) => row.subject_name === subject)?.subject_id;
    setNewDiscussion((current) => {
      const sectionFits =
        current.audience !== "section" ||
        sections.some((row) => String(row.class_id) === current.sectionId && row.subject_id === subjectId);
      return sectionFits ? { ...current, subject } : { ...current, subject, audience: "all", sectionId: "" };
    });
  };

  const openComposer = () => {
    setNewDiscussion((current) => ({ ...current, subject: current.subject || subjectNames[0] || "" }));
    setComposerOpen(true);
  };

  // One post or reply at a time: a double-click or a second Enter while the
  // first is still saving must not publish it twice.
  const [posting, setPosting] = useState(false);
  const postingRef = useRef(false);
  const once = async (save) => {
    if (postingRef.current) return;
    postingRef.current = true;
    setPosting(true);
    try {
      await save();
    } finally {
      postingRef.current = false;
      setPosting(false);
    }
  };

  const publishDiscussion = () => once(async () => {
    if (!newDiscussion.title.trim() || !newDiscussion.body.trim()) return;
    const subject = subjectRows.find((row) => row.subject_name === newDiscussion.subject) ?? subjectRows[0];
    const ok = await run(
      () => discussionRequests.create({
        subject_id: subject?.subject_id,
        type: newDiscussion.type,
        title: newDiscussion.title.trim(),
        content: newDiscussion.body.trim(),
        tags: newDiscussion.tags.trim(),
        audience: isTeacher ? newDiscussion.audience : "all",
        audience_class_id: newDiscussion.audience === "section" ? Number(newDiscussion.sectionId) : null,
      }),
      (response) => {
        const sent = response?.data?.pending ? "Submitted for approval." : "Posted.";
        return response?.data?.filtered ? `${sent} Blocked words hidden.` : sent;
      },
    );
    if (ok) {
      setNewDiscussion(emptyDiscussion);
      setComposerOpen(false);
    }
  });

  const addComment = (discussionId) => once(async () => {
    const text = commentDrafts[discussionId]?.trim();
    if (!text) return;
    const ok = await run(
      () => discussionRequests.reply(discussionId, text),
      (response) => (response?.data?.filtered ? "Comment posted. Blocked words hidden." : ""),
    );
    if (ok) setCommentDrafts((current) => ({ ...current, [discussionId]: "" }));
  });

  const toggleHelpful = (discussion) => run(() => discussionRequests.toggleLike(discussion.id));

  const approveAnswer = (comment) =>
    run(
      () => discussionRequests.approveAnswer(comment.id, !comment.approvedBy),
      comment.approvedBy ? "Approval removed." : "Answer approved.",
    );
  const markHelpful = (comment) =>
    run(
      () => discussionRequests.setHelpful(comment.id, !comment.helpful),
      comment.helpful ? "Helpful mark removed." : "Marked helpful.",
    );

  const openReport = (target) => {
    setReportTarget(target);
    setReportReason(reportReasons[0] ?? "");
    setReportDetails("");
  };

  const submitReport = () => {
    if (!reportTarget) return;
    setPendingAction({
      type: "report",
      target: reportTarget,
      title: `Submit report for this ${reportTarget.kind}?`,
      message: `Reason: ${reportReason}. The author will not see who reported it.`,
      confirmLabel: "Submit report",
      variant: "warning",
    });
  };

  const deletePost = (discussion) => {
    if (!isTeacher && !discussion.mine) return;
    setPendingAction({
      type: "post",
      discussion,
      title: isTeacher && !discussion.mine ? "Remove this discussion?" : "Delete your discussion?",
      message: isTeacher && !discussion.mine
        ? "The discussion and its comments will be hidden."
        : "The discussion and its comments will be removed.",
      confirmLabel: isTeacher && !discussion.mine ? "Remove discussion" : "Delete discussion",
      variant: "danger",
    });
  };

  // A teacher keeps a reported discussion and closes its reports.
  const keepDiscussion = (discussion) =>
    setPendingAction({
      type: "resolve",
      discussion,
      title: "Keep this discussion?",
      message: "Its reports will be closed.",
      confirmLabel: "Keep and resolve",
      variant: "success",
    });

  const deleteComment = (discussionId, comment) => {
    if (!isTeacher && !comment.mine) return;
    setPendingAction({
      type: "comment",
      discussionId,
      comment,
      title: isTeacher && !comment.mine ? "Remove this comment?" : "Delete your comment?",
      message: "The comment will be removed.",
      confirmLabel: isTeacher && !comment.mine ? "Remove comment" : "Delete comment",
      variant: "danger",
    });
  };

  const applyConfirmedAction = async () => {
    if (pendingAction.type === "report") {
      const { target } = pendingAction;
      const ok = await run(
        () => discussionRequests.report({
          discussion_id: target.discussionId,
          reply_id: target.replyId ?? null,
          reason: reportReason,
          details: reportDetails.trim(),
        }),
        "Report submitted.",
      );
      if (ok) setReportTarget(null);
    } else if (pendingAction.type === "resolve") {
      await run(() => discussionRequests.resolveReports(pendingAction.discussion.id), "Reports resolved.");
    } else if (pendingAction.type === "post") {
      await run(() => discussionRequests.removeDiscussion(pendingAction.discussion.id), "Discussion removed.");
    } else {
      await run(() => discussionRequests.removeReply(pendingAction.comment.id), "Comment removed.");
    }
    setPendingAction(null);
  };

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl bg-school-red px-4 py-5 text-white shadow-lg sm:px-8 sm:py-6">
        <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-school-gold/20 blur-2xl" /><div className="absolute -bottom-24 right-48 h-52 w-52 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div><div className="flex items-center gap-2 text-amber-100"><UsersRound className="h-5 w-5" /><span className="text-xs font-black uppercase tracking-widest">SRTVHS Learning Community</span></div><h1 className="mt-2 text-3xl font-black">Peer Learning</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-red-100">{isTeacher ? "Guide academic discussions and moderate posts and comments across the SRTVHS community." : "Ask questions, exchange study strategies, and learn together with students across SRTVHS."}</p>{isTeacher && <span className="mt-3 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-black text-amber-100">Teacher moderator</span>}</div>
          <button type="button" onClick={openComposer} className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-school-gold px-5 py-3 text-sm font-black text-[#292524] shadow-md transition hover:-translate-y-0.5 hover:bg-amber-300"><Plus className="h-5 w-5" /> Start a discussion</button>
        </div>
      </section>
      {notice && <FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner>}
      {errorNotice && <FeedbackBanner type="error" onDismiss={() => setErrorNotice("")}>{errorNotice}</FeedbackBanner>}
      {loading && <FeedbackBanner type="info">Loading discussions...</FeedbackBanner>}

      <section className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1fr)_300px]">
        <main className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_200px_150px_180px]">
              <label className="flex items-center gap-2 rounded-xl bg-stone-100 px-3 py-2.5 text-stone-500"><Search className="h-4 w-4" /><input maxLength={100} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search questions, topics, or students" className="min-w-0 flex-1 bg-transparent text-sm outline-none" /></label>
              <label className="relative"><select value={selectedSubject} onChange={(event) => setSelectedSubject(event.target.value)} className="w-full appearance-none rounded-xl border border-stone-200 bg-white px-3 py-2.5 pr-9 text-sm font-semibold text-stone-700 outline-none focus:border-school-red">{subjects.map((subject) => <option key={subject}>{subject}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-stone-400" /></label>
              <label className="relative"><select value={selectedType} onChange={(event) => setSelectedType(event.target.value)} className="w-full appearance-none rounded-xl border border-stone-200 bg-white px-3 py-2.5 pr-9 text-sm font-semibold text-stone-700 outline-none focus:border-school-red"><option>All</option>{discussionTypes.map((type) => <option key={type}>{type}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-stone-400" /></label>
              <label className="relative"><select aria-label="Answer status" value={answerFilter} onChange={(event) => setAnswerFilter(event.target.value)} className="w-full appearance-none rounded-xl border border-stone-200 bg-white px-3 py-2.5 pr-9 text-sm font-semibold text-stone-700 outline-none focus:border-school-red"><option>All answers</option><option>Teacher-approved</option><option>Not yet approved</option></select><ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-stone-400" /></label>
            </div>
            {isTeacher && <div className="mt-3 flex flex-wrap items-center gap-3"><button type="button" onClick={() => setReviewOnly((current) => !current)} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold ${reviewOnly ? "bg-school-red text-white" : "bg-red-50 text-school-red"}`}><Flag className="h-4 w-4" /> Needs review <span className={`rounded-full px-2 py-0.5 text-xs ${reviewOnly ? "bg-white/20" : "bg-white"}`}>{reviewCount}</span></button><p className="text-xs text-stone-500">Posts and comments that students reported. Keep a post to close its reports, or remove it.</p></div>}
          </div>

          {visibleDiscussions.map((discussion) => (
            <article key={discussion.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:border-school-red/20 hover:shadow-md">
              <div className="p-5 sm:p-6">
                <div className="flex gap-3"><UserAvatar userId={discussion.authorId} name={discussion.author} className="h-11 w-11 bg-school-red text-xs font-black text-white" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-2 gap-y-1"><p className="font-black text-stone-900">{discussion.author}</p><span className="text-xs text-stone-400">• {discussion.section} • {discussion.createdAt ? formatRelativeTime(discussion.createdAt, currentTime.getTime()) : discussion.time}</span></div><div className="mt-2 flex flex-wrap gap-2"><span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-bold text-stone-600">{discussion.subject}</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${typeStyles[discussion.type] ?? "bg-stone-100 text-stone-600"}`}>{discussion.type}</span>{discussion.solved && <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Teacher-approved answer</span>}{!discussion.solved && discussion.type === "Question" && discussion.activeComments > 0 && <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-bold text-stone-500">Not yet checked by a teacher</span>}{discussion.byTeacher && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">Teacher</span>}{audienceLabel(discussion) && <span className="flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700"><UsersRound className="h-3.5 w-3.5" /> {audienceLabel(discussion)}</span>}{isTeacher && discussion.openReports > 0 && <span className="flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-school-red"><Flag className="h-3.5 w-3.5" /> {discussion.openReports} open {discussion.openReports === 1 ? "report" : "reports"}</span>}</div></div></div>
                <h2 className="mt-4 text-lg font-black text-stone-900">{discussion.title}</h2><p className="mt-2 text-sm leading-6 text-stone-600">{discussion.body}</p>
              </div>
              {discussion.approval ? (
                <div className={`flex flex-wrap items-center gap-2 border-t px-4 py-3 text-sm sm:px-6 ${discussion.approval === "pending" ? "border-sky-100 bg-sky-50 text-sky-900" : "border-stone-200 bg-stone-50 text-stone-700"}`}>
                  {discussion.approval === "pending" ? <><Clock className="h-4 w-4 shrink-0" /><b>Pending approval.</b> Visible only to you.</> : <><b>Declined.</b>{discussion.reviewNote && <span>Reason: {discussion.reviewNote}</span>}</>}
                  <button type="button" onClick={() => deletePost(discussion)} className="ml-auto flex items-center gap-2 rounded-lg px-3 py-2 font-bold text-stone-500 hover:bg-red-50 hover:text-school-red"><Trash2 className="h-4 w-4" />Delete</button>
                </div>
              ) : (
              <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 px-3 py-3 sm:px-5">
                <button type="button" onClick={() => toggleHelpful(discussion)} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold transition ${discussion.liked ? "bg-red-50 text-school-red" : "text-stone-500 hover:bg-stone-100"}`}><ThumbsUp className={`h-4 w-4 ${discussion.liked ? "fill-school-red" : ""}`} /> Helpful <span>{discussion.helpful}</span></button>
                <button type="button" onClick={() => setExpandedComments((current) => ({ ...current, [discussion.id]: !current[discussion.id] }))} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-stone-500 hover:bg-stone-100"><MessageCircle className="h-4 w-4" /> Comments {discussion.activeComments}</button>
                <div className="ml-auto flex items-center gap-1">{isTeacher && discussion.openReports > 0 && <button type="button" onClick={() => keepDiscussion(discussion)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-50"><CheckCircle2 className="h-4 w-4" />Keep</button>}{(isTeacher || discussion.mine) && <button type="button" onClick={() => deletePost(discussion)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-stone-400 hover:bg-red-50 hover:text-school-red"><Trash2 className="h-4 w-4" />{isTeacher && !discussion.mine ? "Remove" : "Delete"}</button>}{!isTeacher && <button type="button" disabled={reportedItems[`post-${discussion.id}`]} onClick={() => openReport({ key: `post-${discussion.id}`, kind: "post", label: discussion.title, discussionId: discussion.id })} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-stone-400 hover:bg-red-50 hover:text-school-red disabled:cursor-default disabled:text-emerald-600"><Flag className="h-4 w-4" />{reportedItems[`post-${discussion.id}`] ? "Reported" : "Report"}</button>}</div>
              </div>)}
              {expandedComments[discussion.id] && <div className="border-t border-stone-100 bg-stone-50/70 p-4 sm:px-6">{discussion.comments.map((comment) => (
                <Comment
                  key={comment.id}
                  comment={comment}
                  discussion={discussion}
                  isTeacher={isTeacher}
                  reported={reportedItems[`comment-${discussion.id}-${comment.id}`]}
                  onApprove={approveAnswer}
                  onHelpful={markHelpful}
                  onDelete={deleteComment}
                  onReport={openReport}
                />
              ))}<div className="flex gap-2"><input maxLength={1000} value={commentDrafts[discussion.id] ?? ""} onChange={(event) => setCommentDrafts((current) => ({ ...current, [discussion.id]: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") addComment(discussion.id); }} placeholder="Share a helpful response..." className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-school-red" /><button type="button" onClick={() => addComment(discussion.id)} disabled={posting} aria-label="Send reply" className="grid h-10 w-10 place-items-center rounded-xl bg-school-red text-white disabled:cursor-not-allowed disabled:bg-stone-300"><Send className="h-4 w-4" /></button></div></div>}
            </article>
          ))}
          {!visibleDiscussions.length && <div className="rounded-2xl border border-dashed border-stone-300 bg-white"><EmptyState icon={Search} title={discussions.length ? "No discussions match your filters" : "No discussions yet"} description={discussions.length ? "Clear the search or choose different subject and type filters." : "Start the first study discussion for the SRTVHS learning community."} action={!discussions.length ? <button type="button" onClick={openComposer} className="rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-white">Start a discussion</button> : undefined} /></div>}
        </main>

        <aside className="space-y-4">
          <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-school-gold" /><h2 className="font-black text-stone-900">Community pulse</h2></div><div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-xl bg-red-50 p-3"><p className="text-2xl font-black text-school-red">{discussions.length}</p><p className="text-xs text-stone-500">Discussions</p></div><div className="rounded-xl bg-amber-50 p-3"><p className="text-2xl font-black text-amber-700">{discussions.filter((discussion) => discussion.solved).length}</p><p className="text-xs text-stone-500">Questions solved</p></div></div></article>
          <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"><h2 className="font-black text-stone-900">Trending subjects</h2><div className="mt-3 space-y-3">{trendingSubjects.map(([subject, count], index) => <button key={subject} type="button" onClick={() => setSelectedSubject(subject)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-amber-50"><span className="grid h-8 w-8 place-items-center rounded-lg bg-school-red text-xs font-black text-white">{index + 1}</span><span className="min-w-0 flex-1 truncate text-sm font-bold text-stone-700">{subject}</span><span className="text-xs text-stone-400">{count}</span></button>)}</div></article>
          <article className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm"><div className="flex gap-2"><Lightbulb className="h-5 w-5 shrink-0 text-school-red" /><div><h2 className="font-black text-stone-900">Learn together responsibly</h2><p className="mt-2 text-sm leading-6 text-stone-600">Keep discussions academic, explain your reasoning, respect other learners, and never post complete answers to graded assessments.</p></div></div></article>
        </aside>
      </section>

      {composerOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-stone-950/45 p-4 backdrop-blur-sm"><section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-stone-100 px-5 py-4"><div><p className="text-xs font-black uppercase tracking-wider text-school-red">SRTVHS Community</p><h2 className="mt-1 text-xl font-black text-stone-900">Start a study discussion</h2></div><button type="button" onClick={() => setComposerOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg text-stone-500 hover:bg-stone-100"><X className="h-5 w-5" /></button></div><div className="space-y-4 p-5"><div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><label className="text-sm font-bold text-stone-700">Subject<select value={newDiscussion.subject} onChange={(event) => chooseSubject(event.target.value)} className="mt-2 w-full rounded-xl border border-stone-200 px-3 py-2.5 outline-none focus:border-school-red">{subjectNames.map((subject) => <option key={subject}>{subject}</option>)}{!subjectNames.length && <option value="">No subjects available</option>}</select></label><label className="text-sm font-bold text-stone-700">Discussion type<select value={newDiscussion.type} onChange={(event) => setNewDiscussion((current) => ({ ...current, type: event.target.value }))} className="mt-2 w-full rounded-xl border border-stone-200 px-3 py-2.5 outline-none focus:border-school-red">{discussionTypes.map((type) => <option key={type}>{type}</option>)}</select></label></div>{isTeacher && <label className="block text-sm font-bold text-stone-700">Who is this for?<select value={newDiscussion.audience === "section" ? `section:${newDiscussion.sectionId}` : newDiscussion.audience} onChange={(event) => chooseAudience(event.target.value)} className="mt-2 w-full rounded-xl border border-stone-200 px-3 py-2.5 outline-none focus:border-school-red">{audienceChoices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}{subjectSections.length > 0 && <optgroup label="Only one of my sections">{subjectSections.map((section) => <option key={section.class_id} value={`section:${section.class_id}`}>{section.name}</option>)}</optgroup>}</select><span className="mt-1 block text-xs font-normal text-stone-500">{newDiscussion.audience === "all" ? "Everyone who takes this subject sees the post." : newDiscussion.audience === "students" ? "Only students see the post; teachers still moderate it." : newDiscussion.audience === "teachers" ? "Only fellow teachers see the post." : "Only the students of that section see the post."}</span></label>}<label className="block text-sm font-bold text-stone-700">Question or topic<input maxLength={150} value={newDiscussion.title} onChange={(event) => setNewDiscussion((current) => ({ ...current, title: event.target.value }))} placeholder="What would you like to discuss?" className="mt-2 w-full rounded-xl border border-stone-200 px-3 py-2.5 outline-none focus:border-school-red" /></label><label className="block text-sm font-bold text-stone-700">Details<textarea maxLength={3000} value={newDiscussion.body} onChange={(event) => setNewDiscussion((current) => ({ ...current, body: event.target.value }))} rows="5" placeholder="Add context, explain what you tried, or share your learning idea..." className="mt-2 w-full resize-none rounded-xl border border-stone-200 px-3 py-2.5 outline-none focus:border-school-red" /></label><label className="block text-sm font-bold text-stone-700">Tags <span className="font-normal text-stone-400">(optional)</span><input maxLength={100} value={newDiscussion.tags} onChange={(event) => setNewDiscussion((current) => ({ ...current, tags: event.target.value }))} placeholder="e.g. parabola, speech, cells" className="mt-2 w-full rounded-xl border border-stone-200 px-3 py-2.5 outline-none focus:border-school-red" /></label><div className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-stone-600"><BookOpen className="mr-2 inline h-4 w-4 text-school-red" />Posts must be related to learning and follow SRTVHS community guidelines. Bad words are hidden automatically as ****.</div></div><div className="flex justify-end gap-2 border-t border-stone-100 px-5 py-4"><button type="button" onClick={() => setComposerOpen(false)} className="rounded-xl px-4 py-2.5 text-sm font-bold text-stone-500 hover:bg-stone-100">Cancel</button><button type="button" onClick={publishDiscussion} disabled={posting || !newDiscussion.title.trim() || !newDiscussion.body.trim()} className="rounded-xl bg-school-red px-5 py-2.5 text-sm font-black text-white hover:bg-school-red-dark disabled:cursor-not-allowed disabled:bg-stone-300">Publish discussion</button></div></section></div>}
      {reportTarget && <div className="fixed inset-0 z-[70] grid place-items-center bg-stone-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="report-title"><section className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-stone-100 px-5 py-4"><div><p className="text-xs font-black uppercase tracking-wider text-school-red">Community safety</p><h2 id="report-title" className="mt-1 text-xl font-black text-stone-900">Report {reportTarget.kind}</h2></div><button type="button" onClick={() => setReportTarget(null)} className="grid h-9 w-9 place-items-center rounded-lg text-stone-500 hover:bg-stone-100"><X className="h-5 w-5" /></button></div><div className="space-y-4 p-5"><p className="rounded-xl bg-stone-50 px-3 py-2 text-sm font-semibold text-stone-600">{reportTarget.label}</p><label className="block text-sm font-bold text-stone-700">Reason<select value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="mt-2 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 outline-none focus:border-school-red">{reportReasons.map((reason) => <option key={reason}>{reason}</option>)}</select></label><label className="block text-sm font-bold text-stone-700">Additional details <span className="font-normal text-stone-400">(optional)</span><textarea maxLength={500} value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} rows="3" className="mt-2 w-full resize-none rounded-xl border border-stone-200 bg-white px-3 py-2.5 outline-none focus:border-school-red" placeholder="Tell the moderator what happened..." /></label><p className="text-xs leading-5 text-stone-500">Reports are sent to the subject's teachers and the school moderators for review. The author will not see who submitted the report.</p></div><div className="flex justify-end gap-2 border-t border-stone-100 px-5 py-4"><button type="button" onClick={() => setReportTarget(null)} className="rounded-xl px-4 py-2.5 text-sm font-bold text-stone-500 hover:bg-stone-100">Cancel</button><button type="button" onClick={submitReport} className="flex items-center gap-2 rounded-xl bg-school-red px-4 py-2.5 text-sm font-black text-white hover:bg-school-red-dark"><Flag className="h-4 w-4" />Submit report</button></div></section></div>}
      <ConfirmDialog open={Boolean(pendingAction)} title={pendingAction?.title} message={pendingAction?.message} confirmLabel={pendingAction?.confirmLabel} processingLabel="Processing..." variant={pendingAction?.variant} onCancel={() => setPendingAction(null)} onConfirm={applyConfirmedAction} />
    </div>
  );
}

const removedMessages = {
  author: "This comment was deleted.",
  teacher: "This comment was removed by a teacher.",
  moderator: "This comment was removed by a moderator.",
  review: "This comment is hidden while it is being reviewed.",
};

// One comment. A removed comment stays as a placeholder with its author, so
// the conversation still shows who replied there.
function Comment({ comment, discussion, isTeacher, reported, onApprove, onHelpful, onDelete, onReport }) {
  if (comment.removed) {
    return (
      <div className="mb-3 flex gap-3">
        <UserAvatar userId={comment.authorId} name={comment.author} className="h-8 w-8 bg-stone-300 text-xs font-black text-white" />
        <div className="min-w-0 rounded-xl border border-dashed border-stone-200 px-3 py-2">
          <p className="text-xs font-black text-stone-500">{comment.author}</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm italic text-stone-400">
            <Trash2 className="h-3.5 w-3.5 shrink-0" /> {removedMessages[comment.removed] ?? removedMessages.author}
          </p>
        </div>
      </div>
    );
  }
  const reportKey = `comment-${discussion.id}-${comment.id}`;
  return (
    <div className="mb-3 flex gap-3">
      <UserAvatar userId={comment.authorId} name={comment.author} className="h-8 w-8 bg-stone-700 text-xs font-black text-white" />
      <div className={`min-w-0 rounded-xl px-3 py-2 shadow-sm ${comment.approvedBy ? "border border-emerald-600/30 border-l-4 border-l-emerald-600 bg-emerald-50" : "bg-white"}`}>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="flex flex-wrap items-center gap-1.5 text-xs font-black text-stone-800">
            {comment.author}
            {comment.byTeacher && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">Teacher</span>}
            {isTeacher && comment.openReports > 0 && <span className="flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-school-red"><Flag className="h-3 w-3" />Reported</span>}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {isTeacher && (
              <button type="button" onClick={() => onApprove(comment)} className={`flex items-center gap-1 text-xs font-bold ${comment.approvedBy ? "text-emerald-700 hover:text-school-red" : "text-stone-500 hover:text-emerald-700"}`}>
                <CheckCircle2 className="h-3 w-3" />{comment.approvedBy ? "Remove approval" : "Approve answer"}
              </button>
            )}
            {!isTeacher && discussion.mine && !comment.mine && (
              <button type="button" onClick={() => onHelpful(comment)} className="flex items-center gap-1 text-xs font-bold text-stone-500 hover:text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />{comment.helpful ? "Unmark" : "Mark helpful"}
              </button>
            )}
            {(isTeacher || comment.mine) && (
              <button type="button" onClick={() => onDelete(discussion.id, comment)} className="flex items-center gap-1 text-xs font-bold text-stone-500 hover:text-school-red">
                <Trash2 className="h-3 w-3" />{isTeacher && !comment.mine ? "Remove" : "Delete"}
              </button>
            )}
            {!isTeacher && (
              <button type="button" disabled={reported} onClick={() => onReport({ key: reportKey, kind: "comment", label: `Comment by ${comment.author}`, discussionId: discussion.id, replyId: comment.id })} className="flex items-center gap-1 text-xs font-bold text-stone-500 hover:text-school-red disabled:text-emerald-700">
                <Flag className="h-3 w-3" />{reported ? "Reported" : "Report"}
              </button>
            )}
          </div>
        </div>
        <p className="mt-1 text-sm text-stone-600">{comment.text}</p>
        {comment.approvedBy && (
          <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-600/30">
            <CheckCircle2 className="h-3.5 w-3.5" /> Teacher-approved answer · approved by {comment.approvedBy}
          </p>
        )}
        {comment.helpful && <p className="mt-1 text-xs font-bold text-stone-500">Marked helpful by the student who asked</p>}
      </div>
    </div>
  );
}

export default PeerLearningPage;
