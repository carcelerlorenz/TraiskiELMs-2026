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
    // Moved to the Archive: left out of the lists, the category tabs and the
    // bell count until it is restored.
    archived: Boolean(row.archived_at),
    createdAt,
    time: formatRelativeTime(createdAt),
  };
}

// Notifications, the unread-message count and new Peer Learning posts for the
// signed-in user, refreshed every 30 seconds while the tab is visible (admins
// have no Messages or Peer Learning, so no counts). The sidebar badges use
// the same data as the bell, so they always agree.
// `setNotifications(updater)` works like a state setter over the notifications
// that are not archived: the pages change the list locally and each read or
// unread change is sent to the backend. Archiving, restoring and deleting for
// good have their own actions, so a list the page filters is never mistaken
// for one of them.
export default function usePortalActivity(sessionKey, { withMessages = true } = {}) {
  const empty = { key: sessionKey, notifications: [], unreadMessages: 0, peerNewPosts: 0, unreadSchoolMail: 0, schoolMail: [] };
  const [state, setState] = useState({ ...empty, key: null });
  const current = state.key === sessionKey ? state : empty;
  // What the bell, the sidebar and the notification list see, and what the
  // Archive tab sees. Everything outside the Archive ignores archived ones.
  const active = current.notifications.filter((item) => !item.archived);
  const archived = current.notifications.filter((item) => item.archived);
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
      schoolMailRequests.summary(),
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
              ? schoolMail.value.unread
              : previous.key === sessionKey ? previous.unreadSchoolMail : 0,
          // The newest few, for the header's School Mail panel.
          schoolMail:
            schoolMail.status === "fulfilled"
              ? schoolMail.value.recent
              : previous.key === sessionKey ? previous.schoolMail : [],
        })),
    );
  }, [sessionKey, withMessages]);

  useEffect(() => {
    if (sessionKey) refresh();
  }, [refresh, sessionKey]);
  useVisibleInterval(refresh, refreshMs, Boolean(sessionKey));

  // Changes the archived flag of one notification in place and tells the
  // server. Used by archive, restore and the Undo on the toast.
  const setArchived = useCallback(
    (id, archived) => {
      setState((previous) => ({
        ...previous,
        key: sessionKey,
        notifications: previous.notifications.map((item) =>
          item.id === id ? { ...item, archived } : item,
        ),
      }));
      return notificationRequests.setArchived(id, archived).catch(refresh);
    },
    [refresh, sessionKey],
  );

  const archiveNotification = useCallback((id) => setArchived(id, true), [setArchived]);
  const restoreNotification = useCallback((id) => setArchived(id, false), [setArchived]);

  // "Delete permanently" from the Archive: the only action that really removes one.
  const deleteNotification = useCallback(
    (id) => {
      setState((previous) => ({
        ...previous,
        key: sessionKey,
        notifications: previous.notifications.filter((item) => item.id !== id),
      }));
      return notificationRequests.remove(id).catch(refresh);
    },
    [refresh, sessionKey],
  );

  const setNotifications = useCallback(
    (updater) => {
      const before = notificationsRef.current;
      const visible = before.filter((item) => !item.archived);
      const after = typeof updater === "function" ? updater(visible) : updater;
      const afterById = new Map(after.map((item) => [item.id, item]));

      const changed = visible.filter(
        (item) => afterById.has(item.id) && afterById.get(item.id).unread !== item.unread,
      );
      const allNowRead = changed.length > 1 && after.every((item) => !item.unread);

      // The archived ones are not in `after`; they keep their own state.
      setState((previous) => ({
        ...previous,
        key: sessionKey,
        notifications: [...after, ...previous.notifications.filter((item) => item.archived)],
      }));

      Promise.all(
        allNowRead
          ? [notificationRequests.markAllRead()]
          : changed.map((item) => notificationRequests.setRead(item.id, !afterById.get(item.id).unread)),
      ).catch(refresh);
    },
    [refresh, sessionKey],
  );

  // Opening Peer Learning: its new posts are seen and its notifications read.
  const markPeerSeen = useCallback(
    () => discussionRequests.markSeen().then(refresh, () => {}),
    [refresh],
  );

  return {
    notifications: active,
    archivedNotifications: archived,
    setNotifications,
    archiveNotification,
    restoreNotification,
    deleteNotification,
    unreadMessages: current.unreadMessages,
    unreadSchoolMail: current.unreadSchoolMail,
    schoolMail: current.schoolMail,
    // A dot on Peer Learning: unread Peer Learning notifications (replies,
    // approvals...) or new posts in the user's subjects.
    peerHasNew:
      current.peerNewPosts > 0 ||
      active.some((item) => item.unread && item.page === "Peer Learning"),
    markPeerSeen,
    refreshActivity: refresh,
  };
}
