import {
  Archive,
  Check,
  Clock,
  Eye,
  EyeOff,
  Flag,
  MessageCircle,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  AdminEmptyState,
  AdminModal,
  AdminPageHeader,
  AdminStatCard,
  AdminStatusBadge,
  AdminToolbar,
  AdminPagination,
  adminFieldClass,
} from "../../components/admin/AdminUI";
import usePaged from "../../hooks/usePaged";
import TextWithLinks from "../../components/admin/TextWithLinks";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import { plural } from "../../utils/plural";

function getOpenReports(post) {
  const postReports = (post.reportEntries ?? [])
    .filter((report) => report.status !== "Resolved")
    .map((report) => ({ ...report, location: "Post", commentId: null }));
  const commentReports = post.comments.flatMap((comment) =>
    (comment.reportEntries ?? [])
      .filter((report) => report.status !== "Resolved")
      .map((report) => ({
        ...report,
        location: `Comment by ${comment.author}`,
        commentId: comment.id,
      })),
  );
  return [...postReports, ...commentReports];
}

// Words hidden as "****" in Peer Learning. The server does the hiding, in any
// language on the list; see backend/src/utils/profanity.js.
const OTHER_LANGUAGE = "__other__";

function BlockedWords({ store, onNotice, onError }) {
  const [word, setWord] = useState("");
  // A language from the list, or OTHER_LANGUAGE to type a new one.
  const [language, setLanguage] = useState("English");
  const [otherLanguage, setOtherLanguage] = useState("");
  const [formError, setFormError] = useState("");
  const [showList, setShowList] = useState(false);
  const [saving, setSaving] = useState(false);
  const [unblocking, setUnblocking] = useState(null);
  const languages = [...new Set(["English", ...store.blockedWords.map((item) => item.language)])].sort();
  const byLanguage = languages.map((name) => [name, store.blockedWords.filter((item) => item.language === name)]);

  const save = async (action, message) => {
    setSaving(true);
    try {
      await action();
      onNotice(message);
      return true;
    } catch (error) {
      onError(error.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const add = async (event) => {
    event.preventDefault();
    const entry = word.trim();
    const chosenLanguage = language === OTHER_LANGUAGE ? otherLanguage.trim() : language;
    if (!entry) return setFormError("Type the word or phrase to block first.");
    if (!chosenLanguage) return setFormError("Type the name of the language.");
    setFormError("");
    const added = await save(
      () => store.actions.addBlockedWord(entry, chosenLanguage),
      `“${entry}” is now hidden as **** in Peer Learning.`,
    );
    if (added) {
      setWord("");
      // A newly typed language is now in the list; select it for the next word.
      if (language === OTHER_LANGUAGE) {
        setLanguage(chosenLanguage);
        setOtherLanguage("");
      }
    }
  };

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-stone-900">Blocked words <span className="text-sm font-normal text-stone-500">({store.blockedWords.length})</span></h2>
          <p className="mt-1 max-w-2xl text-sm text-stone-500">
            Hidden as **** in Peer Learning posts, comments and tags, also when spelled with symbols or repeated letters (f*ck, sh1t, gagooo). Add words in any language. End a word with * to also block words that start with it (tangina* blocks tanginamo).
          </p>
        </div>
        <button type="button" onClick={() => setShowList((current) => !current)} className="rounded-xl border border-stone-200 px-3 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-50">
          {showList ? "Hide list" : "Show list"}
        </button>
      </div>
      <form onSubmit={add} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_200px_auto] sm:items-end">
        <label className="text-sm font-semibold text-stone-700" htmlFor="blocked-word">
          Word or phrase
          <input maxLength={50}
            id="blocked-word"
            value={word}
            onChange={(event) => {
              setWord(event.target.value);
              setFormError("");
            }}
            maxLength={100}
            placeholder="e.g. tangina*"
            className={adminFieldClass}
          />
        </label>
        <label className="text-sm font-semibold text-stone-700" htmlFor="blocked-word-language">
          Language
          <select
            id="blocked-word-language"
            value={language}
            onChange={(event) => {
              setLanguage(event.target.value);
              setFormError("");
            }}
            className={adminFieldClass}
          >
            {languages.map((name) => <option key={name} value={name}>{name}</option>)}
            <option value={OTHER_LANGUAGE}>Other language…</option>
          </select>
        </label>
        <button type="submit" disabled={saving} className="flex items-center justify-center gap-2 rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark disabled:cursor-wait disabled:opacity-60">
          <Plus className="h-4 w-4" /> {saving ? "Blocking..." : "Block word"}
        </button>
        {language === OTHER_LANGUAGE && (
          <label className="text-sm font-semibold text-stone-700 sm:col-start-2" htmlFor="blocked-word-other-language">
            New language
            <input maxLength={40}
              id="blocked-word-other-language"
              value={otherLanguage}
              onChange={(event) => {
                setOtherLanguage(event.target.value);
                setFormError("");
              }}
              maxLength={40}
              placeholder="e.g. Hiligaynon"
              className={adminFieldClass}
            />
          </label>
        )}
        {formError && <p className="text-sm font-semibold text-school-red sm:col-span-3" role="alert">{formError}</p>}
      </form>
      <ConfirmDialog
        open={Boolean(unblocking)}
        title={`Unblock “${unblocking?.word ?? ""}”?`}
        message="It will show again in Peer Learning posts, comments and tags. You can block it again anytime."
        confirmLabel="Unblock word"
        processingLabel="Unblocking..."
        variant="warning"
        onCancel={() => setUnblocking(null)}
        onConfirm={async () => {
          const item = unblocking;
          setUnblocking(null);
          await save(() => store.actions.removeBlockedWord(item.id), `“${item.word}” is no longer blocked.`);
        }}
      />
      {showList && (
        <div className="mt-4 space-y-3 border-t border-stone-100 pt-4">
          {byLanguage.map(([name, items]) => (
            <div key={name}>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">{name} • {items.length}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {items.map((item) => (
                  <span key={item.id} className="flex items-center gap-1 rounded-full bg-stone-100 py-1 pl-3 pr-1 text-sm text-stone-700">
                    {item.word}
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setUnblocking(item)}
                      aria-label={`Unblock ${item.word}`}
                      className="grid h-6 w-6 place-items-center rounded-full text-stone-400 hover:bg-red-50 hover:text-school-red"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ))}
          {!store.blockedWords.length && <p className="text-sm text-stone-500">No words are blocked yet.</p>}
        </div>
      )}
    </section>
  );
}

