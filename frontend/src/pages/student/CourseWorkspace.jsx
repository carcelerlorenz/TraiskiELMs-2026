import { Fragment, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  ArrowLeft,
  CalendarDays,
  Check,
  Circle,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  GraduationCap,
  Search,
  Lock,
  Target,
  Megaphone,
  Play,
  Presentation,
  Save,
  Send,
  Upload,
  MessageCircle,
  UsersRound,
} from "lucide-react";
import { useStudentData } from "../../contexts/studentData";
import { assignmentStatusLabel, maxAttempts } from "../../utils/studentApi";
import { downloadFile, messageRequests, moduleHandoutPath, moduleMaterialPath } from "../../utils/sharedApi";
import { apiErrorMessage } from "../../utils/adminApi";
import SubmissionFileViewer from "../../components/SubmissionFileViewer";
import useCurrentTime from "../../hooks/useCurrentTime";
import { formatDate, formatRelativeTime, formatSchoolDate } from "../../utils/dateTime";
import LessonView from "./LessonView";
import { lessonIcons } from "./lessonIcons";
import { ConfirmDialog, EmptyState, FeedbackBanner } from "../../components/UIFeedback";
import { useUnsavedChanges } from "../../contexts/unsavedChanges";
import MyMastery from "./MyMastery";
import ModuleCard, { PeriodHeading } from "../../components/ModuleCard";
import { RubricBreakdown, RubricTable } from "../../components/RubricView";
import { QuizReview, QuizTaker } from "../../components/QuizView";
import ModuleReferences from "../../components/ModuleReferences";
import { groupByPeriod, moduleCoverSrc, subjectInitials } from "../../utils/moduleCovers";
import { countWords } from "../../utils/sharedApi";
import { plural } from "../../utils/plural";
import YourSubmission from "./YourSubmission";
import { currentView, recordView, viewBack } from "../../utils/portalHistory";

// Columns of a module's section table: Section, Submitted, Score, Due, Status
// (only Section and Status on phones).
const lessonColumns = "grid grid-cols-[minmax(0,1fr)_4rem] gap-3 sm:grid-cols-[minmax(0,1fr)_5.5rem_4.5rem_6.5rem_4rem]";

// Small pie showing how much of a module is done.
function ProgressPie({ percent }) {
  const radius = 7;
  const circumference = 2 * Math.PI * radius;
  return (
    <svg viewBox="0 0 18 18" className="h-4.5 w-4.5 -rotate-90" aria-hidden="true">
      <circle cx="9" cy="9" r={radius} fill="none" stroke="currentColor" strokeWidth="4" className="text-stone-300" />
      <circle
        cx="9"
        cy="9"
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeDasharray={`${(percent / 100) * circumference} ${circumference}`}
        className="text-emerald-500"
      />
    </svg>
  );
}

const courseTabs = [
  ["Modules", BookOpen],
  ["Assignments", ClipboardCheck],
  ["My Mastery", Target],
  ["Classmates", UsersRound],
  ["Teacher", GraduationCap],
];

