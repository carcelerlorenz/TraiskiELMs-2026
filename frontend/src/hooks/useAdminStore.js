import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  adminLoaders,
  adminRequests,
  apiErrorMessage,
} from "../utils/adminApi";

const resourceNames = Object.keys(adminLoaders);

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
      error: firstError ? apiErrorMessage(firstError, "Some admin data could not be loaded.") : "",
    });
  }, []);

  const reload = useCallback(
    (names = resourceNames) =>
      Promise.allSettled(names.map((name) => adminLoaders[name]())).then((results) =>
        applyResults(names, results),
      ),
    [applyResults],
  );

  useEffect(() => {
    Promise.allSettled(resourceNames.map((name) => adminLoaders[name]())).then((results) =>
      applyResults(resourceNames, results),
    );
  }, [applyResults]);

  const actions = useMemo(() => {
    // Runs a write, turns failures into readable errors, then refreshes.
    const run = async (request, reloadNames, fallback) => {
      try {
        await request();
      } catch (error) {
        throw new Error(apiErrorMessage(error, fallback), { cause: error });
      }
      await reload([...reloadNames, "logs"]);
    };
    const find = (name, id) => stateRef.current[name].find((item) => item.id === id);

    return {
      deleteUser: (userId) =>
        run(() => adminRequests.deleteUser(find("users", userId)), ["users"], "Could not delete the account."),
      unlockUser: (userId) =>
        run(() => adminRequests.unlockUser(find("users", userId)), ["users"], "Could not unlock the account."),
      removeAuthenticator: (userId) =>
        run(() => adminRequests.removeAuthenticator(find("users", userId)), ["users"], "Could not remove the authenticator app."),
      saveUser: (user) =>
        run(
          () => (user.dbId ? adminRequests.updateUser(user) : adminRequests.createUser(user)),
          ["users"],
          "Could not save the account.",
        ),
      toggleUser: (userId) => {
        const user = find("users", userId);
        return run(
          () => adminRequests.setUserStatus(user, user.status === "Active" ? "Inactive" : "Active"),
          ["users"],
          "Could not update the account status.",
        );
      },
      resetUserPassword: (userId, password, forceChange) =>
        run(
          () => adminRequests.resetPassword(find("users", userId), password, forceChange),
          ["users"],
          "Could not reset the password.",
        ),
      // Checks an imported list without saving: each row comes back ready,
      // skipped or with a problem.
      previewImport: (rows) =>
        adminRequests.importUsers(rows, true).then(
          (response) => response.data.data,
          (error) => { throw new Error(apiErrorMessage(error, "Could not check the file."), { cause: error }); },
        ),
      // Creates the ready rows; the result includes each new temporary password.
      importAccounts: async (rows) => {
        let result = [];
        await run(async () => {
          result = (await adminRequests.importUsers(rows, false)).data.data;
        }, ["users", "classes"], "Could not import the accounts. Nothing was saved.");
        return result;
      },
      enrollSection: (section, studentIds) =>
        run(() => adminRequests.enrollSection(section, studentIds), ["classes", "users", "content"], "Could not enroll the students."),
      removeFromSection: (section, studentIds) =>
        run(() => adminRequests.removeFromSection(section, studentIds), ["classes", "users", "content"], "Could not remove the students."),
      // Accounts show their classes and subjects, so these refresh "users" too.
      saveSubject: (subject) =>
        run(() => adminRequests.saveSubject(subject), ["subjects", "users"], "Could not save the subject."),
      createSection: (name, classes) =>
        run(() => adminRequests.createSection(name, classes), ["classes", "content", "users"], "Could not create the section."),
      saveClass: (classRecord) =>
        run(() => adminRequests.saveClass(classRecord), ["classes", "content", "users"], "Could not save the class."),
      setContentStatus: (contentId, status) =>
        run(
          () => adminRequests.setContentStatus(find("content", contentId), status),
          ["content"],
          "Could not update the content status.",
        ),
      postAnnouncement: (announcement) =>
        run(
          () => adminRequests.postAnnouncement(announcement),
          ["announcements"],
          "Could not publish the announcement.",
        ),
      updateConcern: (concernId, status) =>
        run(
          () => adminRequests.updateConcern(find("concerns", concernId), status),
          ["concerns"],
          "Could not update the help request.",
        ),
      moderatePost: (postId, status) =>
        run(() => adminRequests.moderatePost(postId, status), ["peerPosts"], "Could not update the discussion."),
      reviewPost: (postId, decision, note) =>
        run(() => adminRequests.reviewPost(postId, decision, note), ["peerPosts"], "Could not review the post."),
      moderateComment: (postId, commentId, status) =>
        run(() => adminRequests.moderateComment(commentId, status), ["peerPosts"], "Could not update the comment."),
      addBlockedWord: (word, language) =>
        run(() => adminRequests.addBlockedWord(word, language), ["blockedWords"], "Could not block the word."),
      removeBlockedWord: (wordId) =>
        run(() => adminRequests.removeBlockedWord(wordId), ["blockedWords"], "Could not unblock the word."),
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
          "Could not resolve the reports.",
        );
      },
    };
  }, [reload]);

  return { ...state, status, reload, actions };
}
