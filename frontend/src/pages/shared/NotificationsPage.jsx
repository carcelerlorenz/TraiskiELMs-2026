import { useMemo, useState } from "react";
import {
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
import { EmptyState } from "../../components/UIFeedback";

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

function NotificationsPage({
  onOpenNotification,
  notifications,
  setNotifications,
}) {
  const [filter, setFilter] = useState("All");
  const currentTime = useCurrentTime();
  // Only the kinds this user actually has (students, teachers and admins get
  // different ones).
  const filters = useMemo(() => {
    const present = [...new Set(notifications.map((item) => item.category).filter(Boolean))];
    const rank = (category) => (categoryOrder.includes(category) ? categoryOrder.indexOf(category) : categoryOrder.length);
    return ["All", "Unread", ...present.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))];
  }, [notifications]);
  // A filter whose notifications were all deleted falls back to All.
  const activeFilter = filters.includes(filter) ? filter : "All";
  const visible = useMemo(
    () =>
      notifications.filter(
        (item) =>
          activeFilter === "All" ||
          (activeFilter === "Unread" ? item.unread : item.category === activeFilter),
      ),
    [activeFilter, notifications],
  );
  const unread = notifications.filter((item) => item.unread).length;
  const openNotification = (notification) => {
    setNotifications((current) =>
      current.map((item) =>
        item.id === notification.id ? { ...item, unread: false } : item,
      ),
    );
    if (notification.category === "Announcement") return;
    onOpenNotification(notification);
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
              Assignments, grades, course updates, and school announcements in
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
            {filters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`rounded-lg px-3 py-2 text-xs font-black ${activeFilter === item ? "bg-school-red text-white" : "bg-stone-100 text-stone-600 hover:bg-amber-50"}`}
              >
                {item}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              setNotifications((current) =>
                current.map((item) => ({ ...item, unread: false })),
              )
            }
            disabled={!unread}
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
                  className={`flex items-start gap-2 px-3 py-4 sm:gap-4 sm:px-5 ${notification.unread ? "bg-amber-50/70" : "bg-white"}`}
                >
                  <button
                    type="button"
                    onClick={() => openNotification(notification)}
                    className="flex min-w-0 flex-1 items-start gap-2 text-left sm:gap-4"
                  >
                    <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-red-50 text-school-red sm:h-11 sm:w-11 sm:rounded-xl">
                      <Icon className="h-5 w-5" />
                      {notification.unread && (
                        <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-school-red ring-2 ring-white" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <b className="text-sm text-stone-900">
                          {notification.title}
                        </b>
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-500">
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
                  <button
                    type="button"
                    onClick={() =>
                      setNotifications((current) =>
                        current.filter((item) => item.id !== notification.id),
                      )
                    }
                    aria-label={`Delete ${notification.title} notification`}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-school-red"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </article>
              );
            })
          ) : (
            <EmptyState
              icon={Bell}
              title={notifications.length ? "No notifications in this view" : "You’re all caught up"}
              description={notifications.length ? "Choose another filter to view the rest of your updates." : "New assignments, grades, and school announcements will appear here."}
            />
          )}
        </div>
      </section>
    </div>
  );
}

export default NotificationsPage;