function PeerModeration({ store }) {
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("All subjects");
  const [status, setStatus] = useState("All statuses");
  // "all", "waiting" (posts to approve) or "reported"
  const [queue, setQueue] = useState("all");
  const reportedOnly = queue === "reported";
  const [declining, setDeclining] = useState(null);
  const [declineReason, setDeclineReason] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [notice, setNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");
  const selected = store.peerPosts.find((post) => post.id === selectedId);
  const subjects = [
    "All subjects",
    ...new Set(store.peerPosts.map((post) => post.subject)),
  ];
  const isWaiting = (post) => post.status === "Waiting for approval";
  const waitingCount = store.peerPosts.filter(isWaiting).length;
  const reportCount = store.peerPosts.reduce(
    (sum, post) => sum + getOpenReports(post).length,
    0,
  );

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return store.peerPosts.filter(
      (post) =>
        (!term ||
          `${post.author} ${post.subject} ${post.title} ${post.body}`
            .toLowerCase()
            .includes(term)) &&
        (subject === "All subjects" || post.subject === subject) &&
        (status === "All statuses" || post.status === status) &&
        (!reportedOnly || getOpenReports(post).length > 0) &&
        (queue !== "waiting" || post.status === "Waiting for approval"),
    );
  }, [query, queue, reportedOnly, status, store.peerPosts, subject]);
  const pager = usePaged(visible, 8, `${query}|${queue}|${status}|${subject}`);

  const review = async (post, decision, note = "") => {
    setReviewing(true);
    try {
      await store.actions.reviewPost(post.id, decision, note);
      setErrorNotice("");
      setNotice(decision === "approve" ? `“${post.title}” is approved.` : `“${post.title}” is declined.`);
      setDeclining(null);
      setDeclineReason("");
      setSelectedId(null);
    } catch (error) {
      setNotice("");
      setErrorNotice(error.message);
    } finally {
      setReviewing(false);
    }
  };

  const requestPostAction = (post, nextStatus) => {
    const labels = {
      Visible: ["Restore", "This will make the discussion visible again and resolve its open moderation state.", "success"],
      Hidden: ["Hide", "This will remove the discussion from community view while keeping it available to administrators.", "warning"],
      Archived: ["Archive", "This will move the discussion out of the active community feed and keep it in moderation records.", "danger"],
    };
    const [verb, message, variant] = labels[nextStatus];
    setPendingAction({ kind: "post", post, nextStatus, verb, message, variant });
  };

  const requestCommentAction = (post, comment, nextStatus) => {
    const verb = nextStatus === "Visible" ? "Restore and resolve" : nextStatus;
    setPendingAction({
      kind: "comment",
      post,
      comment,
      nextStatus,
      verb,
      message: nextStatus === "Visible"
        ? "This will restore the comment and resolve any open report attached to it."
        : `This will ${nextStatus.toLowerCase()} the comment by ${comment.author} and record the moderation action.`,
      variant: nextStatus === "Visible" ? "success" : nextStatus === "Hidden" ? "warning" : "danger",
    });
  };

  const requestResolveReports = (post) => setPendingAction({
    kind: "reports",
    post,
    verb: "Resolve reports",
    message: "This will close all open reports on this discussion and its comments without deleting the conversation.",
    variant: "success",
  });

  const applyModeration = async () => {
    try {
      if (pendingAction.kind === "reports") {
        await store.actions.resolveAllReports(pendingAction.post.id);
      } else if (pendingAction.kind === "comment") {
        await store.actions.moderateComment(pendingAction.post.id, pendingAction.comment.id, pendingAction.nextStatus);
      } else {
        await store.actions.moderatePost(pendingAction.post.id, pendingAction.nextStatus);
      }
      setErrorNotice("");
      setNotice(`${pendingAction.verb} completed for “${pendingAction.post.title}.”`);
    } catch (error) {
      setNotice("");
      setErrorNotice(error.message);
    }
    setPendingAction(null);
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow="Community safety"
        title="Peer Learning Moderation"
        description="Approve new student posts, review reported posts and comments, and record every administrator decision."
      />
      {notice && <FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner>}
      {errorNotice && <FeedbackBanner type="error" onDismiss={() => setErrorNotice("")}>{errorNotice}</FeedbackBanner>}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          label="Discussions"
          value={store.peerPosts.length}
          icon={MessageCircle}
          onClick={() => setQueue("all")}
        />
        <AdminStatCard
          label="Waiting for approval"
          value={waitingCount}
          icon={Clock}
          onClick={() => setQueue("waiting")}
        />
        <AdminStatCard
          label="Open reports"
          value={reportCount}
          icon={Flag}
          onClick={() => setQueue("reported")}
        />
        <AdminStatCard
          label="Hidden / archived"
          value={
            store.peerPosts.filter((post) =>
              ["Hidden", "Archived"].includes(post.status),
            ).length
          }
          icon={ShieldCheck}
        />
      </section>

      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-3">
          <div className="flex max-w-full flex-wrap gap-1 rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setQueue("all")}
              className={`rounded-lg px-3 py-2 text-sm font-semibold ${queue === "all" ? "bg-school-red text-white" : "text-stone-600"}`}
            >
              All discussions
            </button>
            <button
              type="button"
              onClick={() => setQueue("waiting")}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${queue === "waiting" ? "bg-school-red text-white" : "text-stone-600"}`}
            >
              <Clock className="h-4 w-4" /> Waiting for approval
              {waitingCount > 0 && (
                <span className={`rounded-full px-2 py-0.5 text-xs ${queue === "waiting" ? "bg-white/20" : "bg-school-red text-white"}`}>
                  {waitingCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setQueue("reported")}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${reportedOnly ? "bg-school-red text-white" : "text-stone-600"}`}
            >
              <Flag className="h-4 w-4" /> Reported queue
              {reportCount > 0 && (
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">
                  {reportCount}
                </span>
              )}
            </button>
          </div>
          <p className="text-xs text-stone-500">
            {queue === "waiting" ? "Student posts are seen by others only after approval." : "Reports include posts and comments."}
          </p>
        </div>

        <AdminToolbar
          query={query}
          onQueryChange={setQuery}
          placeholder="Search student, subject, title, or discussion"
        >
          <select
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700"
          >
            {subjects.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700"
          >
            <option>All statuses</option>
            <option>Waiting for approval</option>
            <option>Visible</option>
            <option>Reported</option>
            <option>Hidden</option>
            <option>Archived</option>
            <option>Declined</option>
          </select>
        </AdminToolbar>

        <div className="divide-y divide-stone-100">
          {pager.items.map((post) => {
            const openReports = getOpenReports(post);
            return (
              <article key={post.id} className="p-4 sm:p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <AdminStatusBadge value={post.status} />
                      <span className="text-xs font-semibold text-school-red">
                        {post.subject}
                      </span>
                      {openReports.length > 0 && (
                        <span className="flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-school-red">
                          <Flag className="h-3.5 w-3.5" />
                          {openReports.length} open report
                          {openReports.length === 1 ? "" : "s"}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-3 text-lg font-semibold text-stone-900">
                      {post.title}
                    </h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-stone-600">
                      <TextWithLinks text={post.body} />
                    </p>
                    <p className="mt-3 text-xs text-stone-400">
                      {post.author} • {post.created} • {plural(post.comments.length, "comment")}
                    </p>
                    {post.status === "Declined" && post.reviewNote && (
                      <p className="mt-2 text-xs text-stone-500">Reason: {post.reviewNote}</p>
                    )}
                    {openReports.length > 0 && (
                      <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-school-red">
                          Latest report
                        </p>
                        <p className="mt-1 text-sm font-semibold text-stone-800">
                          {openReports[0].reason} • {openReports[0].location}
                        </p>
                        <p className="mt-1 text-xs text-stone-500">
                          Reported by {openReports[0].reporter} • {openReports[0].created}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button type="button" onClick={() => setSelectedId(post.id)} className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-amber-50 hover:text-school-red">
                      <Eye className="h-4 w-4" /> {isWaiting(post) ? "Read" : "Review"}
                    </button>
                    {isWaiting(post) ? (
                      <>
                        <button type="button" disabled={reviewing} onClick={() => review(post, "approve")} className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 disabled:opacity-60">
                          <Check className="h-4 w-4" /> Approve
                        </button>
                        <button type="button" disabled={reviewing} onClick={() => setDeclining(post)} className="flex items-center gap-1.5 rounded-lg bg-stone-100 px-3 py-2 text-xs font-semibold text-stone-700 disabled:opacity-60">
                          <X className="h-4 w-4" /> Decline
                        </button>
                      </>
                    ) : (
                    <>
                    {openReports.length > 0 && (
                      <button type="button" onClick={() => requestResolveReports(post)} className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                        Resolve reports
                      </button>
                    )}
                    {post.status !== "Hidden" && (
                      <button type="button" onClick={() => requestPostAction(post, "Hidden")} className="flex items-center gap-1.5 rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-800">
                        <EyeOff className="h-4 w-4" /> Hide
                      </button>
                    )}
                    {post.status !== "Archived" && (
                      <button type="button" onClick={() => requestPostAction(post, "Archived")} className="flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">
                        <Archive className="h-4 w-4" /> Archive
                      </button>
                    )}
                    {["Hidden", "Archived"].includes(post.status) && (
                      <button type="button" onClick={() => requestPostAction(post, "Visible")} className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                        Restore
                      </button>
                    )}
                    </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <AdminPagination pager={pager} noun="discussions" />
        {!visible.length && (
          <AdminEmptyState
            icon={reportedOnly ? Flag : queue === "waiting" ? Clock : MessageCircle}
            title={reportedOnly ? "No open reports" : queue === "waiting" ? "No posts to approve" : store.peerPosts.length ? "No discussions match these filters" : "No discussions yet"}
            text={reportedOnly ? "There are no unresolved post or comment reports." : queue === "waiting" ? "New student posts will appear here." : store.peerPosts.length ? "Clear the search or adjust the subject and status filters." : "Peer Learning discussions will appear here when students begin posting."}
          />
        )}
      </section>

      <BlockedWords
        store={store}
        onNotice={(message) => { setErrorNotice(""); setNotice(message); }}
        onError={(message) => { setNotice(""); setErrorNotice(message); }}
      />

      {selected && (
        <AdminModal
          wide
          eyebrow="Moderation review"
          title={selected.title}
          onClose={() => setSelectedId(null)}
          footer={
            isWaiting(selected) ? (
              <>
                <button type="button" disabled={reviewing} onClick={() => setDeclining(selected)} className="rounded-xl bg-stone-100 px-4 py-2.5 text-sm font-semibold text-stone-700">
                  Decline
                </button>
                <button type="button" disabled={reviewing} onClick={() => review(selected, "approve")} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                  Approve post
                </button>
              </>
            ) : (
            <>
              {getOpenReports(selected).length > 0 && (
                <button type="button" onClick={() => requestResolveReports(selected)} className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">
                  Resolve all reports
                </button>
              )}
              <button type="button" onClick={() => requestPostAction(selected, selected.status === "Hidden" ? "Visible" : "Hidden")} className="rounded-xl bg-amber-100 px-4 py-2.5 text-sm font-semibold text-amber-800">
                {selected.status === "Hidden" ? "Restore post" : "Hide post"}
              </button>
              <button type="button" onClick={() => requestPostAction(selected, "Archived")} className="rounded-xl bg-violet-50 px-4 py-2.5 text-sm font-semibold text-violet-700">
                Archive post
              </button>
            </>
            )
          }
        >
          <div className="flex flex-wrap gap-2">
            <AdminStatusBadge value={selected.status} />
            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-600">
              {selected.subject}
            </span>
          </div>
          <p className="mt-4 text-sm font-semibold text-stone-800">
            {selected.author}{" "}
            <span className="font-normal text-stone-400">• {selected.created}</span>
          </p>
          <p className="mt-3 rounded-xl bg-stone-50 p-4 text-sm leading-6 text-stone-600">
            <TextWithLinks text={selected.body} />
          </p>

          {getOpenReports(selected).length > 0 && (
            <section className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4">
              <div className="flex items-center gap-2">
                <Flag className="h-5 w-5 text-school-red" />
                <h3 className="font-semibold text-stone-900">
                  Open report details ({getOpenReports(selected).length})
                </h3>
              </div>
              <div className="mt-3 space-y-2">
                {getOpenReports(selected).map((report) => (
                  <article key={report.id} className="rounded-xl bg-white p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <b className="text-sm text-stone-800">{report.reason}</b>
                      <span className="text-xs font-semibold text-school-red">
                        {report.location}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-stone-600">{report.details}</p>
                    <p className="mt-2 text-xs text-stone-400">
                      Reported by {report.reporter} • {report.created}
                    </p>
                    {report.commentId && (
                      <button type="button" onClick={() => requestCommentAction(selected, selected.comments.find((comment) => comment.id === report.commentId), "Visible")} className="mt-3 text-xs font-semibold text-emerald-700 hover:underline">
                        Resolve this comment report
                      </button>
                    )}
                  </article>
                ))}
              </div>
            </section>
          )}

          <div className="mt-5">
            <h3 className="font-semibold text-stone-900">
              Comments ({selected.comments.length})
            </h3>
            <div className="mt-3 space-y-2">
              {selected.comments.map((comment) => (
                <article key={comment.id} className="rounded-xl border border-stone-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-stone-800">{comment.author}</p>
                    <AdminStatusBadge value={comment.status} />
                  </div>
                  <p className="mt-2 text-sm text-stone-600"><TextWithLinks text={comment.body} /></p>
                  {comment.approvedBy && (
                    <p className="mt-2 text-xs font-semibold text-emerald-700">
                      ✓ Approved as the correct answer by Teacher {comment.approvedBy}
                    </p>
                  )}
                  {(comment.reportEntries ?? []).some((report) => report.status !== "Resolved") && (
                    <p className="mt-2 text-xs font-semibold text-school-red">
                      {(comment.reportEntries ?? []).filter((report) => report.status !== "Resolved").length} open comment report(s)
                    </p>
                  )}
                  <div className="mt-3 flex gap-2">
                    {comment.status !== "Hidden" && (
                      <button type="button" onClick={() => requestCommentAction(selected, comment, "Hidden")} className="text-xs font-semibold text-school-red hover:underline">Hide comment</button>
                    )}
                    {comment.status !== "Archived" && (
                      <button type="button" onClick={() => requestCommentAction(selected, comment, "Archived")} className="text-xs font-semibold text-violet-700 hover:underline">Archive comment</button>
                    )}
                    {["Hidden", "Archived", "Reported"].includes(comment.status) && (
                      <button type="button" onClick={() => requestCommentAction(selected, comment, "Visible")} className="text-xs font-semibold text-emerald-700 hover:underline">Restore / resolve</button>
                    )}
                  </div>
                </article>
              ))}
              {!selected.comments.length && (
                <p className="rounded-xl bg-stone-50 p-4 text-sm text-stone-500">
                  No comments on this discussion.
                </p>
              )}
            </div>
          </div>
        </AdminModal>
      )}
      {declining && (
        <AdminModal
          eyebrow="Decline post"
          title={declining.title}
          onClose={() => setDeclining(null)}
          footer={
            <>
              <button type="button" onClick={() => setDeclining(null)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-100">
                Cancel
              </button>
              <button
                type="button"
                disabled={reviewing || !declineReason.trim()}
                onClick={() => review(declining, "decline", declineReason.trim())}
                className="rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {reviewing ? "Declining..." : "Decline post"}
              </button>
            </>
          }
        >
          <label htmlFor="decline-reason" className="block text-sm font-semibold text-stone-700">
            Reason (sent to {declining.author})
            <input
              id="decline-reason"
              maxLength={255}
              value={declineReason}
              onChange={(event) => setDeclineReason(event.target.value)}
              placeholder="e.g. Not related to the subject"
              className={adminFieldClass}
            />
          </label>
        </AdminModal>
      )}
      <ConfirmDialog open={Boolean(pendingAction)} title={pendingAction ? `${pendingAction.verb} this ${pendingAction.kind === "comment" ? "comment" : "discussion"}?` : ""} message={pendingAction?.message} confirmLabel={pendingAction?.verb} processingLabel="Updating..." variant={pendingAction?.variant} onCancel={() => setPendingAction(null)} onConfirm={applyModeration} />
    </div>
  );
}

export default PeerModeration;
