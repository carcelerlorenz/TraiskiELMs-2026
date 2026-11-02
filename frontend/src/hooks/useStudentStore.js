import { useCallback, useEffect, useMemo, useState } from "react";
import { apiErrorMessage } from "../utils/adminApi";
import {
  buildStudentData,
  emptyStudentOverview,
  studentRequests,
} from "../utils/studentApi";
import useVisibleInterval from "./useVisibleInterval";
import { loadGradingPeriods } from "../utils/gradingPeriods";
import { loadSchedule } from "../utils/schedule";

// Errors thrown before a request is sent (e.g. a file that is too large)
// already carry a message meant for the student.
const errorMessage = (error, fallback) =>
  error?.isAxiosError ? apiErrorMessage(error, fallback) : error?.message || fallback;

const blank = { key: null, overview: emptyStudentOverview, error: "" };

// Loads the signed-in student's subjects from the backend. `sessionKey`
// identifies the sign-in (null when no student is logged in). Actions write
// through the API and then reload; they throw an Error ready to show.
export default function useStudentStore(sessionKey) {
  const [state, setState] = useState(blank);
  const current = state.key === sessionKey ? state : { ...blank, key: sessionKey };
  const loading = Boolean(sessionKey) && state.key !== sessionKey;

  // The admin's grading periods arrive with the subjects (modules are grouped by them).
  const load = useCallback(
    () =>
      Promise.all([studentRequests.overview(), loadGradingPeriods(), loadSchedule()]).then(
        ([overview]) => setState({ key: sessionKey, overview, error: "" }),
        (error) =>
          setState((previous) => ({
            ...(previous.key === sessionKey ? previous : blank),
            key: sessionKey,
            error: apiErrorMessage(error, "Failed to load subjects."),
          })),
      ),
    [sessionKey],
  );

  useEffect(() => {
    if (!sessionKey) return;
    Promise.all([studentRequests.overview(), loadGradingPeriods(), loadSchedule()]).then(
      ([overview]) => setState({ key: sessionKey, overview, error: "" }),
      (error) => setState({ ...blank, key: sessionKey, error: apiErrorMessage(error, "Failed to load subjects.") }),
    );
  }, [sessionKey]);

  // New work from a teacher (or a new grade) appears without reloading the
  // page: check again every 30 seconds and on returning to the tab. A failed
  // check keeps what is on screen.
  const refresh = useCallback(
    () =>
      studentRequests.overview().then(
        (overview) => setState((previous) => (previous.key === sessionKey ? { ...previous, overview } : previous)),
        () => {},
      ),
    [sessionKey],
  );
  useVisibleInterval(refresh, 30_000, Boolean(sessionKey) && state.key === sessionKey);

  const data = useMemo(() => buildStudentData(current.overview), [current.overview]);

  const actions = useMemo(() => {
    const run = async (request, fallback) => {
      let result;
      try {
        result = await request();
      } catch (error) {
        throw new Error(errorMessage(error, fallback), { cause: error });
      }
      await load();
      return result;
    };

    return {
      saveDraft: (assignmentId, file, text) =>
        run(() => studentRequests.saveSubmission(assignmentId, { action: "draft", file, text }), "Failed to save draft."),
      requestExtension: (assignmentId, reason) =>
        run(() => studentRequests.requestExtension(assignmentId, reason), "Failed to send the request."),
      submitAssignment: (assignmentId, file, text) =>
        run(() => studentRequests.saveSubmission(assignmentId, { action: "submit", file, text }), "Submission failed."),
      saveAvatar: (avatar) => run(() => studentRequests.saveAvatar(avatar), "Failed to save photo."),
      completeLesson: (lessonId) => run(() => studentRequests.completeLesson(lessonId), "Failed to save progress."),
      finishModule: (moduleId) => run(() => studentRequests.finishModule(moduleId), "Failed to finish the module."),
      // Resolves to the scored quiz: { score, total, best, attempts, results }.
      submitQuiz: (lessonId, answers) => run(() => studentRequests.submitQuiz(lessonId, answers), "Submission failed."),
      submitConcern: async (concern) => {
        try {
          await studentRequests.submitConcern(concern);
        } catch (error) {
          throw new Error(errorMessage(error, "Failed to submit help request."), { cause: error });
        }
      },
    };
  }, [load]);

  return {
    ...data,
    status: { loading, error: current.error },
    reload: load,
    actions,
  };
}
