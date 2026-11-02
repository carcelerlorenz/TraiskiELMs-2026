import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  apiErrorMessage,
  buildTeacherData,
  emptyOverview,
  teacherRequests,
} from "../utils/teacherApi";
import useVisibleInterval from "./useVisibleInterval";
import { loadGradingPeriods } from "../utils/gradingPeriods";
import { loadSchedule } from "../utils/schedule";

function toProfile(row) {
  return {
    id: row.user_id,
    name: `${row.first_name} ${row.last_name}`.trim(),
    firstName: row.first_name ?? "",
    email: row.email,
    username: row.username,
    advisoryClass: row.class_name || "",
    phone: row.contact_number ?? "",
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
    Promise.all([teacherRequests.overview(), teacherRequests.profile(), loadGradingPeriods(), loadSchedule()]).then(
      ([overview, profile]) => setState({ key: sessionKey, overview, profile: toProfile(profile), error: "" }),
      (error) =>
        setState({ ...blank, key: sessionKey, error: apiErrorMessage(error, "Failed to load classes.") }),
    );
  }, [sessionKey]);

  const reload = useCallback(
    () =>
      teacherRequests.overview().then(
        (overview) => setState((previous) => ({ ...previous, overview, error: "" })),
        (error) =>
          setState((previous) => ({
            ...previous,
            error: apiErrorMessage(error, "Failed to load classes."),
          })),
      ),
    [],
  );

  const retry = useCallback(() => {
    Promise.all([teacherRequests.overview(), teacherRequests.profile(), loadGradingPeriods(), loadSchedule()]).then(
      ([overview, profile]) => setState({ key: sessionKey, overview, profile: toProfile(profile), error: "" }),
      (error) =>
        setState((previous) => ({ ...previous, error: apiErrorMessage(error, "Failed to load classes.") })),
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
        run(() => teacherRequests.createAssignment(classId, form), "Failed to create the assignment."),
      updateAssignment: (assignmentId, form) =>
        run(() => teacherRequests.updateAssignment(assignmentId, form), "Failed to save the assignment."),
      archiveAssignment: (assignmentId) =>
        run(() => teacherRequests.archiveAssignment(assignmentId), "Failed to archive the assignment."),
      giveAssignment: (assignmentId, details) =>
        run(() => teacherRequests.giveAssignment(assignmentId, details), "Failed to give the assignment."),
      // Resolves to { count, skipped }.
      setExtensions: async (assignmentId, studentIds, action, details) => {
        let result;
        await run(async () => {
          result = await teacherRequests.setExtensions(assignmentId, studentIds, action, details);
        }, "Failed to save.");
        return result;
      },
      takeBackAssignment: (assignmentId) =>
        run(() => teacherRequests.takeBackAssignment(assignmentId), "Failed to take back the assignment."),
      saveQuizSettings: (lessonId, settings) =>
        run(() => teacherRequests.saveQuizSettings(lessonId, settings), "Failed to save the quiz settings."),
      // Sends the grade time this teacher last saw. If another teacher graded
      // it since, the server refuses; the page reloads to show their grade.
      saveGrade: async (assignmentId, studentId, score, feedback, rubricLevels) => {
        const seen = overviewRef.current.submissions.find(
          (row) => row.assignment_id === assignmentId && row.student_id === studentId,
        );
        try {
          await teacherRequests.saveGrade(assignmentId, studentId, score, feedback, seen?.checked_at ?? null, rubricLevels);
        } catch (error) {
          if (error.response?.data?.code === "GRADE_CHANGED") await reload();
          throw new Error(apiErrorMessage(error, "Failed to save grade."), { cause: error });
        }
        await reload();
      },
      createModule: (classId, form) =>
        run(async () => {
          const response = await teacherRequests.createModule(classId, form);
          if (form.cover) await teacherRequests.saveCover(response.data.data.module_id, form.cover);
        }, "Failed to create the module."),
      // cover: undefined = keep, null = remove, data URL = replace
      updateModule: (moduleId, changes, cover) =>
        run(async () => {
          await teacherRequests.updateModule(moduleId, changes);
          if (cover) await teacherRequests.saveCover(moduleId, cover);
          else if (cover === null) await teacherRequests.removeCover(moduleId);
        }, "Failed to save the module."),
      archiveModule: (moduleId) =>
        run(() => teacherRequests.archiveModule(moduleId), "Failed to archive the module."),
      restoreModule: (moduleId) =>
        run(() => teacherRequests.restoreModule(moduleId), "Failed to restore the module."),
      saveHandout: (moduleId, file) =>
        run(() => teacherRequests.saveHandout(moduleId, file), "Upload failed."),
      removeHandout: (moduleId) =>
        run(() => teacherRequests.removeHandout(moduleId), "Failed to remove the handout."),
      addMaterial: (moduleId, title, file) =>
        run(() => teacherRequests.addMaterial(moduleId, title, file), "Upload failed."),
      removeMaterial: (materialId) =>
        run(() => teacherRequests.removeMaterial(materialId), "Failed to remove the file."),
      // Posts the same announcement to each of the given sections.
      postAnnouncement: (sections, title, message) =>
        run(
          () => Promise.all(sections.map((section) => teacherRequests.postAnnouncement(section, title, message))),
          "Failed to post the announcement.",
        ),
      setTermHidden: (section, period, hidden) =>
        run(() => teacherRequests.setTermHidden(section.id, period, hidden), "Failed to update visibility."),
      removeAnnouncement: (announcementId) =>
        run(() => teacherRequests.removeAnnouncement(announcementId), "Failed to remove the announcement."),
      submitConcern: async (concern) => {
        try {
          await teacherRequests.submitConcern(concern);
        } catch (error) {
          throw new Error(apiErrorMessage(error, "Failed to submit help request."), { cause: error });
        }
      },
      saveProfile: async (changes) => {
        try {
          const row = await teacherRequests.saveProfile(changes);
          setState((previous) => ({ ...previous, profile: toProfile(row) }));
        } catch (error) {
          throw new Error(apiErrorMessage(error, "Failed to save profile."), { cause: error });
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
