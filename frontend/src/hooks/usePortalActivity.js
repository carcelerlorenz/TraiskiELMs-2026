import { useCallback, useEffect, useRef, useState } from "react";
import { formatRelativeTime } from "../utils/dateTime";
import { messageRequests, notificationRequests } from "../utils/sharedApi";
import useVisibleInterval from "./useVisibleInterval";

const refreshMs = 30_000;

function toNotification(row) {
  const createdAt = new Date(row.created_at).getTime();
  return {
    id: row.notification_id,
    title: row.title,
    message: row.message,
    category: row.category,
    page: row.link_page ?? undefined,
    courseCode: row.course_code ?? undefined,
    courseTab: row.course_tab ?? undefined,
    classId: row.class_id ?? undefined,
    assignmentId: row.assignment_id ?? undefined,
    unread: !row.is_read,
    createdAt,
    time: formatRelativeTime(createdAt),
  };
}

// Notifications and the unread-message count for the signed-in user,
// refreshed every 30 seconds while the tab is visible (admins have no
// Messages, so no count).
// `setNotifications(updater)` works like a state setter: the pages change the
// list locally and each change (read, unread, removed) is sent to the backend.
export default function usePortalActivity(sessionKey, { withMessages = true } = {}) {
  const [state, setState] = useState({ key: null, notifications: [], unreadMessages: 0 });
  const current = state.key === sessionKey ? state : { key: sessionKey, notifications: [], unreadMessages: 0 };
  const notificationsRef = useRef(current.notifications);

  useEffect(() => {
    notificationsRef.current = current.notifications;
  }, [current.notifications]);

  const refresh = useCallback(() => {
    if (!sessionKey) return Promise.resolve();
    return Promise.allSettled([
      notificationRequests.list(),
      withMessages ? messageRequests.conversations() : Promise.resolve([]),
    ]).then(
      ([notifications, conversations]) =>
        setState((previous) => ({
          key: sessionKey,
          notifications:
            notifications.status === "fulfilled"
              ? notifications.value.map(toNotification)
              : previous.key === sessionKey ? previous.notifications : [],
          unreadMessages:
            conversations.status === "fulfilled"
              ? conversations.value.reduce((total, item) => total + (item.muted ? 0 : Number(item.unread)), 0)
              : previous.key === sessionKey ? previous.unreadMessages : 0,
        })),
    );
  }, [sessionKey, withMessages]);

  useEffect(() => {
    if (sessionKey) refresh();
  }, [refresh, sessionKey]);
  useVisibleInterval(refresh, refreshMs, Boolean(sessionKey));

  const setNotifications = useCallback(
    (updater) => {
      const before = notificationsRef.current;
      const after = typeof updater === "function" ? updater(before) : updater;
      const afterById = new Map(after.map((item) => [item.id, item]));

      const removed = before.filter((item) => !afterById.has(item.id));
      const changed = before.filter(
        (item) => afterById.has(item.id) && afterById.get(item.id).unread !== item.unread,
      );
      const allNowRead = changed.length > 1 && after.every((item) => !item.unread);

      setState((previous) => ({ ...previous, key: sessionKey, notifications: after }));

      Promise.all([
        ...removed.map((item) => notificationRequests.remove(item.id)),
        ...(allNowRead
          ? [notificationRequests.markAllRead()]
          : changed.map((item) => notificationRequests.setRead(item.id, !afterById.get(item.id).unread))),
      ]).catch(refresh);
    },
    [refresh, sessionKey],
  );

  return {
    notifications: current.notifications,
    setNotifications,
    unreadMessages: current.unreadMessages,
    refreshActivity: refresh,
  };
}
