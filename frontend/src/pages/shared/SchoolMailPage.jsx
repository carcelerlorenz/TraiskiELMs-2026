import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CheckCheck, Inbox, MailOpen, MoreVertical, Search, SlidersHorizontal, X } from "lucide-react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import FloatingMenu from "../../components/FloatingMenu";
import { schoolMailRequests } from "../../utils/sharedApi";
import { formatDateTime, formatSchoolDate } from "../../utils/dateTime";
import { messages } from "../../utils/messages";

// School Mail: the inbox of the person's school email. TraiSki puts account
// messages here (welcome, password changed, new login, ...). Filters by
// status, category, date and text, all together; they stay while messages
// are opened and reset when the page is left. onRead() refreshes the menu
// badge whenever a message turns read or unread.

const statusTabs = [["all", "All"], ["unread", "Unread"], ["read", "Read"]];
const categories = [
  ["all", "All categories"],
  ["login", "Login alerts"],
  ["password", "Password"],
  ["authenticator", "Authenticator"],
  ["account", "Account notices"],
  ["welcome", "Welcome"],
];
const dates = [["any", "Any time"], ["today", "Today"], ["7", "Last 7 days"], ["30", "Last 30 days"]];
const noFilters = { status: "all", category: "all", date: "any", query: "" };
const dayMs = 24 * 60 * 60 * 1000;
const schoolDay = (value) => formatSchoolDate(new Date(value), { year: "numeric", month: "2-digit", day: "2-digit" });
const selectClass = "w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-semibold text-stone-700 md:w-auto";

