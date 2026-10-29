import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Archive,
  ArchiveRestore,
  Bell,
  CheckCheck,
  ClipboardList,
  GraduationCap,
  Megaphone,
  MessageCircle,
  Trash2,
} from "lucide-react";
import useCurrentTime from "../../hooks/useCurrentTime";
import { formatRelativeTime } from "../../utils/dateTime";
import { ConfirmDialog, EmptyState } from "../../components/UIFeedback";

// Filter order for the kinds of notification the server sends; any other
// kind is listed after these.
const categoryOrder = ["Assignment", "Grade", "Course", "Announcement", "Community"];

const categoryIcons = {
  Assignment: ClipboardList,
  Course: Bell,
  Grade: GraduationCap,
  Announcement: Megaphone,
  Community: MessageCircle,
};

// How long the "moved to Archive" toast, and its Undo, stay on screen.
const undoMs = 8000;

function NotificationsPage({
  onOpenNotification,
  notifications,
  setNotifications,
  archivedNotifications = [],
  archiveNotification,
  restoreNotification,
  deleteNotification,
}) {
  const [filter, setFilter] = useState("All");
  // What the trash icon (archive) or "Delete permanently" is asking about.
  const [confirming, setConfirming] = useState(null);
  // The last archived notification, offered back by the toast's Undo.
  const [undo, setUndo] = useState(null);
  const currentTime = useCurrentTime();

  useEffect(() => {
    if (!undo) return undefined;
    const timer = window.setTimeout(() => setUndo(null), undoMs);
    return () => window.clearTimeout(timer);
  }, [undo]);

  const unread = notifications.filter((item) => item.unread).length;

  // Every tab with how many it holds, so the badge and the list can never
  // disagree. Only the kinds this user actually has are offered (students,
  // teachers and admins get different ones); Archive appears once there is
  // something in it.
  const tabs = useMemo(() => {
    const present = [...new Set(notifications.map((item) => item.category).filter(Boolean))];
    const rank = (category) => (categoryOrder.includes(category) ? categoryOrder.indexOf(category) : categoryOrder.length);
    const categories = present.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    return [
      { name: "All", count: notifications.length },
      { name: "Unread", count: unread },
      ...categories.map((category) => ({
        name: category,
        count: notifications.filter((item) => item.category === category).length,
      })),
      ...(archivedNotifications.length
        ? [{ name: "Archive", count: archivedNotifications.length }]
        : []),
    ];
  }, [notifications, archivedNotifications, unread]);

  // A tab whose notifications all went falls back to All.
  const activeFilter = tabs.some((tab) => tab.name === filter) ? filter : "All";
  const inArchive = activeFilter === "Archive";

  const visible = useMemo(() => {
    if (inArchive) return archivedNotifications;
    return notifications.filter(
      (item) =>
        activeFilter === "All" ||
        (activeFilter === "Unread" ? item.unread : item.category === activeFilter),
    );
  }, [activeFilter, inArchive, notifications, archivedNotifications]);

  const openNotification = (notification) => {
    setNotifications((current) =>
      current.map((item) =>
        item.id === notification.id ? { ...item, unread: false } : item,
      ),
    );
    if (notification.category === "Announcement") return;
    onOpenNotification(notification);
  };

  // The trash icon archives; inside the Archive it deletes for good. Both ask
  // first.
  const confirmed = async () => {
    const target = confirming;
    setConfirming(null);
    if (!target) return;
    if (target.mode === "delete") {
      await deleteNotification?.(target.notification.id);
      return;
    }
    await archiveNotification?.(target.notification.id);
    setUndo(target.notification);
  };

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl bg-school-red px-4 py-5 text-white shadow-lg sm:px-8 sm:py-7">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-school-gold/20" />
        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-amber-100">
              <Bell className="h-5 w-5" />
              <span className="text-xs font-black uppercase tracking-wider">
                Portal updates
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-black sm:text-3xl">Notifications</h1>
            <p className="mt-2 text-sm text-red-100">
              Assignments, grades, subject updates, and school announcements in
              one place.
            </p>
          </div>
          <div className="rounded-xl border border-white/20 bg-white/10 px-5 py-3">
            <b className="block text-2xl">{unread}</b>
            <span className="text-xs text-red-100">Unread notifications</span>
          </div>
        </div>
      </section>
      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-stone-100 px-3 py-4 sm:flex-row sm:items-center sm:px-5">
          <div className="flex flex-wrap gap-2">
            {tabs.map(({ name, count }) => {
              const on = activeFilter === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setFilter(name)}
                  aria-pressed={on}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-black ${on ? "bg-school-red text-white" : "bg-stone-100 text-stone-600 hover:bg-amber-50"}`}
                >
                  {name}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${on ? "bg-white/20 text-white" : "bg-white text-stone-500"}`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() =>
              setNotifications((current) =>
                current.map((item) => ({ ...item, unread: false })),
              )
            }
            disabled={!unread || inArchive}
            className="flex items-center gap-2 text-sm font-bold text-school-red disabled:text-stone-300"
          >
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </button>
        </div>
        <div className="divide-y divide-stone-100">
          {visible.length ? (
            visible.map((notification) => {
              const Icon = categoryIcons[notification.category] ?? Bell;
              return (
                <article
                  key={notification.id}
                  className={`flex items-start gap-2 px-3 py-4 sm:gap-4 sm:px-5 ${notification.unread && !inArchive ? "bg-amber-50/70" : "bg-white"}`}
                >
                  <button
                    type="button"
                    onClick={() => !inArchive && openNotification(notification)}
                    disabled={inArchive}
                    className="flex min-w-0 flex-1 items-start gap-2 text-left disabled:cursor-default sm:gap-4"
                  >
                    <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-red-50 text-school-red sm:h-11 sm:w-11 sm:rounded-xl">
                      <Icon className="h-5 w-5" />
                      {notification.unread && !inArchive && (
                        <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-school-red ring-2 ring-white" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <b className="text-sm text-stone-900">
                          {notification.title}
                        </b>
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-bold text-stone-500">
                          {notification.category}
                        </span>
                      </span>
                      <span className="mt-1 block text-sm text-stone-600">
                        {notification.message}
                      </span>
                      <span className="mt-1 block text-xs text-stone-400">
                        {notification.createdAt
                          ? formatRelativeTime(
                              notification.createdAt,
                              currentTime.getTime(),
                            )
                          : notification.time}
                      </span>
                    </span>
                  </button>
                  {inArchive ? (
                    <span className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => restoreNotification?.(notification.id)}
                        aria-label={`Restore ${notification.title} notification`}
                        title="Restore"
                        className="grid h-9 w-9 place-items-center rounded-lg text-stone-400 hover:bg-emerald-50 hover:text-emerald-700"
                      >
                        <ArchiveRestore className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirming({ mode: "delete", notification })}
                        aria-label={`Delete ${notification.title} notification permanently`}
                        title="Delete permanently"
                        className="grid h-9 w-9 place-items-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-school-red"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirming({ mode: "archive", notification })}
                      aria-label={`Remove ${notification.title} notification`}
                      title="Remove"
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-school-red"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </article>
              );
            })
          ) : (
            <EmptyState
              icon={inArchive ? Archive : Bell}
              title={
                inArchive
                  ? "Nothing in the Archive"
                  : notifications.length
                    ? "No notifications in this view"
                    : "You’re all caught up"
              }
              description={
                inArchive
                  ? "Notifications you remove are kept here, and can be restored."
                  : notifications.length
                    ? "Choose another filter to view the rest of your updates."
                    : "New assignments, grades, and school announcements will appear here."
              }
            />
          )}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(confirming)}
        title={
          confirming?.mode === "delete"
            ? "Delete this notification?"
            : "Do you want to remove this notification?"
        }
        message={
          confirming?.mode === "delete"
            ? "It will be deleted permanently and cannot be restored."
            : "It will be moved to the Archive, where you can restore it later."
        }
        confirmLabel={confirming?.mode === "delete" ? "Delete permanently" : "Remove"}
        processingLabel={confirming?.mode === "delete" ? "Deleting..." : "Removing..."}
        onConfirm={confirmed}
        onCancel={() => setConfirming(null)}
      />

      {undo &&
        createPortal(
          <div className="fixed inset-x-0 bottom-6 z-[90] flex justify-center px-4">
            <p className="flex items-center gap-4 rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl">
              Notification moved to Archive
              <button
                type="button"
                onClick={() => {
                  restoreNotification?.(undo.id);
                  setUndo(null);
                }}
                className="rounded-lg px-2 py-1 font-black text-school-gold hover:bg-white/10"
              >
                Undo
              </button>
            </p>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default NotificationsPage;
