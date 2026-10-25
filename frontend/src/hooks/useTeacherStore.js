import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  apiErrorMessage,
  buildTeacherData,
  emptyOverview,
  teacherRequests,
} from "../utils/teacherApi";
import useVisibleInterval from "./useVisibleInterval";

function toProfile(row) {
  return {
    id: row.user_id,
    name: `${row.first_name} ${row.last_name}`.trim(),
    firstName: row.first_name ?? "",
    email: row.email,
    username: row.username,
    advisoryClass: row.class_name || "",
    phone: row.contact_number ?? "",
    codeEmail: row.code_email ?? "",
    officeHours: row.office_hours ?? "",
    bio: row.bio ?? "",
    avatar: row.avatar ?? "",
    pendingAvatar: row.pending_avatar ?? "",
    pendingAvatarAt: row.pending_avatar_at ?? null,
    avatarReviewNote: row.avatar_review_note ?? "",
  };
}

const blank = { key: null, overview: emptyOverview, profile: null, error: "" };

// Loads the signed-in teacher's classes and profile from the backend.
// `sessionKey` identifies the sign-in (null when no teacher is logged in), so a
// new sign-in never shows the previous teacher's data. Actions write through
// the API and then reload; they throw an Error whose message is ready to show.
export default function useTeacherStore(sessionKey) {
  const [state, setState] = useState(blank);
  const current = state.key === sessionKey ? state : { ...blank, key: sessionKey };
  const loading = Boolean(sessionKey) && state.key !== sessionKey;

  useEffect(() => {
    if (!sessionKey) return;
    Promise.all([teacherRequests.overview(), teacherRequests.profile()]).then(
      ([overview, profile]) => setState({ key: sessionKey, overview, profile: toProfile(profile), error: "" }),
      (error) =>
        setState({ ...blank, key: sessionKey, error: apiErrorMessage(error, "Your classes could not be loaded.") }),
    );
  }, [sessionKey]);

  const reload = useCallback(
    () =>
      teacherRequests.overview().then(
        (overview) => setState((previous) => ({ ...previous, overview, error: "" })),
        (error) =>
          setState((previous) => ({
            ...previous,
            error: apiErrorMessage(error, "Your classes could not be loaded."),
          })),
      ),
    [],
  );

  const retry = useCallback(() => {
    Promise.all([teacherRequests.overview(), teacherRequests.profile()]).then(
      ([overview, profile]) => setState({ key: sessionKey, overview, profile: toProfile(profile), error: "" }),
      (error) =>
        setState((previous) => ({ ...previous, error: apiErrorMessage(error, "Your classes could not be loaded.") })),
    );
  }, [sessionKey]);

  // New submissions appear without reloading the page: check again every 30
  // seconds and on returning to the tab. A failed check keeps what is shown.
  const refresh = useCallback(
    () =>
      teacherRequests.overview().then(
        (overview) => setState((previous) => (previous.key === sessionKey ? { ...previous, overview } : previous)),
        () => {},
      ),
    [sessionKey],
  );
  useVisibleInterval(refresh, 30_000, Boolean(sessionKey) && state.key === sessionKey);

  const data = useMemo(() => buildTeacherData(current.overview), [current.overview]);
  const overviewRef = useRef(current.overview);
  useEffect(() => {
    overviewRef.current = current.overview;
  }, [current.overview]);

  const actions = useMemo(() => {
    const run = async (request, fallback) => {
      try {
        await request();
      } catch (error) {
        throw new Error(apiErrorMessage(error, fallback), { cause: error });
      }
      await reload();
    };

    return {
      createAssignment: (classId, form) =>
        run(() => teacherRequests.createAssignment(classId, form), "Could not create the assignment."),
      updateAssignment: (assignmentId, form) =>
        run(() => teacherRequests.updateAssignment(assignmentId, form), "Could not save the assignment."),
      archiveAssignment: (assignmentId) =>
        run(() => teacherRequests.archiveAssignment(assignmentId), "Could not archive the assignment."),
      giveAssignment: (assignmentId, details) =>
        run(() => teacherRequests.giveAssignment(assignmentId, details), "Could not give the assignment."),
      takeBackAssignment: (assignmentId) =>
        run(() => teacherRequests.takeBackAssignment(assignmentId), "Could not take back the assignment."),
      saveQuizSettings: (lessonId, settings) =>
        run(() => teacherRequests.saveQuizSettings(lessonId, settings), "Could not save the quiz settings."),
      // Sends the grade time this teacher last saw. If another teacher graded
      // it since, the server refuses; the page reloads to show their grade.
      saveGrade: async (assignmentId, studentId, score, feedback) => {
        const seen = overviewRef.current.submissions.find(
          (row) => row.assignment_id === assignmentId && row.student_id === studentId,
        );
        try {
          await teacherRequests.saveGrade(assignmentId, studentId, score, feedback, seen?.checked_at ?? null);
        } catch (error) {
          if (error.response?.data?.code === "GRADE_CHANGED") await reload();
          throw new Error(apiErrorMessage(error, "Could not save the grade."), { cause: error });
        }
        await reload();
      },
      createModule: (classId, form) =>
        run(async () => {
          const response = await teacherRequests.createModule(classId, form);
          if (form.cover) await teacherRequests.saveCover(response.data.data.module_id, form.cover);
        }, "Could not create the module."),
      // cover: undefined = keep, null = remove, data URL = replace
      updateModule: (moduleId, changes, cover) =>
        run(async () => {
          await teacherRequests.updateModule(moduleId, changes);
          if (cover) await teacherRequests.saveCover(moduleId, cover);
          else if (cover === null) await teacherRequests.removeCover(moduleId);
        }, "Could not save the module."),
      archiveModule: (moduleId) =>
        run(() => teacherRequests.archiveModule(moduleId), "Could not archive the module."),
      restoreModule: (moduleId) =>
        run(() => teacherRequests.restoreModule(moduleId), "Could not restore the module."),
      saveHandout: (moduleId, file) =>
        run(() => teacherRequests.saveHandout(moduleId, file), "Could not upload the handout."),
      removeHandout: (moduleId) =>
        run(() => teacherRequests.removeHandout(moduleId), "Could not remove the handout."),
      addMaterial: (moduleId, title, file) =>
        run(() => teacherRequests.addMaterial(moduleId, title, file), "Could not upload the file."),
      removeMaterial: (materialId) =>
        run(() => teacherRequests.removeMaterial(materialId), "Could not remove the file."),
      // Posts the same announcement to each of the given sections.
      postAnnouncement: (sections, title, message) =>
        run(
          () => Promise.all(sections.map((section) => teacherRequests.postAnnouncement(section, title, message))),
          "Could not post the announcement.",
        ),
      setTermHidden: (section, period, hidden) =>
        run(() => teacherRequests.setTermHidden(section.id, period, hidden), "Could not change what students see."),
      removeAnnouncement: (announcementId) =>
        run(() => teacherRequests.removeAnnouncement(announcementId), "Could not remove the announcement."),
      submitConcern: async (concern) => {
        try {
          await teacherRequests.submitConcern(concern);
        } catch (error) {
          throw new Error(apiErrorMessage(error, "Could not send your concern."), { cause: error });
        }
      },
      saveProfile: async (changes) => {
        try {
          const row = await teacherRequests.saveProfile(changes);
          setState((previous) => ({ ...previous, profile: toProfile(row) }));
        } catch (error) {
          throw new Error(apiErrorMessage(error, "Could not save your profile."), { cause: error });
        }
      },
    };
  }, [reload]);

  return {
    ...data,
    profile: current.profile,
    status: { loading, error: current.error },
    reload,
    retry,
    actions,
  };
}