function CourseWorkspace({ subjectCode, initialTab = "Modules", onNavigate }) {
  const {
    enrolledSubjects,
    findSubject,
    courseAssignments,
    studentSubmissions,
    getCourseModules,
    getCourseAnnouncements,
    getClassmates,
    actions,
  } = useStudentData();
  const activeSubject = findSubject(subjectCode) ?? enrolledSubjects[0] ?? null;
  // The open tab, lesson and assignment are also kept in the browser's history
  // (utils/portalHistory), so Back and Forward, a refresh and a copied link
  // return to them.
  const initialView = currentView("Modules", { subjectCode: activeSubject?.code });
  const currentTime = useCurrentTime();
  const assignments = activeSubject ? courseAssignments[activeSubject.code] ?? [] : [];
  const modules = getCourseModules(activeSubject);
  const [moduleQuery, setModuleQuery] = useState("");
  // Search module titles, descriptions and lesson titles.
  const moduleSearch = moduleQuery.trim().toLowerCase();
  const moduleMatches = (module) =>
    !moduleSearch ||
    `${module.title} ${module.description} ${module.term} ${module.lessons.map((lesson) => lesson.title).join(" ")}`
      .toLowerCase()
      .includes(moduleSearch);
  const courseAnnouncements = getCourseAnnouncements(activeSubject);
  const classmates = getClassmates(activeSubject);
  // Opening a classmate's card starts (or reopens) a chat with them and goes
  // to it in Messages.
  const [openingChat, setOpeningChat] = useState(null);
  const [messageError, setMessageError] = useState("");
  const messageClassmate = async (classmate) => {
    if (openingChat) return;
    setOpeningChat(classmate.id);
    setMessageError("");
    try {
      const conversationId = await messageRequests.startDirect(classmate.id);
      onNavigate?.("Messages", null, "Modules", { conversationId });
    } catch (error) {
      setMessageError(apiErrorMessage(error, `Could not open a chat with ${classmate.name}.`));
    } finally {
      setOpeningChat(null);
    }
  };
  const [activeTab, setActiveTab] = useState(initialView?.courseTab ?? initialTab);
  // All modules start closed: nothing opens until the student clicks
  // (each card's Resume / Start opens the right lesson directly).
  const [expandedModule, setExpandedModule] = useState(-1);
  const [openLessonId, setOpenLessonId] = useState(initialView?.lessonId ?? null);
  const openLessonModule = modules.find((module) => module.lessons.some((lesson) => lesson.id === openLessonId)) ?? null;
  const workspaceRef = useRef(null);
  const openLesson = (lessonId, mode = "child") => {
    showView({ courseTab: "Modules", lessonId, assignmentId: null }, mode);
    workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const [openingHandoutId, setOpeningHandoutId] = useState(null);
  const [handoutError, setHandoutError] = useState("");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(initialView?.assignmentId ?? null);
  const selectedAssignment = assignments.find((item) => item.id === selectedAssignmentId) ?? null;
  const setSelectedAssignment = (assignment) => setSelectedAssignmentId(assignment?.id ?? null);
  const [preparingAnswer, setPreparingAnswer] = useState(false);
  const [takingQuiz, setTakingQuiz] = useState(false);
  const [quizError, setQuizError] = useState("");
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [answerText, setAnswerText] = useState(() => studentSubmissions[`${activeSubject?.code}:${initialView?.assignmentId}`]?.text ?? "");
  const [saving, setSaving] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState(() => studentSubmissions[`${activeSubject?.code}:${initialView?.assignmentId}`]?.status ?? "");
  const [submissionFeedback, setSubmissionFeedback] = useState(null);
  const [confirmingSubmission, setConfirmingSubmission] = useState(false);
  const [confirmingNewAttempt, setConfirmingNewAttempt] = useState(false);
  const [pendingAssignment, setPendingAssignment] = useState(null);
  const selectedSubmissionRecord = selectedAssignment
    ? studentSubmissions[`${activeSubject.code}:${selectedAssignment.id}`]
    : null;
  // A newly chosen file replaces the saved one; otherwise the saved file stays.
  const attachmentName = attachmentFile?.name ?? selectedSubmissionRecord?.attachmentName ?? "";
  const attemptsUsed = selectedSubmissionRecord?.attempts ?? 0;
  const alreadySubmitted = selectedSubmissionRecord?.status === "Submitted for grading";
  const attemptsLeft = maxAttempts - attemptsUsed;
  // What the teacher asked for: a written answer, a file, or both.
  const takesText = selectedAssignment?.submissionType !== "file";
  const takesFile = selectedAssignment?.submissionType !== "text";
  const textChanged = answerText !== (selectedSubmissionRecord?.text ?? "");
  const hasUnsavedSubmission = Boolean(preparingAnswer && selectedAssignment && (attachmentFile || textChanged));
  const hasAnswer = selectedAssignment?.submissionType === "text"
    ? Boolean(answerText.trim())
    : selectedAssignment?.submissionType === "file"
      ? Boolean(attachmentName)
      : Boolean(attachmentName || answerText.trim());
  const missingAnswerMessage = selectedAssignment?.submissionType === "text"
    ? "Answer is required."
    : selectedAssignment?.submissionType === "file"
      ? "File is required."
      : "Answer or file is required.";
  useUnsavedChanges(hasUnsavedSubmission);

  // Which assignment's form is filled in, so returning to it with Forward
  // (after Back) keeps what was typed.
  const [formAssignmentId, setFormAssignmentId] = useState(initialView?.assignmentId ?? null);
  const loadAssignment = (assignment) => {
    const savedSubmission =
      studentSubmissions[`${activeSubject.code}:${assignment.id}`];
    setSelectedAssignment(assignment);
    setFormAssignmentId(assignment.id);
    // Saved work opens read-only (Your submission); editing is a new attempt.
    setPreparingAnswer(false);
    setAttachmentFile(null);
    setAnswerText(savedSubmission?.text ?? "");
    // No banner for "nothing submitted yet": the sidebar already says so.
    setSubmissionStatus(savedSubmission?.status ?? "");
  };

  const applyView = (view) => {
    setActiveTab(view.courseTab ?? "Modules");
    setOpenLessonId(view.lessonId ?? null);
    const assignment = assignments.find((item) => item.id === view.assignmentId);
    if (!assignment) setSelectedAssignmentId(null);
    else if (assignment.id === formAssignmentId) setSelectedAssignmentId(assignment.id);
    else loadAssignment(assignment);
  };
  // Shows a view and records it as a step in the history (mode: see recordView).
  const showView = (view, mode = "push") => {
    const next = { courseTab: activeTab, lessonId: openLessonId, assignmentId: selectedAssignmentId, ...view };
    applyView(next);
    recordView({
      subjectCode: activeSubject.code,
      courseTab: next.courseTab,
      lessonId: next.lessonId ?? null,
      assignmentId: next.assignmentId ?? null,
    }, mode);
  };
  const applyViewRef = useRef(applyView);
  useEffect(() => {
    applyViewRef.current = applyView;
  });
  // Back and Forward within this subject.
  useEffect(() => {
    const sync = () => {
      const view = currentView("Modules", { subjectCode: activeSubject?.code });
      if (view) applyViewRef.current(view);
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [activeSubject?.code]);

  const saveDraft = async () => {
    if (!hasAnswer) {
      setSubmissionStatus(missingAnswerMessage);
      return;
    }
    setSaving(true);
    try {
      await actions.saveDraft(selectedAssignment.id, takesFile ? attachmentFile : null, takesText ? answerText : undefined);
      setAttachmentFile(null);
      setSubmissionStatus("Draft saved");
      setSubmissionFeedback(null);
    } catch (error) {
      setSubmissionFeedback({ type: "error", message: error.message });
    } finally {
      setSaving(false);
    }
  };

  // A handout or material: View opens TraiSki's viewer, Download saves it.
  const [viewingFile, setViewingFile] = useState(null);
  const downloadModuleFile = async (key, path, name) => {
    setOpeningHandoutId(key);
    setHandoutError("");
    try {
      await downloadFile(path, name);
    } catch (error) {
      setHandoutError(error.message);
    } finally {
      setOpeningHandoutId(null);
    }
  };

  // Back to the saved work without changing it.
  const cancelEditing = () => {
    setPreparingAnswer(false);
    setAttachmentFile(null);
    setAnswerText(selectedSubmissionRecord?.text ?? "");
  };

  const openAssignment = (assignment) => {
    if (hasUnsavedSubmission && assignment.id !== selectedAssignment?.id) {
      setPendingAssignment(assignment);
      return;
    }
    showView({ courseTab: "Assignments", lessonId: null, assignmentId: assignment.id }, "child");
  };

  const requestFinalSubmission = () => {
    if (!hasAnswer) {
      setSubmissionStatus(missingAnswerMessage);
      setSubmissionFeedback({
        type: "error",
        message: `${missingAnswerMessage.replace(" first.", "")} before submitting this assignment.`,
      });
      return;
    }
    if (attemptsLeft <= 0) {
      setSubmissionFeedback({
        type: "error",
        message: `No attempts remaining (${maxAttempts} used).`,
      });
      return;
    }
    setSubmissionFeedback(null);
    setConfirmingSubmission(true);
  };

  const submitForGrading = async () => {
    try {
      await actions.submitAssignment(selectedAssignment.id, takesFile ? attachmentFile : null, takesText ? answerText : undefined);
      setAttachmentFile(null);
      setSubmissionStatus("Submitted for grading");
      setPreparingAnswer(false);
      setSubmissionFeedback({
        type: "success",
        message: `${selectedAssignment.title} was submitted successfully.`,
      });
      setConfirmingSubmission(false);
    } catch (error) {
      setSubmissionFeedback({
        type: "error",
        message: error.message,
      });
      setConfirmingSubmission(false);
    }
  };

  if (!activeSubject) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white shadow-sm">
        <EmptyState
          icon={BookOpen}
          title="You are not enrolled in any subjects yet"
          description="Your subjects appear here once the school enrolls you in a class."
          action={<button type="button" onClick={() => onNavigate?.("Dashboard")} className="rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-white">Back to dashboard</button>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl bg-school-red text-white shadow-lg">
        <img
          src={activeSubject.image}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-school-red via-school-red/95 to-school-red-dark/75" />
        <div className="relative flex flex-col justify-between gap-5 px-4 py-5 sm:px-8 sm:py-6 md:flex-row md:items-end">
          <div>
            <span className="inline-flex rounded-lg bg-white/15 px-3 py-1 text-xs font-semibold tracking-wider text-amber-100">
              {activeSubject.code} • {activeSubject.section}
            </span>
            <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
              {activeSubject.name}
            </h1>
            <p className="mt-2 text-sm font-medium text-red-100">
              {activeSubject.teacher} • {activeSubject.schedule} •{" "}
              {activeSubject.units}
            </p>
          </div>
        </div>
        <div className="h-1.5 bg-school-gold" />
      </section>

      {submissionFeedback && (
        <FeedbackBanner
          type={submissionFeedback.type}
          onDismiss={() => setSubmissionFeedback(null)}
        >
          {submissionFeedback.message}
        </FeedbackBanner>
      )}

      <section className="grid grid-cols-1 gap-5 2xl:grid-cols-[190px_minmax(0,1fr)_290px]">
        <nav className="flex h-fit gap-1 overflow-x-auto rounded-2xl border border-stone-200 bg-white p-2 shadow-sm 2xl:block">
          {courseTabs.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              onClick={() => showView({ courseTab: label, lessonId: null, assignmentId: null })}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-3 text-left text-sm font-medium transition 2xl:w-full 2xl:gap-3 ${
                activeTab === label
                  ? "bg-school-red text-white shadow-sm"
                  : "text-stone-600 hover:bg-amber-50 hover:text-school-red"
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </button>
          ))}
        </nav>

        <main ref={workspaceRef} className="min-w-0 scroll-mt-28 rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="border-b border-stone-100 px-5 py-4 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
              {activeSubject.name}
            </p>
            <h2 className="mt-1 text-xl font-semibold text-stone-900">
              {activeTab}
            </h2>
          </div>

          {activeTab === "Modules" && openLessonModule && (
            <LessonView
              module={openLessonModule}
              lessonId={openLessonId}
              onBack={() => viewBack(() => showView({ lessonId: null }))}
              // The next or previous lesson replaces this step, so Back returns to the module list.
              onOpenLesson={(lessonId) => openLesson(lessonId, "replace")}
              onOpenAssignment={(assignment) => showView({ courseTab: "Assignments", lessonId: null, assignmentId: assignment.id })}
            />
          )}

          {activeTab === "Modules" && !openLessonModule && (
            <div className="space-y-3 p-4 sm:p-5">
              {handoutError && (
                <FeedbackBanner type="error" onDismiss={() => setHandoutError("")}>
                  {handoutError}
                </FeedbackBanner>
              )}
              {!modules.length && (
                <EmptyState compact icon={BookOpen} title="No modules yet" description="No modules." />
              )}
              {modules.length > 1 && (
                <label className="flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5">
                  <Search className="h-4 w-4 shrink-0 text-stone-400" />
                  <input maxLength={100}
                    id="module-search"
                    type="search"
                    value={moduleQuery}
                    onChange={(event) => setModuleQuery(event.target.value)}
                    placeholder="Search modules and lessons"
                    aria-label="Search modules and lessons"
                    className="min-w-0 flex-1 bg-transparent text-sm text-stone-800 outline-none"
                  />
                </label>
              )}
              {modules.length > 0 && !modules.some(moduleMatches) && (
                <p className="rounded-xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-500">No module or lesson matches “{moduleQuery.trim()}”.</p>
              )}
              {groupByPeriod(modules, (module) => module.term).map(({ period, items }) => {
                const shown = items.filter(({ module }) => moduleMatches(module));
                if (!shown.length) return null;
                return (
                  <Fragment key={period}>
                    <PeriodHeading period={period} count={shown.length} />
                    {shown.map(({ module, index }) => {
                      const isExpanded = expandedModule === index;
                      return (
                        <ModuleCard
                          key={module.id}
                          cover={moduleCoverSrc(module, activeSubject?.subjectId)}
                          coverLabel={activeSubject?.code || subjectInitials(activeSubject?.name)}
                          number={module.number}
                          title={module.title}
                          period={module.term}
                          description={module.description}
                          sectionCount={module.lessons.length}
                          expanded={isExpanded}
                          onToggle={() => setExpandedModule(isExpanded ? -1 : index)}
                          extras={
                            module.nextLesson && (
                              <button
                                type="button"
                                onClick={async () => {
                                  // Every lesson done but not finished yet: finish it here.
                                  if (module.done === module.lessons.length && !module.finishedAt) {
                                    try {
                                      await actions.finishModule(module.id);
                                      setSubmissionFeedback({ type: "success", message: `${module.title} completed.` });
                                    } catch (error) {
                                      setSubmissionFeedback({ type: "error", message: error.message });
                                    }
                                    return;
                                  }
                                  openLesson(module.nextLesson.id);
                                }}
                                className="mt-2 flex items-center gap-2 rounded-lg py-1 text-sm font-semibold text-stone-800 hover:text-school-red"
                              >
                                {module.finishedAt ? (
                                  <>
                                    Finished
                                    <Check className="h-4 w-4 text-emerald-600" />
                                  </>
                                ) : module.done === module.lessons.length ? (
                                  <>
                                    All lessons done · Finish module
                                    <Check className="h-4 w-4 text-school-red" />
                                  </>
                                ) : (
                                  <>
                                    {module.done > 0 && <ProgressPie percent={module.percent} />}
                                    {module.done > 0 ? `${module.percent}% Resume` : "Start"}
                                    <Play className="h-4 w-4" />
                                  </>
                                )}
                              </button>
                            )
                          }
                        >
                          <div className="border-t border-stone-100 bg-stone-50/70">
                            {module.handout && (
                              <ModuleFileRow
                                icon={FileText}
                                title="Handout"
                                detail={`${module.handout.name}${module.handout.size ? ` · ${Math.max(1, Math.round(module.handout.size / 1024))} KB` : ""}`}
                                busy={openingHandoutId === `handout-${module.id}`}
                                onView={() => setViewingFile({ path: moduleHandoutPath(module.id), name: module.handout.name, size: module.handout.size, label: `${module.title} · Handout` })}
                                onDownload={() => downloadModuleFile(`handout-${module.id}`, moduleHandoutPath(module.id), module.handout.name)}
                              />
                            )}
                            {module.materials.map((material) => (
                              <ModuleFileRow
                                key={material.id}
                                icon={Presentation}
                                title={material.title}
                                detail={`From your teacher · ${material.name}${material.size ? ` · ${Math.max(1, Math.round(material.size / 1024))} KB` : ""}`}
                                busy={openingHandoutId === `material-${material.id}`}
                                onView={() => setViewingFile({ path: moduleMaterialPath(material.id), name: material.name, size: material.size, label: `${module.title} · From your teacher` })}
                                onDownload={() => downloadModuleFile(`material-${material.id}`, moduleMaterialPath(material.id), material.name)}
                              />
                            ))}
                            {!module.lessons.length && !module.handout && !module.materials.length && <p className="px-4 py-3 text-sm text-stone-500">{module.description || "No lessons."}</p>}
                            {module.lessons.length > 0 && (
                              <>
                                <div className={`${lessonColumns} border-b border-stone-100 px-4 py-2 text-xs font-bold text-stone-500`}>
                                  <span>Section</span>
                                  <span className="hidden sm:block">Submitted</span>
                                  <span className="hidden sm:block">Score</span>
                                  <span className="hidden sm:block">Due</span>
                                  <span className="text-center">Status</span>
                                </div>
                                <div className="divide-y divide-stone-100">
                                  {module.lessons.map((lesson) => {
                                    const LessonIcon = lessonIcons[lesson.kind] ?? FileText;
                                    const submitted = lesson.submittedAt
                                      ? formatDate(lesson.submittedAt)
                                      : "";
                                    return (
                                      <button
                                        key={lesson.id}
                                        type="button"
                                        onClick={() => openLesson(lesson.id)}
                                        className={`${lessonColumns} w-full items-center px-4 py-3 text-left text-sm transition hover:bg-amber-50`}
                                      >
                                        <span className="flex min-w-0 items-center gap-3">
                                          <LessonIcon className="h-4 w-4 shrink-0 text-stone-500" />
                                          <span className="min-w-0">
                                            <span className="block font-semibold text-stone-800">{lesson.title}</span>
                                            {(lesson.due || lesson.score) && (
                                              <span className="block text-xs text-stone-500 sm:hidden">
                                                {[lesson.score && `Score ${lesson.score}`, lesson.due && `Due ${lesson.due}`].filter(Boolean).join(" • ")}
                                              </span>
                                            )}
                                          </span>
                                        </span>
                                        <span className="hidden text-stone-600 sm:block">{submitted}</span>
                                        <span className="hidden text-stone-600 sm:block">{lesson.score ?? ""}</span>
                                        <span className="hidden text-stone-600 sm:block">{lesson.due ?? ""}</span>
                                        <span className="flex justify-center">
                                          {lesson.done ? (
                                            <Check className="h-5 w-5 text-emerald-600" aria-label="Done" />
                                          ) : lesson.missing ? (
                                            <span className="text-xs font-bold text-school-red">Not submitted</span>
                                          ) : (
                                            <Circle className="h-4 w-4 text-stone-400" aria-label="Not done" />
                                          )}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </>
                            )}
                            <ModuleReferences references={module.references} className="m-3" />
                          </div>
                        </ModuleCard>
                      );
                    })}
                  </Fragment>
                );
              })}
            </div>
          )}

          {activeTab === "Assignments" &&
            (selectedAssignment ? (
              <div className="p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => viewBack(() => showView({ assignmentId: null }))}
                  className="mb-4 flex items-center gap-2 text-sm font-bold text-school-red hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" /> Back to assignments
                </button>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
                  <section className="rounded-xl border border-stone-200 p-5">
                    <h3 className="text-xl font-semibold text-stone-900">
                      {selectedAssignment.title}
                    </h3>
                    <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-school-red">
                      Instructions
                    </p>
                    <p className="mt-2 text-sm leading-6 text-stone-600">
                      {selectedAssignment.instructions}
                    </p>
                    {selectedAssignment.rubric && (
                      <div className="mt-4">
                        <RubricTable rubric={selectedAssignment.rubric} title="How your work is graded" />
                      </div>
                    )}

                    {selectedAssignment.notOpenYet && selectedAssignment.score === null && (
                      <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-stone-700">
                        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                        <span>
                          <b className="block text-stone-900">Opens on {selectedAssignment.opens}.</b>
                          {selectedAssignment.kind === "quiz"
                            ? "The questions appear when it opens."
                            : "You can read the instructions now and submit once it opens."}
                        </span>
                      </div>
                    )}
                    {selectedAssignment.closed && selectedAssignment.score === null && (
                      <div className="mt-6 flex items-start gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm text-stone-600">
                        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
                        <span>
                          {selectedAssignment.extension?.status === "closed"
                            ? "Your teacher closed this assignment for you."
                            : "The deadline has passed, and your teacher is not accepting late work for this assignment."}
                          {alreadySubmitted ? " Your submission was received and is waiting to be graded." : ""}
                        </span>
                      </div>
                    )}
                    {selectedAssignment.score === null && !alreadySubmitted && selectedAssignment.extension?.open && (
                      <OpenedForYou extension={selectedAssignment.extension} />
                    )}
                    {selectedAssignment.closed && selectedAssignment.score === null && !alreadySubmitted && selectedAssignment.extension?.status !== "closed" && (
                      <p className="mt-2 text-xs text-stone-500">If you have a valid reason, talk to your teacher. They can open it again for you.</p>
                    )}
                    {!selectedAssignment.closed && selectedAssignment.status === "Missing" && selectedAssignment.allowLate && (
                      <p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-stone-600">Past due. Late submissions accepted.</p>
                    )}

                    {selectedAssignment.kind === "quiz" && selectedAssignment.quiz && (
                      selectedAssignment.quizResults ? (
                        <div className="mt-6 space-y-3">
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-stone-700">
                            <b className="block text-base text-emerald-800">
                              Quiz submitted · Score: {selectedAssignment.score ?? "–"} / {selectedAssignment.maxScore}
                            </b>
                            {selectedAssignment.quizKey
                              ? "The correct answers are shown below."
                              : "You can see which answers were right. The correct answers show after the deadline."}
                          </div>
                          <QuizReview questions={selectedAssignment.quiz} results={selectedAssignment.quizResults} answerKey={selectedAssignment.quizKey} />
                        </div>
                      ) : !selectedAssignment.closed && (
                        <>
                          {quizError && <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-school-red">{quizError}</p>}
                          <QuizTaker
                            key={selectedAssignment.id}
                            questions={selectedAssignment.quiz}
                            submitting={takingQuiz}
                            onSubmit={async (answers) => {
                              setTakingQuiz(true);
                              setQuizError("");
                              try {
                                await actions.takeQuiz(selectedAssignment.id, answers);
                              } catch (error) {
                                setQuizError(error.message);
                              } finally {
                                setTakingQuiz(false);
                              }
                            }}
                          />
                        </>
                      )
                    )}

                    {selectedAssignment.kind !== "quiz" && selectedSubmissionRecord && !preparingAnswer && (
                      <YourSubmission record={selectedSubmissionRecord} submissionType={selectedAssignment.submissionType}>
                        {selectedAssignment.score !== null || selectedSubmissionRecord.status === "Graded" ? (
                          <p className="text-sm text-stone-500">Graded work is final. Talk to your teacher if you have questions about your grade.</p>
                        ) : selectedSubmissionRecord.status === "Draft saved" ? (
                          !selectedAssignment.closed && (
                            <button type="button" onClick={() => setPreparingAnswer(true)} className="rounded-xl bg-school-red px-4 py-2.5 text-sm font-bold text-white hover:bg-school-red-dark">
                              Continue editing
                            </button>
                          )
                        ) : selectedAssignment.closed ? (
                          <p className="text-sm text-stone-500">Your submission is waiting to be graded.</p>
                        ) : attemptsLeft > 0 ? (
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm text-stone-600">
                              You have {plural(attemptsLeft, "attempt")} left. Your new submission will replace your current one for grading.
                            </p>
                            <button type="button" onClick={() => setConfirmingNewAttempt(true)} className="shrink-0 rounded-xl border border-school-red px-4 py-2.5 text-sm font-bold text-school-red hover:bg-red-50">
                              Submit another attempt
                            </button>
                          </div>
                        ) : (
                          <p className="text-sm font-semibold text-stone-600">No attempts left. Your latest submission will be graded.</p>
                        )}
                      </YourSubmission>
                    )}

                    {selectedAssignment.kind !== "quiz" && !selectedAssignment.notOpenYet && selectedAssignment.score === null && !preparingAnswer && !selectedAssignment.closed && !selectedSubmissionRecord && (
                      <button
                        type="button"
                        onClick={() => setPreparingAnswer(true)}
                        className="mt-6 rounded-xl bg-school-red px-4 py-2.5 text-sm font-bold text-white transition hover:bg-school-red-dark"
                      >
                        Prepare answer
                      </button>
                    )}

                    {selectedAssignment.kind !== "quiz" && selectedAssignment.score === null && preparingAnswer && !selectedAssignment.closed && (
                      <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-semibold text-stone-900">
                            {alreadySubmitted ? `New attempt (attempt ${attemptsUsed + 1} of ${maxAttempts})` : "Your answer"}
                          </h4>
                          {selectedSubmissionRecord && (
                            <button type="button" onClick={cancelEditing} className="text-sm font-semibold text-stone-600 hover:text-school-red">
                              Cancel
                            </button>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-stone-500">
                          {takesText && takesFile
                            ? "Write your answer, add a file, or both. Then save it as a draft or submit it for grading."
                            : takesText
                              ? "Write your answer, then save it as a draft or submit it for grading."
                              : "Add your file, then save it as a draft or submit it for grading."}
                        </p>
                        {takesText && (
                          <label className="mt-4 block text-sm font-semibold text-stone-800">
                            Written answer
                            <textarea
                              maxLength={20000}
                              rows={8}
                              value={answerText}
                              onChange={(event) => setAnswerText(event.target.value)}
                              placeholder="Type your answer here. Press Enter to start a new paragraph."
                              className="mt-2 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-normal leading-6 text-stone-900 outline-none focus:border-school-red"
                            />
                            <span className="mt-1 block text-xs font-normal text-stone-500">
                              {plural(countWords(answerText), "word")} · {answerText.length.toLocaleString("en-US")} / 20,000 characters
                            </span>
                          </label>
                        )}
                        {takesFile && (<>
                        <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-school-gold/60 bg-white p-4 text-sm font-bold text-school-red transition hover:border-school-red">
                          <Upload className="h-5 w-5" />
                          <span className="min-w-0 truncate">
                            {attachmentName ||
                              "Add attachment"}
                          </span>
                          <input
                            type="file"
                            className="sr-only"
                            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.gif,.webp,.zip"
                            onChange={(event) => {
                              const file = event.target.files?.[0] ?? null;
                              event.target.value = "";
                              if (file) setAttachmentFile(file);
                            }}
                          />
                        </label>
                        <p className="mt-2 text-xs text-stone-500">PDF, Word, PowerPoint, Excel, text, image, or ZIP • up to 10 MB</p>
                        </>)}
                        <div className="mt-4 flex flex-wrap gap-2">
                          {!alreadySubmitted && (
                            <button
                              type="button"
                              onClick={saveDraft}
                              disabled={saving}
                              className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-60"
                            >
                              <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save draft"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={requestFinalSubmission}
                            disabled={attemptsLeft <= 0}
                            className="flex items-center gap-2 rounded-xl bg-school-red px-4 py-2.5 text-sm font-bold text-white hover:bg-school-red-dark disabled:cursor-not-allowed disabled:bg-stone-300"
                          >
                            <Send className="h-4 w-4" /> {alreadySubmitted ? "Submit again" : "Submit for grading"}
                          </button>
                        </div>
                        {alreadySubmitted && (
                          <p className="mt-2 text-xs text-stone-500">
                            {attemptsLeft > 0
                              ? `You can replace your submission ${attemptsLeft} more ${attemptsLeft === 1 ? "time" : "times"} until it is graded.`
                              : "No attempts remaining."}
                          </p>
                        )}
                        {submissionStatus && (
                          <FeedbackBanner
                            type={submissionStatus === missingAnswerMessage ? "error" : "success"}
                            className="mt-3"
                            onDismiss={() => setSubmissionStatus("")}
                          >
                            {submissionStatus}
                          </FeedbackBanner>
                        )}
                      </div>
                    )}
                  </section>

                  <aside className="space-y-3">
                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                        Assignment
                      </p>
                      <dl className="mt-3 space-y-3 text-sm">
                        <div className="flex justify-between gap-2">
                          <dt className="text-stone-500">Grading period</dt>
                          <dd className="font-bold text-stone-800">
                            {selectedAssignment.gradingPeriod || "-"}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-stone-500">Accepts</dt>
                          <dd className="font-bold text-stone-800">
                            {selectedAssignment.type}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-stone-500">Start</dt>
                          <dd className="font-bold text-stone-800">
                            {selectedAssignment.start}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-stone-500">Due</dt>
                          <dd className="font-bold text-stone-800">
                            {selectedAssignment.due}
                          </dd>
                        </div>
                      </dl>
                    </div>
                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                        Score
                      </p>
                      <p className="mt-2 text-2xl font-bold text-stone-900">
                        {selectedAssignment.score ?? "–"}
                        <span className="text-base text-stone-400">
                          /{selectedAssignment.maxScore}
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-stone-500">
                        {selectedAssignment.score === null
                          ? "Not graded"
                          : selectedSubmissionRecord?.gradedBy
                            ? `Graded by ${selectedSubmissionRecord.gradedBy}`
                            : "Graded by your teacher"}
                      </p>
                    </div>
                    {selectedAssignment.score !== null && selectedAssignment.rubricScores?.length > 0 && (
                      <RubricBreakdown scores={selectedAssignment.rubricScores} />
                    )}
                    {selectedAssignment.score !== null && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Teacher feedback</p>
                        {selectedAssignment.feedback ? (
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-stone-700">{selectedAssignment.feedback}</p>
                        ) : (
                          <p className="mt-2 text-sm text-stone-600">Your teacher didn&apos;t add written feedback.</p>
                        )}
                        {(selectedSubmissionRecord?.gradedBy || selectedSubmissionRecord?.gradedAt) && (
                          <p className="mt-2 text-xs text-stone-500">
                            {[
                              selectedSubmissionRecord.gradedBy,
                              selectedSubmissionRecord.gradedAt && formatSchoolDate(new Date(selectedSubmissionRecord.gradedAt), { month: "short", day: "numeric", year: "numeric" }),
                            ].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                    )}
                    <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                        Submission
                      </p>
                      <p className="mt-2 text-sm font-semibold text-stone-600">
                        {selectedSubmissionRecord?.status === "Draft saved"
                          ? "Draft (not submitted)"
                          : selectedSubmissionRecord?.status === "Submitted for grading"
                            ? "Submitted"
                            : selectedSubmissionRecord?.status ?? (selectedAssignment.score !== null ? "Graded" : "No submission")}
                      </p>
                      <p className="mt-2 text-xs text-stone-500">
                        Attempts used: {attemptsUsed} of {maxAttempts}
                      </p>
                    </div>
                  </aside>
                </div>
              </div>
            ) : (
              <div>
                <div className="hidden grid-cols-[minmax(0,1fr)_125px_125px_90px] border-b border-stone-100 bg-stone-50 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-stone-400 sm:grid">
                  <span>Assignment</span>
                  <span>Start</span>
                  <span>Due</span>
                  <span className="text-right">Score</span>
                </div>
                <div className="divide-y divide-stone-100">
                  {!assignments.length && (
                    <EmptyState compact icon={ClipboardCheck} title="No assignments yet" description="Assignments from your teacher will appear here." />
                  )}
                  {assignments.map((assignment) => {
                    const savedSubmission =
                      studentSubmissions[
                        `${activeSubject.code}:${assignment.id}`
                      ];
                    return (
                      <button
                      key={assignment.id}
                      type="button"
                      onClick={() => openAssignment(assignment)}
                      className="grid grid-cols-1 w-full gap-3 px-5 py-4 text-left hover:bg-amber-50/60 sm:grid-cols-[minmax(0,1fr)_125px_125px_90px] sm:items-center"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red">
                          <ClipboardCheck className="h-5 w-5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-bold text-stone-900">
                            {assignment.title}
                          </span>
                          <span className="mt-1 block text-xs font-semibold text-stone-500">
                            {assignmentStatusLabel(assignment, savedSubmission)}
                          </span>
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 text-sm text-stone-500">
                        <CalendarDays className="h-4 w-4 sm:hidden" />
                        {assignment.start}
                      </span>
                      <span className="text-sm font-medium text-stone-600">
                        {assignment.due}
                      </span>
                      <span className="text-right text-base font-bold text-school-red">
                        {assignment.score ?? "–"}/{assignment.maxScore}
                      </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

          {activeTab === "My Mastery" && activeSubject && (
            <MyMastery
              subject={activeSubject}
              assignments={assignments}
              onOpenPeerLearning={() => onNavigate?.("Peer Learning")}
            />
          )}

          {activeTab === "Classmates" && (
            <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
              {!classmates.length && <p className="text-sm text-stone-500">No classmates are listed for this class yet.</p>}
              {messageError && <p role="alert" className="text-sm font-semibold text-school-red sm:col-span-2">{messageError}</p>}
              {classmates.map((classmate) => (
                <button
                  key={classmate.id}
                  type="button"
                  onClick={() => messageClassmate(classmate)}
                  disabled={openingChat === classmate.id}
                  aria-label={`Message ${classmate.name}`}
                  className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-stone-200 p-3 text-left transition hover:border-school-red hover:bg-amber-50 disabled:cursor-wait disabled:opacity-70"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-school-red text-sm font-black text-white">
                    {classmate.name
                      .split(" ")
                      .map((name) => name[0])
                      .slice(0, 2)
                      .join("")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold text-stone-900">{classmate.name}</span>
                    <span className="block text-xs text-stone-500">
                      {openingChat === classmate.id ? "Opening chat..." : `${activeSubject.section} • Classmate`}
                    </span>
                  </span>
                  <MessageCircle className="h-4 w-4 shrink-0 text-stone-300 group-hover:text-school-red" />
                </button>
              ))}
            </div>
          )}

          {activeTab === "Teacher" && (
            <div className="p-5 sm:p-6">
              <div className="flex flex-col items-center rounded-2xl bg-gradient-to-br from-red-50 to-amber-50 p-7 text-center">
                <span className="grid h-20 w-20 place-items-center rounded-full bg-school-red text-2xl font-black text-white">
                  {activeSubject.teacher
                    .split(" ")
                    .filter((name) => !name.includes("."))
                    .map((name) => name[0])
                    .join("")}
                </span>
                <h3 className="mt-4 text-xl font-semibold text-stone-900">
                  {activeSubject.teacher}
                </h3>
                <p className="mt-1 text-sm font-semibold text-school-red">
                  Subject Teacher
                </p>
                {activeSubject.teacherEmail && (
                  <p className="mt-2 text-sm text-stone-600">{activeSubject.teacherEmail}</p>
                )}
                <p className="mt-3 max-w-md text-sm leading-6 text-stone-600">
                  {activeSubject.teacherOfficeHours
                    ? `Consultation hours: ${activeSubject.teacherOfficeHours}`
                    : "Ask your teacher about consultation hours during class."}
                </p>
                {activeSubject.teacherBio && (
                  <p className="mt-2 max-w-md text-sm leading-6 text-stone-500">{activeSubject.teacherBio}</p>
                )}
                {activeSubject.teacherId && (
                  <button type="button" onClick={() => onNavigate?.("Messages")} className="mt-4 rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark">
                    Message your teacher
                  </button>
                )}
              </div>
            </div>
          )}
        </main>

        <aside className="space-y-4">
          <article className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
            <div className="flex items-center gap-2 text-school-red">
              <Megaphone className="h-5 w-5" />
              <p className="text-xs font-semibold uppercase tracking-wider">
                Announcement
              </p>
            </div>
            {courseAnnouncements[0] ? (
              <>
                <h3 className="mt-3 font-semibold text-stone-900">
                  {courseAnnouncements[0].title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-stone-600">
                  {courseAnnouncements[0].message}
                </p>
                <p className="mt-3 text-xs font-semibold text-stone-400">
                  Posted by {courseAnnouncements[0].author} • {formatRelativeTime(courseAnnouncements[0].createdAt, currentTime.getTime())}
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-stone-500">No announcements for this class yet.</p>
            )}
          </article>

          <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
              Course details
            </p>
            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-stone-500">Schedule</dt>
                <dd className="font-bold text-stone-800">
                  {activeSubject.fullSchedule || activeSubject.schedule}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-stone-500">Class</dt>
                <dd className="font-bold text-stone-800">{activeSubject.section}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-stone-500">Enrolled</dt>
                <dd className="font-bold text-stone-800">
                  {activeSubject.enrolledAt
                    ? formatDate(activeSubject.enrolledAt)
                    : "—"}
                </dd>
              </div>
            </dl>
          </article>
        </aside>
      </section>
      <ConfirmDialog
        open={confirmingSubmission}
        title="Submit this assignment for grading?"
        message={`You are submitting “${selectedAssignment?.title ?? "this assignment"}” with ${[answerText.trim() && takesText ? "your written answer" : "", attachmentName && takesFile ? attachmentName : ""].filter(Boolean).join(" and ") || "your work"}.${alreadySubmitted ? " It will replace your current submission for grading." : ""} Review it before continuing.`}
        confirmLabel="Submit for grading"
        processingLabel="Submitting..."
        variant="warning"
        onCancel={() => setConfirmingSubmission(false)}
        onConfirm={submitForGrading}
      />
      {viewingFile && (
        <SubmissionFileViewer
          filePath={viewingFile.path}
          fileName={viewingFile.name}
          fileSize={viewingFile.size}
          eyebrow={viewingFile.label}
          onClose={() => setViewingFile(null)}
        />
      )}
      <ConfirmDialog
        open={confirmingNewAttempt}
        title="Start another attempt?"
        message={`You have ${plural(attemptsLeft, "attempt")} left. Your new submission will replace your current one for grading. Your current work stays in Previous attempts.`}
        confirmLabel="Start new attempt"
        variant="warning"
        onCancel={() => setConfirmingNewAttempt(false)}
        onConfirm={() => {
          setConfirmingNewAttempt(false);
          setAttachmentFile(null);
          setAnswerText(selectedSubmissionRecord?.text ?? "");
          setPreparingAnswer(true);
        }}
      />
      <ConfirmDialog
        open={Boolean(pendingAssignment)}
        title="Discard unsaved changes?"
        message="Unsaved changes will be lost."
        confirmLabel="Discard changes"
        cancelLabel="Stay on page"
        variant="warning"
        onCancel={() => setPendingAssignment(null)}
        onConfirm={() => {
          const assignment = pendingAssignment;
          setPendingAssignment(null);
          showView({ courseTab: "Assignments", lessonId: null, assignmentId: assignment.id }, "child");
        }}
      />
    </div>
  );
}

// A module's handout or teacher material: View (in TraiSki) and Download.
// The teacher opened this assignment again for this student, until their own deadline.
function OpenedForYou({ extension }) {
  const until = formatSchoolDate(new Date(extension.openUntil), { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  return (
    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-stone-700">
      <b className="block text-emerald-800">Your teacher opened this for you: submit by {until}.</b>
      {extension.note && <span className="mt-1 block">Your teacher: “{extension.note}”</span>}
      <span className="mt-1 block text-xs text-stone-500">Your work will still be marked late.</span>
    </div>
  );
}
function ModuleFileRow({ icon: Icon, title, detail, busy, onView, onDownload }) {
  const action = "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-school-red hover:bg-red-50 disabled:opacity-60";
  return (
    <div className="flex items-center gap-3 border-b border-stone-100 px-4 py-3 text-sm">
      <Icon className="h-4 w-4 shrink-0 text-school-red" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-school-red">{title}</span>
        <span className="block truncate text-xs font-medium text-stone-500">{detail}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <button type="button" onClick={onView} className={action}>
          <Eye className="h-4 w-4" /> View
        </button>
        <button type="button" onClick={onDownload} disabled={busy} className={action}>
          <Download className="h-4 w-4" /> {busy ? "Saving..." : "Download"}
        </button>
      </span>
    </div>
  );
}

export default CourseWorkspace;
