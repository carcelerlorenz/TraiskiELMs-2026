import { useCallback, useEffect, useRef, useState } from "react";
import { formatRelativeTime } from "../utils/dateTime";
import { discussionRequests, messageRequests, notificationRequests, schoolMailRequests } from "../utils/sharedApi";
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

// Notifications, the unread-message count and new Peer Learning posts for the
// signed-in user, refreshed every 30 seconds while the tab is visible (admins
// have no Messages or Peer Learning, so no counts). The sidebar badges use
// the same data as the bell, so they always agree.
// `setNotifications(updater)` works like a state setter: the pages change the
// list locally and each change (read, unread, removed) is sent to the backend.
export default function usePortalActivity(sessionKey, { withMessages = true } = {}) {
  const empty = { key: sessionKey, notifications: [], unreadMessages: 0, peerNewPosts: 0, unreadSchoolMail: 0 };
  const [state, setState] = useState({ ...empty, key: null });
  const current = state.key === sessionKey ? state : empty;
  const notificationsRef = useRef(current.notifications);

  useEffect(() => {
    notificationsRef.current = current.notifications;
  }, [current.notifications]);

  const refresh = useCallback(() => {
    if (!sessionKey) return Promise.resolve();
    return Promise.allSettled([
      notificationRequests.list(),
      withMessages ? messageRequests.conversations() : Promise.resolve([]),
      withMessages ? discussionRequests.activity() : Promise.resolve({ newPosts: 0 }),
      schoolMailRequests.unread(),
    ]).then(
      ([notifications, conversations, peer, schoolMail]) =>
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
          peerNewPosts:
            peer.status === "fulfilled"
              ? peer.value.newPosts
              : previous.key === sessionKey ? previous.peerNewPosts : 0,
          unreadSchoolMail:
            schoolMail.status === "fulfilled"
              ? schoolMail.value
              : previous.key === sessionKey ? previous.unreadSchoolMail : 0,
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

  // Opening Peer Learning: its new posts are seen and its notifications read.
  const markPeerSeen = useCallback(
    () => discussionRequests.markSeen().then(refresh, () => {}),
    [refresh],
  );

  return {
    notifications: current.notifications,
    setNotifications,
    unreadMessages: current.unreadMessages,
    unreadSchoolMail: current.unreadSchoolMail,
    // A dot on Peer Learning: unread Peer Learning notifications (replies,
    // approvals...) or new posts in the user's subjects.
    peerHasNew:
      current.peerNewPosts > 0 ||
      current.notifications.some((item) => item.unread && item.page === "Peer Learning"),
    markPeerSeen,
    refreshActivity: refresh,
  };
}
