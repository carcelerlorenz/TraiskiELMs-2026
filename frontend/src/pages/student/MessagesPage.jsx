import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useUnsavedChanges } from "../../contexts/unsavedChanges";
import {
  AlertCircle,
  ArrowLeft,
  BellOff,
  Ban,
  CheckCheck,
  Circle,
  Clock3,
  Info,
  MoreVertical,
  Plus,
  Search,
  Send,
  Star,
  Trash2,
  UsersRound,
  VolumeX,
  X,
} from "lucide-react";
import useCurrentTime from "../../hooks/useCurrentTime";
import FloatingMenu from "../../components/FloatingMenu";
import useVisibleInterval from "../../hooks/useVisibleInterval";
import { formatDate, formatRelativeTime } from "../../utils/dateTime";
import { ConfirmDialog, EmptyState, FeedbackBanner } from "../../components/UIFeedback";
import { apiErrorMessage, messageRequests } from "../../utils/sharedApi";
import UserAvatar from "../../components/UserAvatar";
import { currentView, recordView, viewBack } from "../../utils/portalHistory";

// How often the page looks for new messages. There is no push here, so this
// is the whole of how fast a reply shows up: at a flat 10 seconds a chat felt
// dead between turns. It now follows what the person is doing, so a live
// conversation is quick without every idle tab asking the server twice a
// minute — which matters on the free host the school is on.
const liveRefreshMs = 3_000; // a conversation open and something said recently
const openRefreshMs = 8_000; // a conversation open but quiet for a while
const idleRefreshMs = 20_000; // only the conversation list on screen
const liveForMs = 2 * 60_000; // how long after the last message counts as live
const contactsMaxAgeMs = 5 * 60_000;

const presenceClasses = {
  online: "bg-emerald-500",
  away: "bg-amber-400",
  offline: "bg-stone-300",
  // A teacher's online status is not shown to students.
  hidden: "hidden",
};


function presenceFor(lastSeenAt) {
  if (!lastSeenAt) return "offline";
  const minutes = (Date.now() - new Date(lastSeenAt).getTime()) / 60_000;
  if (minutes < 5) return "online";
  if (minutes < 30) return "away";
  return "offline";
}

const shortTime = (value) => {
  const date = new Date(value);
  const sameDay = date.toDateString() === new Date().toDateString();
  return sameDay
    ? date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    : formatDate(date);
};

function toConversation(row, contactsById) {
  const isGroup = row.type === "group";
  const name = isGroup ? row.name : row.other_name ?? "Former member";
  const lastAt = row.last_at ?? row.created_at;
  const preview = row.last_body
    ? isGroup && row.last_sender_name
      ? `${row.last_sender_name.split(" ")[0]}: ${row.last_body}`
      : row.last_body
    : "No messages yet";
  return {
    id: row.conversation_id,
    type: row.type,
    name,
    role: isGroup
      ? `${row.member_count} members`
      : contactsById.get(row.other_user_id)?.detail ?? (row.other_role === "teacher" ? "Teacher" : "Student"),
    userId: isGroup ? null : row.other_user_id,
    status: isGroup ? "offline" : row.presence_hidden ? "hidden" : presenceFor(row.other_last_seen_at),
    unread: Number(row.unread),
    preview,
    time: shortTime(lastAt),
    createdAt: new Date(lastAt).getTime(),
    settings: { muted: Boolean(row.muted), priority: Boolean(row.priority), blocked: Boolean(row.blocked) },
  };
}

