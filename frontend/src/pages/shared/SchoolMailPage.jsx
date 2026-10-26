import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Inbox, MailOpen } from "lucide-react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import { schoolMailRequests } from "../../utils/sharedApi";
import { formatDateTime } from "../../utils/dateTime";
import { messages } from "../../utils/messages";

// School Mail: the inbox of the person's school email (read-only). TraiSki
// puts account messages here (welcome, password changed, new login, ...).
// onRead() refreshes the menu badge after a message is opened.
export default function SchoolMailPage({ onRead }) {
  const [mail, setMail] = useState(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);
  const [message, setMessage] = useState(null);
  const [opening, setOpening] = useState(false);

  const load = useCallback(() => {
    schoolMailRequests.list().then(
      (data) => setMail(data.mail),
      () => setError("Failed to load School Mail."),
    );
  }, []);
  useEffect(load, [load]);

  const open = async (id) => {
    setOpenId(id);
    setOpening(true);
    setError("");
    try {
      setMessage(await schoolMailRequests.open(id));
      setMail((current) => current?.map((item) => (item.id === id ? { ...item, read: true } : item)));
      onRead?.();
    } catch {
      setError(messages.connection);
      setMessage(null);
    } finally {
      setOpening(false);
    }
  };

  const unread = mail?.filter((item) => !item.read).length ?? 0;
  const list = (
    <section className={`min-w-0 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm ${openId ? "hidden lg:block" : ""}`}>
      <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
        <h2 className="text-sm font-semibold text-stone-900">Inbox</h2>
        <span className="text-xs font-semibold text-stone-500">{unread ? `${unread} unread` : "All read"}</span>
      </div>
      {!mail && !error && <p className="px-4 py-6 text-sm text-stone-500">Loading...</p>}
      {mail && !mail.length && (
        <div className="grid place-items-center gap-2 px-4 py-12 text-center">
          <Inbox className="h-8 w-8 text-stone-300" />
          <p className="text-sm font-semibold text-stone-600">No messages.</p>
        </div>
      )}
      <ul className="divide-y divide-stone-100">
        {mail?.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => open(item.id)}
              aria-current={openId === item.id ? "true" : undefined}
              className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-amber-50 ${openId === item.id ? "bg-amber-50" : ""}`}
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
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        {list}
        {reader}
      </div>
    </div>
  );
}
