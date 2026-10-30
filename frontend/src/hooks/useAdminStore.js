import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  adminLoaders,
  adminRequests,
  apiErrorMessage,
} from "../utils/adminApi";
import useVisibleInterval from "./useVisibleInterval";

const resourceNames = Object.keys(adminLoaders);
const autoRefreshMs = 60_000;
const autoRefreshGapMs = 20_000;

const emptyState = Object.fromEntries(resourceNames.map((name) => [name, []]));

// Admin portal data, loaded from and saved to the backend. Every action writes
// through the API, then reloads the resources it changed plus the activity log.
// Actions throw an Error whose message is ready to show to the admin.
export default function useAdminStore() {
  const [state, setState] = useState(emptyState);
  const [status, setStatus] = useState({ loading: true, error: "" });
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const applyResults = useCallback((names, results) => {
    const loaded = {};
    let firstError = null;
    results.forEach((result, index) => {
      if (result.status === "fulfilled") loaded[names[index]] = result.value;
      else firstError ??= result.reason;
    });
    setState((current) => ({ ...current, ...loaded }));
    setStatus({
      loading: false,
      error: firstError ? apiErrorMessage(firstError, "Failed to load some data.") : "",
    });
  }, []);

  const reload = useCallback(
    (names = resourceNames) =>
      Promise.allSettled(names.map((name) => adminLoaders[name]())).then((results) =>
        applyResults(names, results),
      ),
    [applyResults],
  );

  // When everything was last loaded (for the auto-refresh below).
  const lastLoad = useRef(0);

  useEffect(() => {
    lastLoad.current = Date.now();
    Promise.allSettled(resourceNames.map((name) => adminLoaders[name]())).then((results) =>
      applyResults(resourceNames, results),
    );
  }, [applyResults]);

  // Changes made elsewhere (another admin, the Super Admin, teachers and
  // students) appear without reloading the page: everything is checked again
  // every 60 seconds while the tab is in front and on coming back to it, but
  // never sooner than 20 seconds after the last load. A failed check keeps
  // what is on screen.
  const autoRefresh = useCallback(() => {
    if (Date.now() - lastLoad.current < autoRefreshGapMs) return;
    lastLoad.current = Date.now();
    Promise.allSettled(resourceNames.map((name) => adminLoaders[name]())).then((results) => {
      const loaded = Object.fromEntries(
        results.flatMap((result, index) => (result.status === "fulfilled" ? [[resourceNames[index], result.value]] : [])),
      );
      setState((current) => ({ ...current, ...loaded }));
    });
  }, []);
  useVisibleInterval(autoRefresh, autoRefreshMs);

  const actions = useMemo(() => {
    // Runs a write, turns failures into readable errors, then refreshes.
    // Returns what the request returned (e.g. a new account's temporary password).
    const run = async (request, reloadNames, fallback) => {
      let result;
      try {
        result = await request();
      } catch (error) {
        throw new Error(apiErrorMessage(error, fallback), { cause: error });
      }
      await reload([...reloadNames, "logs"]);
      return result;
    };
    const find = (name, id) => stateRef.current[name].find((item) => item.id === id);

    return {
      deleteUser: (userId) =>
        run(() => adminRequests.deleteUser(find("users", userId)), ["users"], "Failed to delete the account."),
      unlockUser: (userId) =>
        run(() => adminRequests.unlockUser(find("users", userId)), ["users"], "Failed to unlock the account."),
      removeAuthenticator: (userId) =>
        run(() => adminRequests.removeAuthenticator(find("users", userId)), ["users"], "Failed to reset the authenticator."),
      saveUser: (user) =>
        run(
          () => (user.dbId ? adminRequests.updateUser(user) : adminRequests.createUser(user)),
          ["users"],
          "Failed to save the account.",
        ),
      toggleUser: (userId) => {
        const user = find("users", userId);
        return run(
          () => adminRequests.setUserStatus(user, user.status === "Active" ? "Archived" : "Active"),
          ["users"],
          "Failed to update the account status.",
        );
      },
      // fromName: the server works the password out from the person's name.
      resetUserPassword: (userId, password, forceChange, fromName = false) =>
        run(
          () => adminRequests.resetPassword(find("users", userId), password, forceChange, fromName),
          ["users"],
          "Failed to reset the password.",
        ),
      // Checks an imported list without saving: each row comes back ready,
      // skipped or with a problem.
      previewImport: (rows) =>
        adminRequests.importUsers(rows, true).then(
          (response) => response.data.data,
          (error) => { throw new Error(apiErrorMessage(error, "Upload failed."), { cause: error }); },
        ),
      // Creates the ready rows; the result includes each new temporary password.
      importAccounts: async (rows) => {
        let result = [];
        await run(async () => {
          result = (await adminRequests.importUsers(rows, false)).data.data;
        }, ["users", "classes"], "Could not import the accounts. Nothing was saved.");
        return result;
      },
      // Batch registration: approving makes the accounts, so the list reloads.
      approveBatch: (id) =>
        run(() => adminRequests.approveBatch(id), ["users"], "Approval failed. No account was created."),
      enrollSection: (section, studentIds) =>
        run(() => adminRequests.enrollSection(section, studentIds), ["classes", "users", "content"], "Failed to enroll the students."),
      removeFromSection: (section, studentIds) =>
        run(() => adminRequests.removeFromSection(section, studentIds), ["classes", "users", "content"], "Failed to remove the students."),
      // Accounts show their classes and subjects, so these refresh "users" too.
      saveSubject: (subject) =>
        run(() => adminRequests.saveSubject(subject), ["subjects", "users"], "Failed to save the subject."),
      createSection: (name, group, classes) =>
        run(() => adminRequests.createSection(name, group, classes), ["classes", "content", "users"], "Failed to create the section."),
      saveClass: (classRecord) =>
        run(() => adminRequests.saveClass(classRecord), ["classes", "content", "users"], "Failed to save the class."),
      setContentStatus: (contentId, status) =>
        run(
          () => adminRequests.setContentStatus(find("content", contentId), status),
          ["content"],
          "Failed to update the status.",
        ),
      postAnnouncement: (announcement) =>
        run(
          () => adminRequests.postAnnouncement(announcement),
          ["announcements"],
          "Failed to post the announcement.",
        ),
      updateConcern: (concernId, status) =>
        run(
          () => adminRequests.updateConcern(find("concerns", concernId), status),
          ["concerns"],
          "Failed to update the help request.",
        ),
      moderatePost: (postId, status) =>
        run(() => adminRequests.moderatePost(postId, status), ["peerPosts"], "Failed to update the discussion."),
      reviewPost: (postId, decision, note) =>
        run(() => adminRequests.reviewPost(postId, decision, note), ["peerPosts"], "Failed to review the post."),
      moderateComment: (postId, commentId, status) =>
        run(() => adminRequests.moderateComment(commentId, status), ["peerPosts"], "Failed to update the comment."),
      addBlockedWord: (word, language) =>
        run(() => adminRequests.addBlockedWord(word, language), ["blockedWords"], "Failed to block the word."),
      removeBlockedWord: (wordId) =>
        run(() => adminRequests.removeBlockedWord(wordId), ["blockedWords"], "Failed to unblock the word."),
      // Closes every open report on a discussion and its comments.
      resolveAllReports: (postId) => {
        const post = find("peerPosts", postId);
        const isOpen = (report) => report.status !== "Resolved";
        return run(
          () =>
            Promise.all([
              post.reportEntries.some(isOpen) ? adminRequests.moderatePost(postId, "Resolved") : null,
              ...post.comments
                .filter((comment) => comment.reportEntries.some(isOpen))
                .map((comment) => adminRequests.moderateComment(comment.id, "Visible")),
            ]),
          ["peerPosts"],
          "Failed to resolve the reports.",
        );
      },
    };
  }, [reload]);

  return { ...state, status, reload, actions };
}