// openMessageId: the message the header's School Mail panel asked for; it is
// opened once the page is on screen.
export default function SchoolMailPage({ onRead, openMessageId = null }) {
  const [mail, setMail] = useState(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(openMessageId);
  const [message, setMessage] = useState(null);
  const [opening, setOpening] = useState(false);
  const [filters, setFilters] = useState(noFilters);
  const [showFilters, setShowFilters] = useState(false);
  // The message whose ⋮ menu is open, and its ⋮ button.
  const [menuFor, setMenuFor] = useState(null);
  const menuAnchor = useRef(null);
  // "Today" and "Last N days" count from when the page opened.
  const [now] = useState(() => Date.now());

  const load = useCallback(() => {
    schoolMailRequests.list().then(
      (data) => setMail(data.mail),
      () => setError("Failed to load School Mail."),
    );
  }, []);
  useEffect(load, [load]);

  const markLocally = useCallback(
    (ids, read) => setMail((current) => current?.map((item) => (ids.includes(item.id) ? { ...item, read } : item))),
    [],
  );

  const open = async (id) => {
    setOpenId(id);
    setOpening(true);
    setError("");
    try {
      setMessage(await schoolMailRequests.open(id));
      markLocally([id], true);
      onRead?.();
    } catch {
      setError(messages.connection);
      setMessage(null);
    } finally {
      setOpening(false);
    }
  };

  // The message the header's panel asked for: already selected in the list
  // (openId starts as that message), so only its text is fetched here.
  useEffect(() => {
    if (!openMessageId) return undefined;
    let active = true;
    schoolMailRequests.open(openMessageId).then(
      (data) => {
        if (!active) return;
        setOpenId(openMessageId);
        setMessage(data);
        markLocally([openMessageId], true);
        onRead?.();
      },
      () => active && setError(messages.connection),
    );
    return () => {
      active = false;
    };
  }, [openMessageId, markLocally, onRead]);

  const setRead = async (id, read) => {
    setMenuFor(null);
    try {
      await schoolMailRequests.setRead(id, read);
      markLocally([id], read);
      onRead?.();
    } catch {
      setError(messages.connection);
    }
  };

  const markAllRead = async () => {
    try {
      await schoolMailRequests.markAllRead();
      setMail((current) => current?.map((item) => ({ ...item, read: true })));
      onRead?.();
    } catch {
      setError(messages.connection);
    }
  };

  const setFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }));
  const filtered = filters.status !== "all" || filters.category !== "all" || filters.date !== "any" || filters.query.trim() !== "";
  const visible = useMemo(() => {
    const term = filters.query.trim().toLowerCase();
    const today = schoolDay(now);
    return (mail ?? []).filter((item) => {
      if (filters.status === "unread" && item.read) return false;
      if (filters.status === "read" && !item.read) return false;
      if (filters.category !== "all" && item.category !== filters.category) return false;
      if (filters.date === "today" && schoolDay(item.created_at) !== today) return false;
      if ((filters.date === "7" || filters.date === "30") && now - new Date(item.created_at).getTime() > Number(filters.date) * dayMs) return false;
      return !term || `${item.subject} ${item.text ?? item.preview}`.toLowerCase().includes(term);
    });
  }, [filters, mail, now]);

  const unread = mail?.filter((item) => !item.read).length ?? 0;
  const unreadOnly = filters.status === "unread";

  const filterControls = (
    <div className={`space-y-3 border-b border-stone-100 px-4 py-3 ${showFilters ? "" : "hidden md:block"}`}>
      <div role="tablist" aria-label="Status" className="flex gap-1 rounded-xl bg-stone-100 p-1">
        {statusTabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filters.status === key}
            onClick={() => setFilter("status", key)}
            className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${filters.status === key ? "bg-white text-school-red shadow-sm" : "text-stone-600 hover:text-stone-900"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap">
        <select aria-label="Category" value={filters.category} onChange={(event) => setFilter("category", event.target.value)} className={selectClass}>
          {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select aria-label="Date" value={filters.date} onChange={(event) => setFilter("date", event.target.value)} className={selectClass}>
          {dates.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <label className="flex items-center gap-2 rounded-xl bg-stone-100 px-3 py-2">
        <Search className="h-4 w-4 shrink-0 text-stone-400" />
        <input
          value={filters.query}
          onChange={(event) => setFilter("query", event.target.value)}
          maxLength={100}
          placeholder="Search messages"
          aria-label="Search messages"
          className="min-w-0 flex-1 bg-transparent text-sm text-stone-800 outline-none"
        />
      </label>
    </div>
  );

  const list = (
    <section className={`min-h-[22rem] min-w-0 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm lg:min-h-[28rem] ${openId ? "hidden lg:block" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-stone-900">Inbox</h2>
          {unread ? (
            unreadOnly ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-school-red px-2.5 py-0.5 text-xs font-semibold text-white">
                {unread} unread
                <button type="button" onClick={() => setFilter("status", "all")} aria-label="Show all messages" className="rounded-full hover:bg-white/20">
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setFilter("status", "unread")} className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-school-red hover:bg-red-100">
                {unread} unread
              </button>
            )
          ) : (
            <span className="text-xs font-semibold text-stone-500">All read</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unread > 0 && (
            <button type="button" onClick={markAllRead} className="flex items-center gap-1 text-xs font-semibold text-school-red hover:underline">
              <CheckCheck className="h-4 w-4" /> Mark all as read
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowFilters((current) => !current)}
            aria-expanded={showFilters}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold md:hidden ${filtered ? "border-school-red text-school-red" : "border-stone-200 text-stone-600"}`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filter
          </button>
        </div>
      </div>
      {filterControls}
      {!mail && !error && <p className="px-4 py-6 text-sm text-stone-500">Loading...</p>}
      {mail && (
        <p className="px-4 pt-3 text-xs font-semibold text-stone-500" aria-live="polite">
          {visible.length} {visible.length === 1 ? "message" : "messages"}
        </p>
      )}
      {mail && !visible.length && (
        <div className="grid place-items-center gap-2 px-4 py-12 text-center">
          <Inbox className="h-8 w-8 text-stone-300" />
          <p className="text-sm font-semibold text-stone-600">No messages.</p>
          {filtered && (
            <button type="button" onClick={() => setFilters(noFilters)} className="text-sm font-semibold text-school-red hover:underline">
              Clear filters
            </button>
          )}
        </div>
      )}
      <ul className="divide-y divide-stone-100">
        {visible.map((item) => (
          <li key={item.id} className="relative flex items-stretch">
            <button
              type="button"
              onClick={() => open(item.id)}
              aria-current={openId === item.id ? "true" : undefined}
              className={`flex min-w-0 flex-1 items-start gap-3 py-3 pl-4 pr-1 text-left transition hover:bg-amber-50 ${openId === item.id ? "bg-amber-50" : ""}`}
            >
              <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${item.read ? "bg-transparent" : "bg-school-red"}`} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={`truncate text-sm ${item.read ? "font-medium text-stone-700" : "font-bold text-stone-900"}`}>{item.subject}</span>
                  <span className="shrink-0 text-xs text-stone-500">{formatDateTime(item.created_at)}</span>
                </span>
                <span className="mt-0.5 block truncate text-xs text-stone-500">{item.preview.replace(/\s+/g, " ")}</span>
                {!item.read && <span className="sr-only">Unread</span>}
              </span>
            </button>
            <div className="flex items-start pr-2 pt-2">
              <button
                type="button"
                onClick={(event) => {
                  menuAnchor.current = event.currentTarget;
                  setMenuFor((current) => (current === item.id ? null : item.id));
                }}
                aria-label={`More for ${item.subject}`}
                aria-haspopup="menu"
                aria-expanded={menuFor === item.id}
                className="grid h-8 w-8 place-items-center rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
              {menuFor === item.id && (
                <FloatingMenu anchorRef={menuAnchor} onClose={() => setMenuFor(null)} width={168} label={item.subject}>
                  <button type="button" role="menuitem" onClick={() => setRead(item.id, !item.read)} className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-stone-700 hover:bg-stone-100">
                    {item.read ? "Mark as unread" : "Mark as read"}
                  </button>
                </FloatingMenu>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );

  const reader = (
    <section className={`min-w-0 rounded-2xl border border-stone-200 bg-white shadow-sm ${openId ? "" : "hidden lg:block"}`}>
      {openId ? (
        <div className="p-5">
          <button type="button" onClick={() => { setOpenId(null); setMessage(null); }} className="mb-4 flex items-center gap-2 text-sm font-semibold text-school-red hover:underline lg:hidden">
            <ArrowLeft className="h-4 w-4" /> Inbox
          </button>
          {opening && <p className="text-sm text-stone-500">Loading...</p>}
          {message && !opening && (
            <article>
              <h2 className="text-xl font-semibold text-stone-900">{message.subject}</h2>
              <p className="mt-2 text-xs text-stone-500">
                From TraiSki · To {message.to} · {formatDateTime(message.created_at)}
              </p>
              <div className="mt-5 space-y-3 border-t border-stone-100 pt-5">
                {message.body.split(/\n{2,}/).map((part, index) => (
                  <p key={index} className="whitespace-pre-line break-words text-sm leading-6 text-stone-700">{part}</p>
                ))}
              </div>
            </article>
          )}
        </div>
      ) : (
        <div className="grid h-full min-h-60 place-items-center gap-2 p-6 text-center">
          <MailOpen className="h-8 w-8 text-stone-300" />
          <p className="text-sm text-stone-500">Select a message.</p>
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-5">
      <TeacherPageHeader eyebrow="School email" title="School Mail" description="Messages from TraiSki to your school email." />
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-school-red">{error}</p>}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        {list}
        {reader}
      </div>
    </div>
  );
}