function MessagesPage({ role = "student", onActivity }) {
  const [myId] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      return user?.user_id ?? user?.id ?? null;
    } catch {
      return null;
    }
  });
  const [contacts, setContacts] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  // The open conversation is also kept in the browser's history, so on a
  // phone Back returns from the chat to the list (and a refresh keeps it open).
  const initialConversationId = currentView("Messages")?.conversationId ?? null;
  const [selectedId, setSelectedId] = useState(initialConversationId);
  const [messages, setMessages] = useState({});
  const [deletingMessage, setDeletingMessage] = useState(null);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [dndEnabled, setDndEnabled] = useState(false);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const chatMenuButton = useRef(null);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [contactSearch, setContactSearch] = useState("");
  const [mobileView, setMobileView] = useState(initialConversationId ? "chat" : "list");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");
  useUnsavedChanges(
    Boolean(
      draft.trim() ||
        (groupModalOpen && (groupName.trim() || selectedMembers.length)),
    ),
  );
  const currentTime = useCurrentTime();
  const selectedIdRef = useRef(selectedId);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  // Back and Forward between the list and a conversation.
  useEffect(() => {
    const sync = () => {
      const view = currentView("Messages");
      if (!view) return;
      if (view.conversationId) {
        setSelectedId(view.conversationId);
        setMobileView("chat");
      } else {
        setMobileView("list");
      }
      setChatMenuOpen(false);
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  // On a phone, opening a conversation is a step (the next one replaces it,
  // so Back returns to the list). On wider screens the list stays beside the
  // chat, so only the address changes.
  const recordConversation = (id) => {
    const wide = window.matchMedia?.("(min-width: 768px)").matches;
    recordView({ conversationId: id }, wide || currentView("Messages")?.conversationId ? "replace" : "child");
  };

  const showError = useCallback((error) => {
    setNotice("");
    setErrorNotice(apiErrorMessage(error, "Failed to load messages."));
    setLoading(false);
  }, []);

  const applyConversations = useCallback((rows, contactRows) => {
    const contactsById = new Map(contactRows.map((contact) => [contact.user_id, contact]));
    const list = rows.map((row) => toConversation(row, contactsById));
    setConversations(list);
    setSelectedId((current) => current ?? list[0]?.id ?? null);
    setLoading(false);
  }, []);

  const toMessage = useCallback(
    (row, isGroup) => ({
      id: row.message_id,
      from: row.sender_id === myId ? "me" : "them",
      deleted: Boolean(row.deleted),
      text: row.deleted
        ? isGroup && row.sender_id !== myId && row.sender_name
          ? `${row.sender_name.split(" ")[0]} deleted a message`
          : "This message was deleted"
        : isGroup && row.sender_id !== myId && row.sender_name
          ? `${row.sender_name.split(" ")[0]}: ${row.body}`
          : row.body,
      time: shortTime(row.created_at),
      createdAt: new Date(row.created_at).getTime(),
    }),
    [myId],
  );

  const loadMessages = useCallback(
    (conversationId, isGroup) =>
      messageRequests.messages(conversationId).then((rows) => {
        // A message still on its way is not on the server yet, so a refresh
        // landing mid-send must not wipe the bubble off the screen.
        setMessages((current) => {
          const waiting = (current[conversationId] ?? []).filter((item) => item.sending || item.failed);
          return { ...current, [conversationId]: [...rows.map((row) => toMessage(row, isGroup)), ...waiting] };
        });
        setConversations((current) =>
          current.map((conversation) =>
            conversation.id === conversationId ? { ...conversation, unread: 0 } : conversation,
          ),
        );
        onActivity?.();
      }, showError),
    [onActivity, showError, toMessage],
  );

  // The contact list rarely changes: reload it at most every few minutes
  // instead of with every conversation refresh.
  const contactsRef = useRef({ rows: [], loadedAt: 0 });
  const loadContacts = useCallback(() => {
    if (Date.now() - contactsRef.current.loadedAt < contactsMaxAgeMs) {
      return Promise.resolve(contactsRef.current.rows);
    }
    return messageRequests.contacts().then((rows) => {
      contactsRef.current = { rows, loadedAt: Date.now() };
      setContacts(rows);
      return rows;
    });
  }, []);

  const refresh = useCallback(
    () =>
      Promise.all([messageRequests.conversations(), loadContacts()]).then(([rows, contactRows]) => {
        applyConversations(rows, contactRows);
        const openId = selectedIdRef.current;
        const open = rows.find((row) => row.conversation_id === openId);
        if (open && Number(open.unread) > 0) loadMessages(openId, open.type === "group");
      }, showError),
    [applyConversations, loadContacts, loadMessages, showError],
  );

  useEffect(() => {
    Promise.all([messageRequests.conversations(), loadContacts()]).then(([rows, contactRows]) => {
      applyConversations(rows, contactRows);
    }, showError);
  }, [applyConversations, loadContacts, showError]);
  // The newest message in the open conversation decides how lively it is.
  // currentTime ticks on its own, so a chat that goes quiet slows down by
  // itself and picks up again the moment either side says something.
  const lastSaidAt = useMemo(() => {
    const open = messages[selectedId] ?? [];
    return open.length ? open[open.length - 1].createdAt ?? 0 : 0;
  }, [messages, selectedId]);
  const pollMs = !selectedId
    ? idleRefreshMs
    : currentTime.getTime() - lastSaidAt < liveForMs
      ? liveRefreshMs
      : openRefreshMs;
  useVisibleInterval(refresh, pollMs);

  const selectedConversation = conversations.find(
    (conversation) => conversation.id === selectedId,
  );

  // Load the open conversation's messages the first time it is shown.
  useEffect(() => {
    if (!selectedConversation || messages[selectedConversation.id]) return;
    loadMessages(selectedConversation.id, selectedConversation.type === "group");
  }, [loadMessages, messages, selectedConversation]);

  const filteredConversations = useMemo(
    () =>
      conversations
        .filter((conversation) =>
          conversation.name.toLowerCase().includes(search.toLowerCase()),
        )
        .sort((a, b) => Number(b.settings.priority) - Number(a.settings.priority)),
    [conversations, search],
  );
  const onlinePeople = conversations.filter(
    (conversation) => conversation.status === "online",
  );
  const selectedSettings = selectedConversation?.settings ?? {
    muted: false,
    priority: false,
    blocked: false,
  };
  const groupMembers = contacts
    .filter((contact) => contact.role === "student")
    .map((contact) => ({ id: contact.user_id, name: contact.name, detail: contact.detail.replace("Student • ", "") }));
  const visibleContacts = contacts.filter((contact) =>
    `${contact.name} ${contact.detail}`.toLowerCase().includes(contactSearch.trim().toLowerCase()),
  );

  const toggleSetting = async (setting) => {
    setChatMenuOpen(false);
    const value = !selectedSettings[setting];
    try {
      await messageRequests.updateSettings(selectedId, { [setting]: value });
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === selectedId
            ? { ...conversation, settings: { ...conversation.settings, [setting]: value } }
            : conversation,
        ),
      );
      onActivity?.();
    } catch (error) {
      showError(error);
    }
  };

  const openConversation = (id) => {
    recordConversation(id);
    setSelectedId(id);
    setChatMenuOpen(false);
    setMobileView("chat");
    const conversation = conversations.find((item) => item.id === id);
    if (conversation) loadMessages(id, conversation.type === "group");
  };

  const openConversationMenu = (event, id) => {
    event.preventDefault();
    openConversation(id);
    setMobileView("list");
    setChatMenuOpen(true);
  };

  const deleteConversation = () => {
    setChatMenuOpen(false);
    setConfirmDeleteOpen(true);
  };

  const confirmDeleteConversation = async () => {
    const deletedName = selectedConversation?.name ?? "Conversation";
    try {
      await messageRequests.remove(selectedId);
      const remaining = conversations.filter((conversation) => conversation.id !== selectedId);
      setConversations(remaining);
      setMessages((current) => {
        const next = { ...current };
        delete next[selectedId];
        return next;
      });
      setSelectedId(remaining[0]?.id ?? null);
      setMobileView("list");
      recordView({ conversationId: null }, "replace");
      setNotice(`${deletedName} was removed from your conversations.`);
      onActivity?.();
    } catch (error) {
      showError(error);
    }
    setChatMenuOpen(false);
    setConfirmDeleteOpen(false);
  };

  // Deletes the student's or teacher's own message: everyone then sees
  // "This message was deleted" in its place.
  const confirmDeleteMessage = async () => {
    const target = deletingMessage;
    try {
      await messageRequests.deleteMessage(target.id);
      setMessages((current) => ({
        ...current,
        [selectedId]: (current[selectedId] ?? []).map((message) =>
          message.id === target.id ? { ...message, deleted: true, text: "This message was deleted" } : message,
        ),
      }));
      // The list shows the latest message; if that was the deleted one, say so.
      if ((messages[selectedId] ?? []).at(-1)?.id === target.id) {
        setConversations((current) =>
          current.map((conversation) =>
            conversation.id === selectedId ? { ...conversation, preview: "Message deleted" } : conversation,
          ),
        );
      }
      setErrorNotice("");
    } catch (error) {
      setNotice("");
      setErrorNotice(apiErrorMessage(error, "Failed to delete the message."));
    } finally {
      setDeletingMessage(null);
    }
  };

  // The message is put on screen before the server has it, and the real one
  // takes its place when the answer comes back. Waiting for the round trip
  // first is what made sending feel slow on a phone: on a school connection
  // the bubble appeared a second or two after the send, so people pressed
  // send again. A message that fails to save is marked, not silently lost.
  const sendMessage = async () => {
    if (selectedSettings.blocked || !selectedConversation) return;
    const text = draft.trim();
    if (!text) return;
    const isGroup = selectedConversation.type === "group";
    const conversationId = selectedId;
    const pendingId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const pending = {
      id: pendingId,
      from: "me",
      deleted: false,
      text,
      time: shortTime(new Date()),
      createdAt: Date.now(),
      sending: true,
    };
    setDraft("");
    setMessages((current) => ({
      ...current,
      [conversationId]: [...(current[conversationId] ?? []), pending],
    }));
    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === conversationId
          ? { ...conversation, preview: text, time: pending.time, createdAt: pending.createdAt }
          : conversation,
      ),
    );

    // Swaps the waiting bubble for whatever it turned into.
    const settle = (replacement) =>
      setMessages((current) => ({
        ...current,
        [conversationId]: (current[conversationId] ?? []).map((item) =>
          item.id === pendingId ? replacement : item,
        ),
      }));

    try {
      const row = await messageRequests.send(conversationId, text);
      const message = toMessage(row, isGroup);
      settle(message);
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === conversationId
            ? { ...conversation, preview: text, time: message.time, createdAt: message.createdAt }
            : conversation,
        ),
      );
    } catch (error) {
      settle({ ...pending, sending: false, failed: true });
      showError(error);
    }
  };

  const startChat = async (contact) => {
    try {
      const conversationId = await messageRequests.startDirect(contact.user_id);
      setNewChatOpen(false);
      setContactSearch("");
      await refresh();
      recordConversation(conversationId);
      setSelectedId(conversationId);
      setMobileView("chat");
      loadMessages(conversationId, false);
    } catch (error) {
      showError(error);
    }
  };

  const toggleMember = (memberId) => {
    setSelectedMembers((current) =>
      current.includes(memberId)
        ? current.filter((id) => id !== memberId)
        : [...current, memberId],
    );
  };

  const createGroup = async () => {
    const name = groupName.trim();
    if (!name || selectedMembers.length === 0) return;
    try {
      const conversationId = await messageRequests.createGroup(name, selectedMembers);
      setGroupName("");
      setSelectedMembers([]);
      setGroupModalOpen(false);
      await refresh();
      recordConversation(conversationId);
      setSelectedId(conversationId);
      loadMessages(conversationId, true);
      setNotice(`${name} was created.`);
    } catch (error) {
      showError(error);
    }
  };

  return (
    <div className="space-y-5">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-black uppercase tracking-wider text-school-red">
            Communication
          </p>
          <h1 className="mt-1 text-2xl font-black text-stone-900">Messages</h1>
          <p className="mt-1 text-sm text-stone-500">
            {role === "teacher" ? "Connect with your students and fellow teachers." : "Connect with your teachers and classmates."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setNewChatOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-school-red px-4 py-3 text-sm font-black text-school-red shadow-sm transition hover:bg-red-50"
          >
            <Send className="h-5 w-5" />
            New message
          </button>
          {role === "teacher" && (
            <button
              type="button"
              onClick={() => setGroupModalOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-school-red px-4 py-3 text-sm font-black text-white shadow-sm transition hover:bg-school-red-dark"
            >
              <Plus className="h-5 w-5" />
              Create group
            </button>
          )}
          <button
            type="button"
            onClick={() => setDndEnabled((current) => !current)}
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${dndEnabled ? "border-school-red bg-red-50 text-school-red" : "border-stone-200 bg-stone-50 text-stone-600 hover:border-school-red/40"}`}
          >
            <BellOff className="h-5 w-5" />
            <span>
              <span className="block text-sm font-black">Do Not Disturb</span>
              <span className="block text-xs">
                {dndEnabled ? "Notifications paused" : "Notifications active"}
              </span>
            </span>
            <span
              className={`ml-2 h-6 w-11 rounded-full p-1 transition ${dndEnabled ? "bg-school-red" : "bg-stone-300"}`}
            >
              <span
                className={`block h-4 w-4 rounded-full bg-white transition ${dndEnabled ? "translate-x-5" : ""}`}
              />
            </span>
          </button>
        </div>
      </section>
      {notice && <FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner>}
      {errorNotice && <FeedbackBanner type="error" onDismiss={() => setErrorNotice("")}>{errorNotice}</FeedbackBanner>}
      {loading && <FeedbackBanner type="info">Loading conversations...</FeedbackBanner>}
      {!loading && !conversations.length && (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white">
          <EmptyState
            icon={Send}
            title="No conversations yet"
            description={role === "teacher" ? "Start a chat with a student or create a class group." : "Start a chat with one of your teachers or classmates."}
            action={<button type="button" onClick={() => setNewChatOpen(true)} className="rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-white">New message</button>}
          />
        </div>
      )}
      {newChatOpen && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-stone-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="new-chat-title">
          <section className="flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
              <h2 id="new-chat-title" className="text-lg font-black text-stone-900">New message</h2>
              <button type="button" onClick={() => setNewChatOpen(false)} aria-label="Close new message" className="grid h-9 w-9 place-items-center rounded-lg text-stone-500 hover:bg-stone-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="mx-5 mt-4 flex items-center gap-2 rounded-xl bg-stone-100 px-3 py-2.5 text-stone-500">
              <Search className="h-4 w-4" />
              <input maxLength={100} value={contactSearch} onChange={(event) => setContactSearch(event.target.value)} placeholder="Search your teachers and classmates" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
            </label>
            <div className="mt-3 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
              {visibleContacts.map((contact) => (
                <button key={contact.user_id} type="button" onClick={() => startChat(contact)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-amber-50">
                  <UserAvatar userId={contact.user_id} name={contact.name} className="h-10 w-10 bg-school-red text-xs font-black text-white" />
                  <span className="min-w-0">
                    <b className="block truncate text-sm text-stone-900">{contact.name}</b>
                    <span className="block truncate text-xs text-stone-500">{contact.detail}</span>
                  </span>
                </button>
              ))}
              {!visibleContacts.length && (
                <p className="px-2 py-6 text-center text-sm text-stone-500">
                  {contacts.length ? "No results." : "You can message people once you are enrolled in a class."}
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {role === "teacher" && groupModalOpen && (
        <div
          className="fixed inset-0 z-[70] grid place-items-center bg-stone-950/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-group-title"
        >
          <div className="w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-school-red">
                  Teacher tools
                </p>
                <h2
                  id="create-group-title"
                  className="mt-1 text-xl font-black text-stone-900"
                >
                  Create a class group
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setGroupModalOpen(false)}
                aria-label="Close create group"
                className="grid h-9 w-9 place-items-center rounded-lg text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-5 p-5">
              <label className="block">
                <span className="text-sm font-bold text-stone-700">
                  Group name
                </span>
                <input maxLength={60}
                  value={groupName}
                  onChange={(event) => setGroupName(event.target.value)}
                  placeholder="e.g. Effective Communication — EDISON"
                  className="mt-2 w-full rounded-xl border border-stone-200 px-4 py-3 text-sm text-stone-900 outline-none focus:border-school-red"
                />
              </label>
              <fieldset>
                <legend className="text-sm font-bold text-stone-700">
                  Add students
                </legend>
                <div className="mt-2 divide-y divide-stone-100 rounded-xl border border-stone-200">
                  {groupMembers.map((member) => (
                    <label
                      key={member.id}
                      className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-amber-50"
                    >
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(member.id)}
                        onChange={() => toggleMember(member.id)}
                        className="h-4 w-4 accent-school-red"
                      />
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-school-red text-xs font-black text-white">
                        {member.name
                          .split(" ")
                          .map((word) => word[0])
                          .join("")}
                      </span>
                      <span>
                        <span className="block text-sm font-black text-stone-800">
                          {member.name}
                        </span>
                        <span className="block text-xs text-stone-500">
                          {member.detail}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            <div className="flex justify-end gap-2 border-t border-stone-100 bg-stone-50 px-5 py-4">
              <button
                type="button"
                onClick={() => setGroupModalOpen(false)}
                className="rounded-xl px-4 py-2.5 text-sm font-bold text-stone-600 hover:bg-stone-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!groupName.trim() || selectedMembers.length === 0}
                onClick={createGroup}
                className="rounded-xl bg-school-red px-4 py-2.5 text-sm font-black text-white hover:bg-school-red-dark disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                Create group
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedConversation && (
      <section className="grid min-h-[calc(100dvh-9rem)] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm sm:min-h-[650px] md:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)_250px]">
        <aside
          className={`${mobileView === "chat" ? "hidden md:block" : "block"} border-stone-200 md:border-r`}
        >
          <div className="border-b border-stone-100 p-4">
            <label className="flex items-center gap-2 rounded-xl bg-stone-100 px-3 py-2.5 text-stone-500">
              <Search className="h-4 w-4" />
              <input maxLength={100}
                aria-label="Search conversations"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search conversations"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-stone-400"
              />
            </label>
          </div>
          <div className="max-h-[calc(100dvh-14rem)] divide-y divide-stone-100 overflow-y-auto sm:max-h-[570px]">
            {filteredConversations.map((conversation) => (
              <button
                key={conversation.id}
                type="button"
                onClick={() => openConversation(conversation.id)}
                onContextMenu={(event) =>
                  openConversationMenu(event, conversation.id)
                }
                className={`flex w-full gap-3 px-4 py-3.5 text-left transition ${selectedId === conversation.id ? "bg-red-50" : "hover:bg-amber-50/60"}`}
                title="Right-click for conversation options"
              >
                <UserAvatar userId={conversation.userId} name={conversation.name} className="h-11 w-11 bg-school-red text-xs font-black text-white">
                  <span
                    className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white ${presenceClasses[conversation.status]}`}
                  />
                </UserAvatar>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1">
                      <span className="truncate text-sm font-black text-stone-900">
                        {conversation.name}
                      </span>
                      {conversation.settings.priority && (
                        <Star className="h-3.5 w-3.5 shrink-0 fill-school-gold text-school-gold" />
                      )}
                      {conversation.settings.muted && (
                        <VolumeX className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                      )}
                    </span>
                    <span className="shrink-0 text-xs text-stone-400">
                      {conversation.createdAt
                        ? formatRelativeTime(
                            conversation.createdAt,
                            currentTime.getTime(),
                          )
                        : conversation.time}
                    </span>
                  </span>
                  <span className="mt-1 flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-xs text-stone-500">
                      {conversation.settings.blocked
                        ? "Conversation blocked"
                        : conversation.preview}
                    </span>
                    {conversation.unread > 0 && (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-school-red px-1 text-xs font-black text-white">
                        {conversation.unread}
                      </span>
                    )}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </aside>

        <main
          className={`${mobileView === "list" ? "hidden md:flex" : "flex"} min-h-[calc(100dvh-9rem)] min-w-0 flex-col sm:min-h-[600px]`}
        >
          <div className="flex items-center gap-2 border-b border-stone-100 px-3 py-3.5 sm:gap-3 sm:px-5">
            <button
              type="button"
              onClick={() => viewBack(() => {
                setMobileView("list");
                setChatMenuOpen(false);
                recordView({ conversationId: null }, "replace");
              })}
              aria-label="Back to conversations"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-stone-500 hover:bg-stone-100 md:hidden"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <UserAvatar userId={selectedConversation.userId} name={selectedConversation.name} className="h-10 w-10 bg-school-red text-xs font-black text-white">
              <span
                className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${presenceClasses[selectedConversation.status]}`}
              />
            </UserAvatar>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate font-black text-stone-900">
                  {selectedConversation.name}
                </h2>
                {selectedSettings.priority && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-700">
                    PRIORITY
                  </span>
                )}
                {selectedSettings.muted && (
                  <VolumeX className="h-4 w-4 text-stone-400" />
                )}
              </div>
              <p className="text-xs capitalize text-stone-500">
                {selectedSettings.blocked
                  ? "Blocked"
                  : selectedConversation.status === "hidden"
                    ? selectedConversation.role
                    : `${selectedConversation.status} • ${selectedConversation.role}`}
              </p>
            </div>
            <div className="relative">
              <button
                ref={chatMenuButton}
                type="button"
                onClick={() => setChatMenuOpen((current) => !current)}
                aria-label="Conversation options"
                aria-haspopup="menu"
                aria-expanded={chatMenuOpen}
                className="grid h-9 w-9 place-items-center rounded-lg text-stone-500 hover:bg-stone-100"
              >
                <MoreVertical className="h-5 w-5" />
              </button>
              {chatMenuOpen && (
                // On <body>, so the chat card cannot cut it off.
                <FloatingMenu anchorRef={chatMenuButton} onClose={() => setChatMenuOpen(false)} width={224} label="Conversation options">
                  <button
                    type="button"
                    onClick={() => toggleSetting("muted")}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-stone-700 hover:bg-stone-100"
                  >
                    <VolumeX className="h-4 w-4 text-stone-500" />
                    {selectedSettings.muted
                      ? "Unmute conversation"
                      : "Mute conversation"}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSetting("priority")}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-stone-700 hover:bg-amber-50"
                  >
                    <Star
                      className={`h-4 w-4 ${selectedSettings.priority ? "fill-school-gold text-school-gold" : "text-stone-500"}`}
                    />
                    {selectedSettings.priority
                      ? "Remove priority"
                      : "Mark as priority"}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSetting("blocked")}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Ban className="h-4 w-4" />
                    {selectedSettings.blocked
                      ? "Unblock conversation"
                      : "Block conversation"}
                  </button>
                  <div className="my-1 border-t border-stone-100" />
                  <button
                    type="button"
                    onClick={deleteConversation}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete conversation
                  </button>
                </FloatingMenu>
              )}
            </div>
          </div>

          <div className="portal-chat-surface relative flex-1 overflow-y-auto bg-gradient-to-br from-amber-50/80 via-[#faf8f4] to-red-50/80 p-3 sm:p-5">
            <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-60">
              <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-school-gold/10 blur-3xl" />
              <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-school-red/10 blur-3xl" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(134,31,45,0.055)_1px,transparent_1px)] bg-[length:24px_24px]" />
            </div>
            <div className="relative space-y-3">
              <p className="text-center text-xs font-semibold text-stone-400">
                Today
              </p>
              {selectedSettings.blocked && (
                <div className="mx-auto flex max-w-md items-center justify-center gap-2 rounded-xl border border-red-200 bg-white/90 px-4 py-3 text-sm font-semibold text-red-700 shadow-sm">
                  <Ban className="h-4 w-4" />
                  You blocked this conversation.
                </div>
              )}
              {(messages[selectedId] ?? []).map((message) => (
                <div
                  key={message.id}
                  className={`group flex items-center gap-1.5 ${message.from === "me" ? "justify-end" : "justify-start"}`}
                >
                  {/* A message still on its way has no id on the server yet,
                      so there is nothing to delete until it lands. */}
                  {message.from === "me" && !message.deleted && !message.sending && !message.failed && (
                    <button
                      type="button"
                      onClick={() => setDeletingMessage(message)}
                      aria-label="Delete this message"
                      title="Delete message"
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-stone-400 transition hover:bg-red-50 hover:text-school-red"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm sm:max-w-[78%] ${
                      message.deleted
                        ? "border border-dashed border-stone-300 bg-transparent text-stone-400"
                        : message.from === "me"
                          ? "rounded-br-md bg-school-red text-white shadow-sm"
                          : "rounded-bl-md border border-stone-200 bg-white text-stone-700 shadow-sm"
                    }`}
                  >
                    <p className={`leading-5 ${message.deleted ? "flex items-center gap-1.5 italic" : ""}`}>
                      {message.deleted && <Trash2 className="h-3.5 w-3.5 shrink-0" />}
                      {message.text}
                    </p>
                    <p
                      className={`mt-1 text-right text-xs ${message.from === "me" && !message.deleted ? "text-red-100" : "text-stone-400"}`}
                    >
                      {message.failed
                        ? "Not sent"
                        : message.sending
                          ? "Sending"
                          : message.createdAt
                            ? formatRelativeTime(
                                message.createdAt,
                                currentTime.getTime(),
                              )
                            : message.time}
                      {message.from === "me" && (
                        message.failed
                          ? <AlertCircle className="ml-1 inline h-3 w-3" />
                          : message.sending
                            ? <Clock3 className="ml-1 inline h-3 w-3" />
                            : <CheckCheck className="ml-1 inline h-3 w-3" />
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-stone-100 bg-white p-2.5 sm:p-4">
            <div className="flex items-end gap-2 rounded-2xl border border-stone-200 p-2 focus-within:border-school-red/50">
              <textarea maxLength={2000}
                aria-label="Message"
                value={draft}
                disabled={selectedSettings.blocked}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                rows="1"
                placeholder={
                  selectedSettings.blocked
                    ? "Unblock this conversation to send messages"
                    : "Write a message..."
                }
                className="max-h-28 min-h-9 flex-1 resize-none bg-transparent px-1 py-2 text-sm outline-none disabled:cursor-not-allowed"
              />
              <button
                type="button"
                disabled={selectedSettings.blocked}
                onClick={sendMessage}
                aria-label="Send message"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-school-red text-white hover:bg-school-red-dark disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </main>

        <aside className="hidden border-l border-stone-200 bg-stone-50/60 p-4 xl:block">
          <div className="flex items-center gap-2">
            <UsersRound className="h-5 w-5 text-school-red" />
            <h2 className="font-black text-stone-900">Online now</h2>
            <span className="ml-auto rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">
              {onlinePeople.length}
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {onlinePeople.map((person) => (
              <button
                key={person.id}
                type="button"
                onClick={() => openConversation(person.id)}
                className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-white"
              >
                <UserAvatar userId={person.userId} name={person.name} className="h-9 w-9 bg-school-red text-xs font-black text-white">
                  <Circle className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 fill-emerald-500 text-white" />
                </UserAvatar>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-stone-800">
                    {person.name}
                  </span>
                  <span className="block text-xs text-emerald-600">
                    Active now
                  </span>
                </span>
              </button>
            ))}
          </div>
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-3">
            <div className="flex gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-school-red" />
              <p className="text-xs leading-5 text-stone-600">
                Be respectful and keep school conversations appropriate.
              </p>
            </div>
          </div>
        </aside>
      </section>
      )}
      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete this conversation?"
        message={`This will remove your local conversation with ${selectedConversation?.name ?? "this person"}. This action cannot be undone.`}
        confirmLabel="Delete conversation"
        processingLabel="Deleting..."
        variant="danger"
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={confirmDeleteConversation}
      />
      <ConfirmDialog
        open={Boolean(deletingMessage)}
        title="Delete this message?"
        message="The message will be deleted for everyone."
        confirmLabel="Delete message"
        processingLabel="Deleting..."
        variant="danger"
        onCancel={() => setDeletingMessage(null)}
        onConfirm={confirmDeleteMessage}
      />
    </div>
  );
}

export default MessagesPage;
