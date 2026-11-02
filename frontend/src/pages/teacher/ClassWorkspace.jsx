import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock3,
  Download,
  Eye,
  EyeOff,
  FileText,
  Megaphone,
  MessageCircle,
  Pencil,
  Plus,
  Presentation,
  RotateCcw,
  Save,
  Search,
  Send,
  Trash2,
  Upload,
  X,
  UsersRound,
} from "lucide-react";
import { useTeacherData } from "../../contexts/teacherData";
import { currentGradingPeriod, gradingPeriods, teacherRequests, toDateTimeInput } from "../../utils/teacherApi";
import { formatDateTime } from "../../utils/dateTime";
import { gradeTotals, gradingRuleText, isWrittenFeedback, limitScore, limitWhole, suggestedFeedback, workStatus } from "../../utils/grading";

// An assignment title's length limit (the server's validateAssignment too).
const assignmentTitleMax = 100;
import { apiErrorMessage, downloadSubmissionFile, formatFileSize, maxUploadBytes, openModuleHandout, openModuleMaterial, submissionAttemptLimit, submissionParts, submissionTypeLabels } from "../../utils/sharedApi";
import SubmissionFileViewer from "../../components/SubmissionFileViewer";
import { lessonIcons } from "../student/lessonIcons";
import TeacherLessonView from "./TeacherLessonView";
import RubricEditor from "./RubricEditor";
import QuizBuilder from "./QuizBuilder";
import { answerKeyOf, newQuestion, quizProblem, quizTotal } from "../../utils/quiz";
import { QuizReview } from "../../components/QuizView";
import { RubricScoreSheet, RubricTable } from "../../components/RubricView";
import { rubricProblem, scaleRubric, splitScore, templateRubric } from "../../utils/rubric";
import PrintAttendanceButton from "./AttendanceSheet";
import {
  AdminModal,
  adminFieldClass,
  adminPrimaryButton,
  adminSecondaryButton,
} from "../../components/admin/AdminUI";
import useCurrentTime from "../../hooks/useCurrentTime";
import { formatRelativeTime } from "../../utils/dateTime";
import { ConfirmDialog, EmptyState, FeedbackBanner } from "../../components/UIFeedback";
import { useUnsavedChanges } from "../../contexts/unsavedChanges";
import UserAvatar from "../../components/UserAvatar";
import ModuleCard, { PeriodHeading } from "../../components/ModuleCard";
import CoverImageField from "../../components/CoverImageField";
import { groupByPeriod, moduleCoverSrc, subjectInitials } from "../../utils/moduleCovers";
import { competencyKey } from "../../utils/mastery";
import { plural } from "../../utils/plural";
import { NoFile, SubmittedFile, WrittenAnswer } from "../../components/SubmissionParts";
import { currentView, recordView, viewBack } from "../../utils/portalHistory";
import { messages } from "../../utils/messages.js";

const tabs = [
  "Overview",
  "Students",
  "Assignments",
  "Grades",
  "Modules",
  "Announcements",
];

const tabIcons = {
  Overview: BookOpen,
  Students: UsersRound,
  Assignments: ClipboardList,
  Grades: CheckCircle2,
  Modules: FileText,
  Announcements: Megaphone,
};

const statusStyles = {
  Submitted: "bg-stone-100 text-stone-700",
  Late: "bg-amber-100 text-stone-800",
  Graded: "bg-emerald-50 text-stone-800",
  Missing: "bg-red-50 text-school-red",
  "Not submitted": "bg-stone-100 text-stone-600",
};

function ClassWorkspace({
  subjectId,
  sectionId,
  initialTab = "Overview",
  initialAssignmentId = null,
  initialStudentId = null,
  onReturnToGradebook,
  onBack,
}) {
  const teacherData = useTeacherData();
  const { subject, section } = teacherData.findSection(subjectId, sectionId);
  const assignments = teacherData.getClassAssignments(subject, section);
  const modules = teacherData.getClassModules(subject, section);
  const announcements = teacherData.getClassAnnouncements(subject, section);
  const { actions } = teacherData;
  // The open tab, assignment, student and lesson are also kept in the
  // browser's history (utils/portalHistory), so Back and Forward, a refresh
  // and a copied link return to them.
  const initialView = currentView("Class Workspace", { teacherSectionId: sectionId });
  const [activeTab, setActiveTab] = useState(initialTab);
  const [selectedAssignmentId, setSelectedAssignmentId] =
    useState(initialAssignmentId);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState(initialStudentId);
  const [submissionFilter, setSubmissionFilter] = useState(null);
  // Grading opened from the Students or Grades tab (or the Gradebook page)
  // goes back there.
  const [reviewFrom, setReviewFrom] = useState(initialView?.teacherReviewFrom ?? null);
  const [openLessonId, setOpenLessonId] = useState(initialView?.teacherLessonId ?? null);

  const applyView = (view) => {
    setActiveTab(view.tab ?? "Overview");
    setSelectedAssignmentId(view.assignmentId ?? null);
    setSelectedSubmissionId(view.studentId ?? null);
    setReviewFrom(view.reviewFrom ?? null);
    setOpenLessonId(view.lessonId ?? null);
  };
  // Shows a view and records it as a step in the history (mode: see recordView).
  const showView = (view, mode = "push") => {
    const next = {
      tab: activeTab,
      assignmentId: selectedAssignmentId,
      studentId: selectedSubmissionId,
      reviewFrom,
      lessonId: openLessonId,
      ...view,
    };
    applyView(next);
    recordView({
      teacherClassTab: next.tab,
      teacherAssignmentId: next.assignmentId ?? null,
      teacherStudentId: next.studentId ?? null,
      teacherReviewFrom: next.reviewFrom ?? null,
      teacherLessonId: next.lessonId ?? null,
    }, mode);
  };
  // Back and Forward within this class.
  useEffect(() => {
    const sync = () => {
      const view = currentView("Class Workspace", { teacherSectionId: sectionId });
      if (!view) return;
      setActiveTab(view.teacherClassTab ?? "Overview");
      setSelectedAssignmentId(view.teacherAssignmentId ?? null);
      setSelectedSubmissionId(view.teacherStudentId ?? null);
      setReviewFrom(view.teacherReviewFrom ?? null);
      setOpenLessonId(view.teacherLessonId ?? null);
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [sectionId]);

  const selectedAssignment = assignments.find(
    (assignment) => assignment.id === selectedAssignmentId,
  );
  const selectedSubmission = selectedAssignment?.submissions.find(
    (submission) => submission.id === selectedSubmissionId,
  );

  const changeTab = (tab) => {
    setSubmissionFilter(null);
    showView({ tab, assignmentId: null, studentId: null, reviewFrom: null, lessonId: null });
  };

  // One student's work on one assignment, ready to grade.
  const openSubmission = (assignmentId, studentId, from) => {
    setSubmissionFilter(null);
    showView({ tab: "Assignments", assignmentId, studentId, reviewFrom: from, lessonId: null }, "child");
  };

  const saveGrade = ({ score, feedback }) =>
    actions.saveGrade(selectedAssignmentId, selectedSubmissionId, score, feedback);

  const openAssignment = (assignmentId) => {
    setSubmissionFilter(null);
    showView({ tab: "Assignments", assignmentId, studentId: null, reviewFrom: null, lessonId: null }, "child");
  };

  const classOptions = teacherData.teacherSubjects.flatMap((item) =>
    item.sections.map((option) => ({ id: option.id, label: `${item.name} – ${option.name}` })),
  );

  let workspaceContent;

  if (activeTab === "Overview") {
    workspaceContent = (
      <OverviewPanel
        assignments={assignments}
        announcements={announcements}
        modules={modules}
        section={section}
        onOpenAssignment={openAssignment}
        onOpenTab={changeTab}
      />
    );
  } else if (activeTab === "Students") {
    workspaceContent = (
      <StudentsPanel
        assignments={assignments}
        subject={subject}
        section={section}
        onOpenSubmission={(assignmentId, studentId) => openSubmission(assignmentId, studentId, "Students")}
      />
    );
  } else if (activeTab === "Assignments") {
    if (selectedAssignment && selectedSubmission) {
      // Previous / Next student, in the submission list's order.
      const reviewOrder = selectedAssignment.submissions;
      const reviewIndex = reviewOrder.findIndex((item) => item.id === selectedSubmission.id);
      // The next handed-in work still waiting for a grade (after this one, wrapping around).
      const nextUngraded = [...reviewOrder.slice(reviewIndex + 1), ...reviewOrder.slice(0, reviewIndex)]
        .find((item) => item.submittedAtTime && item.status !== "Graded");
      workspaceContent = (
        <SubmissionReview
          key={`${selectedAssignment.id}-${selectedSubmission.id}`}
          assignment={selectedAssignment}
          submission={selectedSubmission}
          subject={subject}
          section={section}
          backLabel={reviewFrom ? `Back to ${reviewFrom}` : "Back to Submissions"}
          position={{ index: reviewIndex + 1, total: reviewOrder.length }}
          // Previous / Next replace this step, so Back still returns to the list.
          onPrev={reviewIndex > 0 ? () => showView({ studentId: reviewOrder[reviewIndex - 1].id }, "replace") : null}
          onNext={reviewIndex < reviewOrder.length - 1 ? () => showView({ studentId: reviewOrder[reviewIndex + 1].id }, "replace") : null}
          onBack={() => {
            if (reviewFrom === "Gradebook") {
              onReturnToGradebook?.();
              return;
            }
            viewBack(() =>
              showView(reviewFrom
                ? { tab: reviewFrom, assignmentId: null, studentId: null, reviewFrom: null }
                : { studentId: null }),
            );
          }}
          onSave={saveGrade}
          nextUngradedName={nextUngraded?.name ?? null}
          onNextUngraded={nextUngraded ? () => showView({ studentId: nextUngraded.id }, "replace") : null}
        />
      );
    } else if (selectedAssignment) {
      workspaceContent = (
        <SubmissionList
          assignment={selectedAssignment}
          subject={subject}
          section={section}
          filterBy={submissionFilter}
          onBack={() => viewBack(() => {
            setSubmissionFilter(null);
            showView({ assignmentId: null });
          })}
          onFilterChange={setSubmissionFilter}
          onSelect={(studentId) => showView({ studentId }, "child")}
        />
      );
    } else {
      workspaceContent = (
        <AssignmentList
          assignments={assignments}
          subject={subject}
          section={section}
          classOptions={classOptions}
          premade={teacherData.getClassPremade(section)}
          modulesFor={teacherData.getModulesByClassId}
          actions={actions}
          onSelect={(assignmentId) => {
            setSubmissionFilter(null);
            showView({ assignmentId }, "child");
          }}
        />
      );
    }
  } else if (activeTab === "Grades") {
    workspaceContent = (
      <GradesTable
        assignments={assignments}
        subject={subject}
        section={section}
        onOpenAssignment={openAssignment}
        onOpenSubmission={(assignmentId, studentId) => openSubmission(assignmentId, studentId, "Grades")}
      />
    );
  } else if (activeTab === "Modules") {
    workspaceContent = (
      <ModulesPanel
        modules={modules}
        subject={subject}
        section={section}
        actions={actions}
        classOptions={classOptions}
        modulesFor={teacherData.getModulesByClassId}
        onOpenAssignment={openAssignment}
        // Opened from a module on the Modules page: start on that module.
        initialModuleId={initialAssignmentId}
        openLessonId={openLessonId}
        onOpenLesson={(lessonId, mode = "child") => showView({ lessonId }, mode)}
        onCloseLesson={() => viewBack(() => showView({ lessonId: null }))}
      />
    );
  } else if (activeTab === "Announcements") {
    workspaceContent = (
      <AnnouncementsPanel
        announcements={announcements}
        subject={subject}
        section={section}
        subjects={teacherData.teacherSubjects}
        actions={actions}
      />
    );
  } else {
    workspaceContent = (
      <Placeholder tab={activeTab} subject={subject} section={section} />
    );
  }

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl bg-school-red text-white shadow-lg">
        <img
          src={subject.image}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-school-red via-school-red/95 to-school-red-dark/90" />
        <div className="relative px-4 py-5 sm:px-8 sm:py-6">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 text-sm font-bold text-red-100 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Classes
          </button>
          <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-100">
                {subject.code} / Class Workspace
              </p>
              <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{subject.name}</h1>
              <p className="mt-1 text-sm font-semibold text-red-100">
                {section.name} / {section.students} Students
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm">
              <p className="font-semibold">{section.schedule}</p>
              <p className="mt-1 text-xs text-red-100">
                Current class schedule
              </p>
            </div>
          </div>
        </div>
        <div className="h-1.5 bg-school-gold" />
      </section>

      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <nav
          className="flex gap-1 overflow-x-auto border-b border-stone-200 p-2"
          aria-label="Class workspace tabs"
        >
          {tabs.map((tab) => {
            const Icon = tabIcons[tab];
            return (
              <button
                key={tab}
                type="button"
                onClick={() => changeTab(tab)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  activeTab === tab
                    ? "bg-school-red text-white"
                    : "text-stone-600 hover:bg-amber-50 hover:text-school-red"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab}
              </button>
            );
          })}
        </nav>

        {workspaceContent}
      </section>
    </div>
  );
}

function OverviewPanel({
  assignments,
  announcements,
  modules,
  section,
  onOpenAssignment,
  onOpenTab,
}) {
  const totalMissing = assignments.reduce(
    (total, assignment) => total + assignment.missing,
    0,
  );
  const totalGraded = assignments.reduce(
    (total, assignment) => total + assignment.graded,
    0,
  );
  const overviewCards = [
    [section.students, "Students", UsersRound, "Students", "bg-red-50"],
    [
      assignments.length,
      "Assignments",
      ClipboardList,
      "Assignments",
      "bg-amber-50",
    ],
    [
      totalGraded,
      "Graded submissions",
      CheckCircle2,
      "Grades",
      "bg-emerald-50",
    ],
    [
      totalMissing,
      "Missing submissions",
      Clock3,
      "Assignments",
      "bg-violet-50",
    ],
  ];

  return (
    <div>
      <WorkspaceHeading
        eyebrow={section.name}
        title="Class overview"
        description="A quick view of your class activity and learning materials."
      />
      <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-4">
        {overviewCards.map(([value, label, Icon, tab, background]) => (
          <button
            key={label}
            type="button"
            onClick={() => onOpenTab(tab)}
            className="group flex items-center gap-4 rounded-xl border border-stone-200 bg-white p-4 text-left transition hover:border-school-red/40 hover:bg-amber-50 hover:shadow-md"
          >
            <span
              className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-school-red ${background}`}
            >
              <Icon className="h-6 w-6" />
            </span>
            <span>
              <b className="block text-2xl font-bold text-stone-900">
                {value}
              </b>
              <span className="text-sm text-stone-500">{label}</span>
            </span>
            <ChevronRight className="ml-auto h-5 w-5 text-stone-300 group-hover:text-school-red" />
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 border-t border-stone-100 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <article className="rounded-xl border border-stone-200 bg-white">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                Coursework
              </p>
              <h3 className="mt-1 text-lg font-semibold text-stone-900">
                Recent assignments
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onOpenTab("Assignments")}
              className="text-sm font-semibold text-school-red hover:underline"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-stone-100">
            {assignments.map((assignment) => (
              <button
                key={assignment.id}
                type="button"
                onClick={() => onOpenAssignment(assignment.id)}
                className="group flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-amber-50"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-red-50 text-school-red">
                  <ClipboardList className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm text-stone-900">
                    {assignment.title}
                  </b>
                  <span className="text-xs text-stone-500">
                    Due {assignment.due}
                  </span>
                </span>
                <span className="text-right">
                  <b className="block text-sm text-stone-800">
                    {assignment.submitted}/{section.students}
                  </b>
                  <span className="text-xs text-stone-500">submitted</span>
                </span>
                <ChevronRight className="h-4 w-4 text-stone-300 group-hover:text-school-red" />
              </button>
            ))}
          </div>
        </article>

        <aside className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <button
            type="button"
            onClick={() => onOpenTab("Modules")}
            className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-left hover:bg-amber-50"
          >
            <span className="flex items-center gap-2 text-school-red">
              <FileText className="h-5 w-5" />
              <b>Modules</b>
            </span>
            <p className="mt-3 text-2xl font-bold text-stone-900">
              {modules.filter((module) => module.published).length} published
            </p>
            <p className="mt-1 text-sm text-stone-500">
              of {modules.length} learning modules
            </p>
          </button>
          <button
            type="button"
            onClick={() => onOpenTab("Announcements")}
            className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-left hover:shadow-md"
          >
            <span className="flex items-center gap-2 text-school-red">
              <Megaphone className="h-5 w-5" />
              <b>Announcements</b>
            </span>
            <p className="mt-3 text-2xl font-bold text-stone-900">
              {announcements.length} posted
            </p>
            <p className="mt-1 text-sm text-stone-500">for this section</p>
          </button>
        </aside>
      </div>
    </div>
  );
}

// Each student's standing in this class. "Missing" lists the assignments
// past the deadline with nothing handed in. Open a student to see every assignment and
// grade any of them.
function StudentsPanel({ assignments, subject, section, onOpenSubmission }) {
  const { getClassRoster } = useTeacherData();
  const [searchQuery, setSearchQuery] = useState("");
  const [openId, setOpenId] = useState(null);
  // From the class roster, so a class without assignments still lists its students.
  const students = getClassRoster(section).map(({ user_id: id, name, lrn }) => {
    // Only assignments given to this student (late joiners skip earlier ones).
    const work = assignments
      .map((assignment) => ({
        assignment,
        record: assignment.submissions.find((submission) => submission.id === id),
      }))
      .filter((item) => item.record);
    // The Gradebook's rule (utils/grading): percent of points, missing work as 0.
    const { percent } = gradeTotals(
      work.map((item) => ({ status: workStatus(item.record), score: item.record.grade, maxScore: item.assignment.maxPoints })),
    );
    return {
      id,
      name,
      lrn,
      work,
      missing: work.filter((item) => item.record.status === "Missing"),
      average: percent,
    };
  });
  const visibleStudents = students.filter(
    (student) =>
      `${student.name} ${student.lrn}`.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );
  const columns = "grid-cols-[minmax(0,1fr)_110px_100px_24px]";

  return (
    <div>
      <WorkspaceHeading
        eyebrow={`${subject.name} / ${section.name}`}
        title="Students"
        description="Click a student to see each assignment and grade it."
      />
      <div className="flex flex-col gap-3 border-b border-stone-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 sm:max-w-md">
          <Search className="h-4 w-4 shrink-0 text-stone-400" />
          <input maxLength={100}
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search student name"
            className="min-w-0 flex-1 bg-transparent text-sm text-stone-900 outline-none"
          />
        </label>
        <PrintAttendanceButton subject={subject} section={section} />
      </div>
      <dl className="grid gap-x-6 gap-y-1 border-b border-stone-100 bg-stone-50/60 px-5 py-3 text-xs text-stone-600 sm:grid-cols-2">
        <div><dt className="inline font-bold text-school-red">Missing:</dt> <dd className="inline">deadline passed and nothing handed in</dd></div>
        <div><dt className="inline font-bold text-stone-800">Average:</dt> <dd className="inline">{gradingRuleText.replace(/^Average = /, "")}</dd></div>
      </dl>

      <div className="overflow-x-auto">
        <div className="min-w-[560px]">
          <div className={`grid ${columns} bg-stone-50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-400`}>
            <span>Student</span>
            <span>Missing</span>
            <span>Average</span>
            <span />
          </div>
          <div className="divide-y divide-stone-100">
            {visibleStudents.map((student) => {
              const open = openId === student.id;
              return (
                <div key={student.id}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenId(open ? null : student.id)}
                    className={`group grid w-full ${columns} items-center px-5 py-3.5 text-left hover:bg-amber-50 ${open ? "bg-amber-50/60" : ""}`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <UserAvatar userId={student.id} name={student.name} className="h-10 w-10 bg-school-red text-xs font-black text-white" />
                      <span className="min-w-0">
                        <b className="block text-sm text-stone-800">{student.name}</b>
                        {student.missing.length > 0 ? (
                          <span className="block truncate text-xs font-semibold text-school-red">
                            Missing: {student.missing.map((item) => item.assignment.title).join(", ")}
                          </span>
                        ) : (
                          student.lrn && <span className="block text-xs text-stone-500">LRN {student.lrn}</span>
                        )}
                      </span>
                    </span>
                    <span className={`text-sm font-bold ${student.missing.length ? "text-school-red" : "text-stone-500"}`}>
                      {student.missing.length}
                    </span>
                    <span className="text-sm font-bold text-stone-800">
                      {student.average === null ? "-" : `${student.average}%`}
                    </span>
                    <ChevronDown className={`h-4 w-4 text-stone-400 transition group-hover:text-school-red ${open ? "rotate-180" : ""}`} />
                  </button>
                  {open && (
                    <div className="border-t border-stone-100 bg-stone-50/60 px-5 py-3 sm:pl-[4.75rem]">
                      {student.work.length ? (
                        <ul className="divide-y divide-stone-100 overflow-hidden rounded-xl border border-stone-200 bg-white">
                          {student.work.map(({ assignment, record }) => (
                            <li key={assignment.id}>
                              <button
                                type="button"
                                onClick={() => onOpenSubmission(assignment.id, student.id)}
                                className="group/row flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-amber-50"
                              >
                                <span className="min-w-0 flex-1">
                                  <b className="block truncate text-sm text-stone-800">{assignment.title}</b>
                                  <span className="block text-xs text-stone-500">{assignment.gradingPeriod} • Due {assignment.due}</span>
                                </span>
                                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[record.status]}`}>
                                  {record.status}
                                </span>
                                <span className="w-16 shrink-0 text-right text-sm font-bold text-stone-800">
                                  {record.grade === null ? "-" : `${record.grade}/${assignment.maxPoints}`}
                                </span>
                                <ChevronRight className="h-4 w-4 shrink-0 text-stone-300 group-hover/row:text-school-red" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="py-2 text-sm text-stone-500">No assignments given to this student yet.</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {!visibleStudents.length && (
              <p className="px-5 py-10 text-center text-sm text-stone-500">
                No students match your search.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Who finished a module, for the teacher: lessons done and when each student
// pressed "Finish module" (accepted only once every lesson is done).
const progressStyles = {
  Finished: "bg-emerald-50 text-emerald-700",
  "Not finished yet": "bg-amber-50 text-amber-800",
  "In progress": "bg-sky-50 text-sky-700",
  "Not started": "bg-stone-100 text-stone-500",
};

function ModuleProgress({ progress, open, onToggle }) {
  if (!progress.length) return null;
  const finished = progress.filter((student) => student.status === "Finished").length;
  const sorted = [...progress].sort(
    (a, b) => Object.keys(progressStyles).indexOf(b.status) - Object.keys(progressStyles).indexOf(a.status)
      || (a.lastName ?? a.name).localeCompare(b.lastName ?? b.name),
  );
  return (
    <div className="border-b border-stone-200">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 py-2.5 text-left hover:text-school-red">
        <UsersRound className="h-4 w-4 shrink-0 text-school-red" />
        <span className="flex-1 text-sm font-semibold text-stone-800">
          Student progress · {finished} of {progress.length} finished
        </span>
        {open ? <ChevronUp className="h-4 w-4 text-school-red" /> : <ChevronDown className="h-4 w-4 text-stone-400" />}
      </button>
      {open && (
        <div className="overflow-x-auto pb-3">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-stone-400">
              <tr>
                <th className="py-2 font-semibold">Student</th>
                <th className="py-2 font-semibold">Lessons done</th>
                <th className="py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sorted.map((student) => (
                <tr key={student.id}>
                  <td className="py-2 font-semibold text-stone-800">{student.name}</td>
                  <td className="py-2 tabular-nums text-stone-600">{student.done}/{student.total}</td>
                  <td className="py-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${progressStyles[student.status]}`}>
                      {student.status === "Finished"
                        ? `Finished ${formatDateTime(student.finishedAt)}`
                        : student.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-stone-500">
            A student is finished after reading every lesson, submitting the activity and taking the quiz, then pressing Finish module.
          </p>
        </div>
      )}
    </div>
  );
}

// Adding the teacher's own file to a module: a title students will see and
// the file itself (PowerPoint, PDF, Word, image...).
function AddMaterialDialog({ module, onClose, onSave }) {
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  // The file field is this button alone: a plain file input opens the picker
  // from anywhere on it, including the "No file chosen" text.
  const fileInput = useRef(null);
  // The title the file filled in by itself, so removing the file takes it
  // back out again while a title the teacher typed stays.
  const [filledTitle, setFilledTitle] = useState("");
  const chooseFile = (chosen) => {
    if (chosen && !isHandoutType(chosen)) {
      setFile(null);
      setError(handoutTypeMessage);
      return;
    }
    setFile(chosen);
    setError("");
    if (chosen && !title) {
      const fromName = chosen.name.replace(/\.[^.]+$/, "");
      setTitle(fromName);
      setFilledTitle(fromName);
    }
  };
  const removeFile = () => {
    setFile(null);
    setError("");
    if (title === filledTitle) setTitle("");
    setFilledTitle("");
    // Clearing the input lets the same file be chosen again right after.
    if (fileInput.current) fileInput.current.value = "";
  };
  const save = async () => {
    if (!file) {
      setError("File is required.");
      return;
    }
    if (file.size > maxUploadBytes) {
      setError(messages.fileTooLarge);
      return;
    }
    setSaving(true);
    try {
      await onSave(title.trim(), file);
    } catch (problem) {
      setError(problem.message);
      setSaving(false);
    }
  };
  return (
    <AdminModal
      eyebrow={module.title}
      title="Add your own PowerPoint or handout"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button>
          <button type="button" onClick={save} disabled={saving} className={adminPrimaryButton}>{saving ? "Uploading..." : "Add file"}</button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="block text-sm font-semibold text-stone-700">
          File
          <input
            id="material-file"
            ref={fileInput}
            type="file"
            accept={handoutTypes}
            aria-label="File"
            className="sr-only"
            onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
          />
          <div className="mt-2 flex items-center gap-3 rounded-xl border border-stone-200 px-3 py-2">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="shrink-0 rounded-lg bg-school-red px-3 py-1.5 text-sm font-semibold text-white hover:bg-school-red-dark"
            >
              Choose file
            </button>
            <span className="min-w-0 flex-1 truncate font-normal text-stone-500">
              {file ? `${file.name} · ${formatFileSize(file.size)}` : "No file chosen"}
            </span>
            {file && (
              <button
                type="button"
                onClick={removeFile}
                aria-label={`Remove ${file.name}`}
                title="Remove this file"
                className="shrink-0 rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-school-red"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <span className="mt-1 block text-xs font-normal text-stone-500">PowerPoint, PDF or Word, up to 10 MB.</span>
        </div>
        <label htmlFor="material-title" className="block text-sm font-semibold text-stone-700">
          Title students will see
          <input
            id="material-title"
            value={title}
            maxLength={200}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Example: Lecture slides - Earth's subsystems"
            className={adminFieldClass}
          />
        </label>
        {error && <p className="text-sm font-semibold text-school-red">{error}</p>}
      </div>
    </AdminModal>
  );
}

// What a teacher may hand to a class. The server checks the same list.
const handoutTypes = ".pdf,.doc,.docx,.ppt,.pptx";
const handoutTypeMessage = "PowerPoint, PDF or Word only.";
const isHandoutType = (file) =>
  handoutTypes.split(",").some((extension) => file.name.toLowerCase().endsWith(extension));

function ModulesPanel({ modules, subject, section, actions, classOptions, modulesFor, onOpenAssignment, initialModuleId = null, openLessonId, onOpenLesson, onCloseLesson }) {
  const { isTermHidden, getModuleProgress, getClassArchivedModules } = useTeacherData();
  const archivedModules = getClassArchivedModules(section);
  const [showArchived, setShowArchived] = useState(false);
  const [restoringId, setRestoringId] = useState(null);
  const [termBusy, setTermBusy] = useState(null);
  const [progressModuleId, setProgressModuleId] = useState(null);
  const [expandedModuleId, setExpandedModuleId] = useState(
    modules.some((module) => module.id === initialModuleId) ? initialModuleId : null,
  );
  // Scroll to the module the teacher came to see.
  useEffect(() => {
    if (initialModuleId) document.getElementById(`module-${initialModuleId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [initialModuleId]);
  const [pendingModule, setPendingModule] = useState(null);
  const [archivingModule, setArchivingModule] = useState(null);
  const [editingModule, setEditingModule] = useState(null);
  const [notice, setNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");
  const [handoutBusyId, setHandoutBusyId] = useState(null);
  const [removingHandout, setRemovingHandout] = useState(null);
  const [addingMaterialTo, setAddingMaterialTo] = useState(null);
  const [removingMaterial, setRemovingMaterial] = useState(null);
  const [materialBusyId, setMaterialBusyId] = useState(null);
  const openMaterial = async (material) => {
    setMaterialBusyId(material.id);
    try {
      await openModuleMaterial(material.id, material.name);
    } catch (error) {
      setNotice("");
      setErrorNotice(error.message);
    } finally {
      setMaterialBusyId(null);
    }
  };
  const [givingAssignment, setGivingAssignment] = useState(null);
  const [addingToModule, setAddingToModule] = useState(null);

  const runAction = async (action, successMessage) => {
    try {
      await action();
      setErrorNotice("");
      setNotice(successMessage);
    } catch (error) {
      setNotice("");
      setErrorNotice(error.message);
    }
  };

  const openHandout = async (module) => {
    setHandoutBusyId(module.id);
    try {
      await openModuleHandout(module.id, module.handout.name);
    } catch (error) {
      setNotice("");
      setErrorNotice(error.message);
    } finally {
      setHandoutBusyId(null);
    }
  };

  const uploadHandout = async (module, event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!isHandoutType(file)) {
      setNotice("");
      setErrorNotice(handoutTypeMessage);
      return;
    }
    if (file.size > maxUploadBytes) {
      setNotice("");
      setErrorNotice(messages.fileTooLarge);
      return;
    }
    setHandoutBusyId(module.id);
    await runAction(() => actions.saveHandout(module.id, file), "Handout saved.");
    setHandoutBusyId(null);
  };

  const banners = (
    <>
      {notice && <div className="px-4 pt-4 sm:px-5"><FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner></div>}
      {errorNotice && <div className="px-4 pt-4 sm:px-5"><FeedbackBanner type="error" onDismiss={() => setErrorNotice("")}>{errorNotice}</FeedbackBanner></div>}
    </>
  );

  // Giving a pre-made assignment, and adding a teacher's own assignment to a
  // module; both work from the module list and from a lesson page.
  const assignmentDialogs = (
    <>
      {givingAssignment && (
        <GiveAssignmentDialog
          assignment={givingAssignment}
          subject={subject}
          section={section}
          onClose={() => setGivingAssignment(null)}
          onGive={async (details) => {
            await actions.giveAssignment(givingAssignment.id, details);
            setErrorNotice("");
            setNotice(`${givingAssignment.title} was given to ${section.name}. Students can see it now.`);
            setGivingAssignment(null);
          }}
        />
      )}
      {addingToModule && (
        <AssignmentForm
          assignment={{}}
          subject={subject}
          section={section}
          classOptions={classOptions}
          modulesFor={modulesFor}
          initialModuleId={addingToModule.id}
          onClose={() => setAddingToModule(null)}
          onSave={async (form) => {
            await actions.createAssignment(section.id, form);
            setErrorNotice("");
            setNotice(
              form.give
                ? `${form.title.trim()} was given to ${section.name}.`
                : `${form.title.trim()} was saved as pre-made. Give it when you are ready.`,
            );
            setAddingToModule(null);
          }}
        />
      )}
    </>
  );

  const lessonModule = openLessonId && modules.find((module) => module.sections.some((item) => item.id === openLessonId));
  if (lessonModule) {
    return (
      <div>
        {banners}
        <TeacherLessonView
          module={lessonModule}
          lessonId={openLessonId}
          students={section.students}
          onBack={onCloseLesson}
          onOpenLesson={(lessonId) => onOpenLesson(lessonId, "replace")}
          onOpenAssignment={onOpenAssignment}
          onGiveAssignment={setGivingAssignment}
          onSaveQuizSettings={actions.saveQuizSettings}
        />
        {assignmentDialogs}
      </div>
    );
  }

  return (
    <div>
      <WorkspaceHeading
        eyebrow={section.name}
        title="Modules"
        description="Each module has its handout, lessons and an assignment. Give an assignment when the class reaches it, or add your own."
        action={
          <button type="button" onClick={() => setEditingModule({})} className="flex items-center gap-2 rounded-lg bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark">
            <Plus className="h-4 w-4" />
            New module
          </button>
        }
      />
      {banners}
      <section className="mx-4 mt-4 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:mx-5">
        <p className="text-sm font-semibold text-stone-800">What students can see</p>
        <p className="mt-0.5 text-xs leading-5 text-stone-500">
          Hide a term to stop students from opening its modules, lessons and quizzes, for example during an in-class quiz. Assignments you already gave stay in their list.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-3">
          {gradingPeriods.map((period) => {
            const hidden = isTermHidden(section, period);
            const count = modules.filter((module) => module.gradingPeriod === period).length;
            return (
              <button
                key={period}
                type="button"
                aria-pressed={!hidden}
                disabled={termBusy === period}
                onClick={async () => {
                  setTermBusy(period);
                  await runAction(
                    () => actions.setTermHidden(section, period, !hidden),
                    hidden ? `${period} is visible to students again.` : `${period} is hidden. Students cannot open its modules, lessons or quizzes.`,
                  );
                  setTermBusy(null);
                }}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition disabled:opacity-60 ${
                  hidden ? "border-stone-300 bg-stone-200 text-stone-500" : "border-emerald-200 bg-white text-stone-800 hover:border-school-red/40"
                }`}
              >
                {hidden ? <EyeOff className="h-4 w-4 shrink-0" /> : <Eye className="h-4 w-4 shrink-0 text-emerald-700" />}
                <span className="min-w-0 flex-1">
                  <b className="block">{period}</b>
                  <span className="block text-xs">{hidden ? "Hidden · tap to show" : `Visible · ${count} ${count === 1 ? "module" : "modules"}`}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
      <div className="grid gap-3 p-4 sm:p-5">
        {!modules.length && <div className="rounded-xl border border-dashed border-stone-300"><EmptyState compact icon={FileText} title="No modules yet" description="Create the first learning module for this section." /></div>}
        {groupByPeriod(modules, (module) => module.gradingPeriod).map(({ period, items }) => (
          <Fragment key={period}>
            <PeriodHeading
              period={period}
              count={items.length}
              note={isTermHidden(section, period) ? " · hidden from students" : null}
            />
            {items.map(({ module }) => {
              const expanded = expandedModuleId === module.id;
              const waiting = module.sections.filter((item) => item.assignment && !item.assignment.given).length;
              const termHidden = isTermHidden(section, module.gradingPeriod);
              const progress = getModuleProgress(section, module);
              const finished = progress.filter((student) => student.status === "Finished").length;
              return (
                <ModuleCard
                  key={module.id}
                  id={`module-${module.id}`}
                  cover={moduleCoverSrc(module, subject.id)}
                  coverLabel={subjectInitials(subject.name)}
                  number={module.number}
                  title={module.title}
                  period={module.gradingPeriod}
                  description={module.description}
                  muted={termHidden}
                  sectionCount={module.sections.length}
                  expanded={expanded}
                  onToggle={() => setExpandedModuleId(expanded ? null : module.id)}
                  extras={
                    <div>
                      {module.published && progress.length > 0 && (
                        <span className={`mr-2 mt-1.5 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${finished === progress.length ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"}`}>
                          {finished} of {progress.length} finished
                        </span>
                      )}
                      {termHidden && (
                        <span className="mr-2 mt-1.5 inline-flex items-center gap-1 rounded-full bg-stone-200 px-2.5 py-0.5 text-xs font-semibold text-stone-600">
                          <EyeOff className="h-3 w-3" /> Hidden from students ({module.gradingPeriod})
                        </span>
                      )}
                      {waiting > 0 && (
                        <span className="mt-1.5 inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          {waiting === 1 ? "1 assignment not given yet" : `${waiting} assignments not given yet`}
                        </span>
                      )}
                    </div>
                  }
                  controls={
                    <>
                      <button
                        type="button"
                        onClick={() => setPendingModule(module)}
                        className={`flex shrink-0 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${
                          module.published
                            ? "bg-emerald-50 text-stone-800"
                            : "bg-stone-100 text-stone-600"
                        }`}
                      >
                        {module.published ? (
                          <Eye className="h-4 w-4" />
                        ) : (
                          <EyeOff className="h-4 w-4" />
                        )}
                        {module.published ? "Published" : "Draft"}
                      </button>
                      <span className="flex shrink-0 gap-1">
                        <button type="button" onClick={() => setEditingModule(module)} aria-label={`Edit ${module.title}`} className="rounded-lg p-2 text-stone-400 hover:bg-amber-50 hover:text-school-red">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => setArchivingModule(module)} aria-label={`Archive ${module.title}`} className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-school-red">
                          <Archive className="h-4 w-4" />
                        </button>
                      </span>
                    </>
                  }
                >
                  <div className="border-t border-stone-100 bg-stone-50 px-4 py-3">
                    <ModuleProgress
                      progress={progress}
                      open={progressModuleId === module.id}
                      onToggle={() => setProgressModuleId((current) => (current === module.id ? null : module.id))}
                    />
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-stone-200 py-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-school-red" />
                      {module.handout ? (
                        <button
                          type="button"
                          onClick={() => openHandout(module)}
                          disabled={handoutBusyId === module.id}
                          className="min-w-0 flex-1 text-left disabled:opacity-60"
                        >
                          <span className="block text-sm font-bold text-school-red hover:underline">Handout</span>
                          <span className="block truncate text-xs text-stone-500">
                            {module.handout.name}
                            {module.handout.size ? ` · ${Math.max(1, Math.round(module.handout.size / 1024))} KB` : ""}
                          </span>
                        </button>
                      ) : (
                        <span className="min-w-0 flex-1 text-sm text-stone-500">No handout yet. Upload one for students to open and download.</span>
                      )}
                      <span className="flex shrink-0 items-center gap-1">
                        {module.handout && (
                          <button type="button" onClick={() => openHandout(module)} disabled={handoutBusyId === module.id} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-school-red hover:bg-amber-50 disabled:opacity-60">
                            <Download className="h-4 w-4" /> Open
                          </button>
                        )}
                        <label className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-amber-50 hover:text-school-red ${handoutBusyId === module.id ? "pointer-events-none opacity-60" : ""}`}>
                          <Upload className="h-4 w-4" />
                          {handoutBusyId === module.id ? "Saving..." : module.handout ? "Replace" : "Upload handout"}
                          <input type="file" accept={handoutTypes} className="sr-only" onChange={(event) => uploadHandout(module, event)} />
                        </label>
                        {module.handout && (
                          <button type="button" onClick={() => setRemovingHandout(module)} disabled={handoutBusyId === module.id} aria-label={`Remove the handout for ${module.title}`} className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-school-red disabled:opacity-60">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </span>
                    </div>
                    {module.materials.map((material) => (
                      <div key={material.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-stone-200 py-2.5">
                        <Presentation className="h-4 w-4 shrink-0 text-school-red" />
                        <button type="button" onClick={() => openMaterial(material)} disabled={materialBusyId === material.id} className="min-w-0 flex-1 text-left disabled:opacity-60">
                          <span className="block truncate text-sm font-bold text-stone-700 hover:text-school-red hover:underline">{material.title}</span>
                          <span className="block truncate text-xs text-stone-500">
                            Your file · {material.name}{material.size ? ` · ${Math.max(1, Math.round(material.size / 1024))} KB` : ""}
                          </span>
                        </button>
                        <span className="flex shrink-0 items-center gap-1">
                          <button type="button" onClick={() => openMaterial(material)} disabled={materialBusyId === material.id} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-school-red hover:bg-amber-50 disabled:opacity-60">
                            <Download className="h-4 w-4" /> {materialBusyId === material.id ? "Opening..." : "Open"}
                          </button>
                          <button type="button" onClick={() => setRemovingMaterial(material)} aria-label={`Remove ${material.title}`} className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-school-red">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </span>
                      </div>
                    ))}
                    <button type="button" onClick={() => setAddingMaterialTo(module)} className="flex items-center gap-2 border-b border-stone-200 py-2.5 text-sm font-semibold text-school-red hover:underline">
                      <Plus className="h-4 w-4" /> Add your own PowerPoint or handout
                    </button>
                    {!module.sections.length && <p className="py-2.5 text-sm text-stone-500">No lessons listed yet. Edit the module to add lessons.</p>}
                    {module.sections.map((item) => {
                      const LessonIcon = lessonIcons[item.kind] ?? FileText;
                      return (
                        <div key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-stone-200 py-2.5 last:border-0">
                          <button type="button" onClick={() => onOpenLesson(item.id)} className="group flex min-w-0 flex-1 items-center gap-3 text-left">
                            <LessonIcon className="h-4 w-4 shrink-0 text-school-red" />
                            <span className="min-w-0 flex-1 text-sm font-bold text-stone-700 group-hover:text-school-red group-hover:underline">{item.title}</span>
                            {item.kind === "quiz" && item.questionCount > 0 && (
                              <span className="shrink-0 text-xs text-stone-500">
                                {[
                                  `${item.questionCount} questions`,
                                  item.timeLimitMinutes && `${item.timeLimitMinutes} min`,
                                  item.maxAttempts && `${item.maxAttempts} ${item.maxAttempts === 1 ? "attempt" : "attempts"}`,
                                  item.dueAt && `Due ${formatDateTime(item.dueAt)}`,
                                ].filter(Boolean).join(" • ")}
                              </span>
                            )}
                          </button>
                          {item.assignment && !item.assignment.given && (
                            <span className="flex shrink-0 items-center gap-2">
                              <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-semibold text-stone-600">Not given yet</span>
                              <button type="button" onClick={() => setGivingAssignment(item.assignment)} className="flex items-center gap-1.5 rounded-lg bg-school-red px-3 py-1.5 text-xs font-semibold text-white hover:bg-school-red-dark">
                                <Send className="h-3.5 w-3.5" />
                                Give
                              </button>
                            </span>
                          )}
                          {item.assignment?.given && (
                            <button type="button" onClick={() => onOpenAssignment(item.assignment.id)} className="shrink-0 text-xs text-stone-500 hover:text-school-red hover:underline">
                              Due {item.assignment.due} • {item.assignment.submitted}/{section.students} submitted
                            </button>
                          )}
                          {item.kind === "activity" && item.assignmentId && !item.assignment && (
                            <span className="shrink-0 text-xs text-stone-500">Assignment archived</span>
                          )}
                          <button type="button" onClick={() => onOpenLesson(item.id)} aria-label={`Open ${item.title}`} className="shrink-0 rounded p-0.5 text-stone-400 hover:text-school-red">
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                    <button type="button" onClick={() => setAddingToModule(module)} className="mt-2 flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-school-red hover:bg-amber-50">
                      <Plus className="h-4 w-4" />
                      Add your own assignment to this module
                    </button>
                  </div>
                </ModuleCard>
              );
            })}
          </Fragment>
        ))}
        {archivedModules.length > 0 && (
          <section className="rounded-xl border border-dashed border-stone-300">
            <button
              type="button"
              aria-expanded={showArchived}
              onClick={() => setShowArchived((open) => !open)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-amber-50"
            >
              <Archive className="h-4 w-4 text-stone-500" />
              <span className="flex-1 text-sm font-semibold text-stone-700">
                Archived modules ({archivedModules.length})
                <span className="block text-xs font-normal text-stone-500">Students cannot see these. Restore one to bring it back to this class.</span>
              </span>
              <ChevronDown className={`h-4 w-4 text-stone-400 transition ${showArchived ? "rotate-180" : ""}`} />
            </button>
            {showArchived && (
              <ul className="divide-y divide-stone-100 border-t border-stone-200">
                {archivedModules.map((module) => (
                  <li key={module.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <span className="min-w-0 flex-1">
                      <b className="block text-sm text-stone-800">{module.title}</b>
                      <span className="text-xs text-stone-500">{module.gradingPeriod} • Archived {formatRelativeTime(module.archivedAt)}</span>
                    </span>
                    <button
                      type="button"
                      disabled={restoringId === module.id}
                      onClick={async () => {
                        setRestoringId(module.id);
                        await runAction(() => actions.restoreModule(module.id), `${module.title} was restored.`);
                        setRestoringId(null);
                      }}
                      className="flex items-center gap-2 rounded-lg border border-stone-200 px-3 py-1.5 text-sm font-semibold text-school-red hover:bg-amber-50 disabled:opacity-60"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {restoringId === module.id ? "Restoring..." : "Restore"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
      <ConfirmDialog
        open={Boolean(pendingModule)}
        title={pendingModule?.published ? "Move this module back to draft?" : "Publish this module?"}
        message={pendingModule?.published ? "Students will not see this module." : "Students will see this module."}
        confirmLabel={pendingModule?.published ? "Move to draft" : "Publish module"}
        processingLabel="Updating..."
        variant={pendingModule?.published ? "warning" : "success"}
        onCancel={() => setPendingModule(null)}
        onConfirm={async () => {
          await runAction(
            () => actions.updateModule(pendingModule.id, { published: !pendingModule.published }),
            `${pendingModule.title} is now ${pendingModule.published ? "a draft" : "published"}.`,
          );
          setPendingModule(null);
        }}
      />
      {addingMaterialTo && (
        <AddMaterialDialog
          module={addingMaterialTo}
          onClose={() => setAddingMaterialTo(null)}
          onSave={async (title, file) => {
            await actions.addMaterial(addingMaterialTo.id, title, file);
            setErrorNotice("");
            setNotice(`${title || file.name} was added to ${addingMaterialTo.title}. Students can open it now.`);
            setAddingMaterialTo(null);
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(removingMaterial)}
        title="Remove this file?"
        message={`Students will no longer be able to open “${removingMaterial?.title ?? "this file"}”. You can upload it again any time.`}
        confirmLabel="Remove file"
        processingLabel="Removing..."
        onCancel={() => setRemovingMaterial(null)}
        onConfirm={async () => {
          await runAction(() => actions.removeMaterial(removingMaterial.id), `${removingMaterial.title} was removed.`);
          setRemovingMaterial(null);
        }}
      />
      <ConfirmDialog
        open={Boolean(removingHandout)}
        title="Remove this handout?"
        message={`Students will no longer be able to open “${removingHandout?.handout?.name ?? "the handout"}” in ${removingHandout?.title ?? "this module"}. You can upload another one any time.`}
        confirmLabel="Remove handout"
        processingLabel="Removing..."
        variant="danger"
        onCancel={() => setRemovingHandout(null)}
        onConfirm={async () => {
          await runAction(() => actions.removeHandout(removingHandout.id), "Handout removed.");
          setRemovingHandout(null);
        }}
      />
      <ConfirmDialog
        open={Boolean(archivingModule)}
        title="Archive this module?"
        message={`“${archivingModule?.title ?? "This module"}” will be removed from this class for you and your students. You can bring it back from "Archived modules" at the bottom of this page. To only hide it from students for now, use Published → Draft instead.`}
        confirmLabel="Archive module"
        processingLabel="Archiving..."
        variant="danger"
        onCancel={() => setArchivingModule(null)}
        onConfirm={async () => {
          await runAction(() => actions.archiveModule(archivingModule.id), `${archivingModule.title} was archived. Restore it from "Archived modules" at the bottom of this page.`);
          setArchivingModule(null);
        }}
      />
      {editingModule && (
        <ModuleForm
          module={editingModule}
          subject={subject}
          section={section}
          onClose={() => setEditingModule(null)}
          onSave={async (form) => {
            if (editingModule.id) {
              await actions.updateModule(editingModule.id, {
                title: form.title.trim(),
                description: form.description.trim(),
                lessons: form.lessons.split("\n").map((line) => line.trim()).filter(Boolean),
                grading_period: form.gradingPeriod,
                references: form.references,
              }, form.cover);
            } else {
              await actions.createModule(section.id, form);
            }
            setErrorNotice("");
            setNotice(`${form.title.trim()} was saved.`);
            setEditingModule(null);
          }}
        />
      )}
      {assignmentDialogs}
    </div>
  );
}

function ModuleForm({ module, subject, section, onClose, onSave }) {
  const [form, setForm] = useState({
    title: module.title ?? "",
    description: module.description ?? "",
    lessons: (module.lessons ?? []).join("\n"),
    references: (module.references ?? []).join("\n"),
    gradingPeriod: module.gradingPeriod ?? currentGradingPeriod(),
    // A new module is seen by students right away unless saved as a draft.
    published: true,
    // undefined: keep the cover; null: remove it; a data URL: the new one.
    cover: undefined,
  });
  const setCover = useCallback((cover) => setForm((current) => ({ ...current, cover })), []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const initial = JSON.stringify(form);
  const [baseline] = useState(initial);
  useUnsavedChanges(JSON.stringify(form) !== baseline);
  const update = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value }));

  const submit = async () => {
    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave(form);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminModal
      eyebrow={`${subject.name} / ${section.name}`}
      title={module.id ? "Edit module" : "New module"}
      onClose={onClose}
      footer={<><button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button><button type="button" onClick={submit} disabled={saving} className={adminPrimaryButton}>{saving ? "Saving..." : "Save module"}</button></>}
    >
      <div className="space-y-4">
        <label className="block text-sm font-semibold text-stone-700">Title<input maxLength={150} value={form.title} onChange={update("title")} className={adminFieldClass} placeholder="e.g. Functions and Their Graphs" /></label>
        <label className="block text-sm font-semibold text-stone-700">Description<textarea maxLength={3000} rows="3" value={form.description} onChange={update("description")} className={`${adminFieldClass} resize-none`} placeholder="What students will learn" /></label>
        <label className="block text-sm font-semibold text-stone-700">Grading period<select value={form.gradingPeriod} onChange={update("gradingPeriod")} className={adminFieldClass}>{gradingPeriods.map((period) => <option key={period}>{period}</option>)}</select></label>
        <CoverImageField
          value={form.cover}
          onChange={setCover}
          currentSrc={module.id ? moduleCoverSrc(module, subject.id) : null}
          stockSrc={module.id ? moduleCoverSrc({ ...module, coverVersion: null }, subject.id) : null}
          hasUploadedCover={Boolean(module.coverVersion)}
          label={subjectInitials(subject.name)}
        />
        <label className="block text-sm font-semibold text-stone-700">Lessons <span className="font-normal text-stone-500">(one per line)</span><textarea maxLength={5000} rows="5" value={form.lessons} onChange={update("lessons")} className={`${adminFieldClass} resize-none`} placeholder={"1.1 Lesson Guide\n1.2 Learning Activity"} /></label>
        <label className="block text-sm font-semibold text-stone-700">
          References <span className="font-normal text-stone-500">(one per line; shown to students at the end of the module)</span>
          <textarea
            maxLength={6000}
            rows="4"
            value={form.references}
            onChange={update("references")}
            className={`${adminFieldClass} resize-none`}
            placeholder={"e.g. Department of Education. Earth and Life Science Learner's Material.\nhttps://www.phivolcs.dost.gov.ph"}
          />
        </label>
        {!module.id && (
          <label className="flex items-start gap-3 rounded-xl bg-stone-50 p-3 text-sm text-stone-700">
            <input type="checkbox" checked={form.published} onChange={update("published")} className="mt-0.5 h-4 w-4 accent-school-red" />
            <span>
              <b className="block font-semibold">Students can see it right away</b>
              <span className="text-xs text-stone-500">
                {form.published ? "Uncheck to save it as a draft and publish it later." : "Saved as a draft: hidden from students until you publish it."}
              </span>
            </span>
          </label>
        )}
        {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{error}</p>}
      </div>
    </AdminModal>
  );
}

const sectionList = (sections) => {
  const names = sections.map((item) => item.name);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0] ?? "";
};

// The teacher picks the subject, then one or more of its sections; this class
// is picked to start with.
function AnnouncementsPanel({ announcements, subject, section, subjects, actions }) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [targetSubjectId, setTargetSubjectId] = useState(subject.id);
  const [targetIds, setTargetIds] = useState([section.id]);
  const targetSubject = subjects.find((item) => item.id === targetSubjectId) ?? subject;
  const targets = targetSubject.sections.filter((item) => targetIds.includes(item.id));
  const allPicked = targets.length === targetSubject.sections.length;

  const chooseSubject = (subjectId) => {
    const next = subjects.find((item) => item.id === subjectId);
    setTargetSubjectId(subjectId);
    setTargetIds(next.id === subject.id ? [section.id] : next.sections.map((item) => item.id));
  };
  const toggleSection = (sectionId) =>
    setTargetIds((current) =>
      current.includes(sectionId) ? current.filter((id) => id !== sectionId) : [...current, sectionId],
    );
  const [pendingPost, setPendingPost] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [notice, setNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");
  const currentTime = useCurrentTime();
  useUnsavedChanges(Boolean(title.trim() || message.trim()));

  const postAnnouncement = (event) => {
    event.preventDefault();
    if (!title.trim() || !message.trim() || !targets.length) return;
    setPendingPost({ title: title.trim(), message: message.trim(), targets, subjectName: targetSubject.name });
  };

  const confirmPostAnnouncement = async () => {
    if (!pendingPost) return;
    try {
      await actions.postAnnouncement(pendingPost.targets, pendingPost.title, pendingPost.message);
      setTitle("");
      setMessage("");
      setErrorNotice("");
      setNotice("Announcement posted.");
    } catch (error) {
      setNotice("");
      setErrorNotice(error.message);
    } finally {
      setPendingPost(null);
    }
  };

  return (
    <div>
      <WorkspaceHeading
        eyebrow={section.name}
        title="Announcements"
        description="Post class reminders and learning updates for this section."
      />
      {notice && <div className="px-4 pt-4 sm:px-5"><FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner></div>}
      {errorNotice && <div className="px-4 pt-4 sm:px-5"><FeedbackBanner type="error" onDismiss={() => setErrorNotice("")}>{errorNotice}</FeedbackBanner></div>}
      <div className="grid grid-cols-1 gap-5 p-4 sm:p-5 lg:grid-cols-[360px_minmax(0,1fr)]">
        <form
          onSubmit={postAnnouncement}
          className="h-fit rounded-xl border border-amber-200 bg-amber-50 p-4"
        >
          <div className="flex items-center gap-2 text-school-red">
            <Megaphone className="h-5 w-5" />
            <b>Create announcement</b>
          </div>
          <label
            htmlFor="announcement-subject"
            className="mt-4 block text-xs font-semibold uppercase tracking-wider text-stone-500"
          >
            Subject
          </label>
          <select
            id="announcement-subject"
            value={targetSubjectId}
            onChange={(event) => chooseSubject(Number(event.target.value))}
            className="mt-2 w-full rounded-lg border border-amber-200 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-school-red"
          >
            {subjects.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">Sections</span>
            {targetSubject.sections.length > 1 && (
              <button
                type="button"
                onClick={() => setTargetIds(allPicked ? [] : targetSubject.sections.map((item) => item.id))}
                className="text-xs font-semibold text-school-red hover:underline"
              >
                {allPicked ? "Clear all" : "Select all"}
              </button>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {targetSubject.sections.map((item) => {
              const picked = targetIds.includes(item.id);
              return (
                <label
                  key={item.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${picked ? "border-school-red bg-white text-school-red" : "border-amber-200 bg-white text-stone-600"}`}
                >
                  <input type="checkbox" checked={picked} onChange={() => toggleSection(item.id)} className="h-4 w-4 accent-school-red" />
                  {item.name}
                  <span className="text-xs font-normal text-stone-500">{plural(item.students, "student")}</span>
                </label>
              );
            })}
          </div>
          {!targets.length && <p className="mt-2 text-xs text-school-red">Pick at least one section.</p>}
          <label
            htmlFor="announcement-title"
            className="mt-4 block text-xs font-semibold uppercase tracking-wider text-stone-500"
          >
            Title
          </label>
          <input maxLength={150}
            id="announcement-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Announcement title"
            className="mt-2 w-full rounded-lg border border-amber-200 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-school-red"
          />
          <label
            htmlFor="announcement-message"
            className="mt-4 block text-xs font-semibold uppercase tracking-wider text-stone-500"
          >
            Message
          </label>
          <textarea maxLength={2000}
            id="announcement-message"
            rows="5"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Write your class announcement..."
            className="mt-2 w-full resize-none rounded-lg border border-amber-200 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-school-red"
          />
          <button
            type="submit"
            disabled={!title.trim() || !message.trim() || !targets.length}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-school-red px-4 py-3 text-sm font-semibold text-white hover:bg-school-red-dark disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            <Send className="h-4 w-4" />
            {targets.length > 1 ? `Post to ${targets.length} sections` : "Post announcement"}
          </button>
        </form>

        <div className="space-y-3">
          {announcements.map((announcement) => (
            <article
              key={announcement.id}
              className="rounded-xl border border-stone-200 bg-white p-4"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red">
                  <Megaphone className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-semibold text-stone-900">
                    {announcement.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-stone-600">
                    {announcement.message}
                  </p>
                  <p className="mt-3 text-xs text-stone-400">
                    Posted {announcement.createdAt
                      ? formatRelativeTime(
                          announcement.createdAt,
                          currentTime.getTime(),
                        )
                      : announcement.postedAt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingDelete(announcement)}
                  aria-label={`Delete ${announcement.title}`}
                  className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-school-red"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
          {!announcements.length && <div className="rounded-xl border border-dashed border-stone-300"><EmptyState compact icon={Megaphone} title="No class announcements yet" description="Post a reminder or learning update for this section." /></div>}
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(pendingPost)}
        title={pendingPost ? `Post announcement to ${sectionList(pendingPost.targets)}?` : ""}
        message={pendingPost ? `“${pendingPost.title}” will be visible to ${pendingPost.subjectName} students in ${sectionList(pendingPost.targets)}.` : ""}
        confirmLabel="Post announcement"
        processingLabel="Posting..."
        variant="warning"
        onCancel={() => setPendingPost(null)}
        onConfirm={confirmPostAnnouncement}
      />
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this announcement?"
        message={`“${pendingDelete?.title ?? "This announcement"}” will be removed from the class announcement list and hidden from students.`}
        confirmLabel="Delete announcement"
        processingLabel="Deleting..."
        variant="danger"
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          try {
            await actions.removeAnnouncement(pendingDelete.id);
            setErrorNotice("");
            setNotice("Announcement deleted.");
          } catch (error) {
            setNotice("");
            setErrorNotice(error.message);
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
}

function AssignmentList({ assignments, premade, subject, section, classOptions, modulesFor, actions, onSelect }) {
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [archivingAssignment, setArchivingAssignment] = useState(null);
  const [givingAssignment, setGivingAssignment] = useState(null);
  const [takingBack, setTakingBack] = useState(null);
  const [notice, setNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");
  const modules = modulesFor(section.id);
  const moduleLabel = (moduleId) => {
    const module = modules.find((item) => item.id === moduleId);
    return module ? `Module ${module.number}: ${module.title}` : "";
  };
  const premadeByTerm = gradingPeriods
    .map((term) => [term, premade.filter((item) => item.gradingPeriod === term)])
    .filter(([, items]) => items.length);
  const runAction = async (action, successMessage) => {
    try {
      await action();
      setErrorNotice("");
      setNotice(successMessage);
    } catch (error) {
      setNotice("");
      setErrorNotice(error.message);
    }
  };

  return (
    <div>
      <WorkspaceHeading
        eyebrow={section.name}
        title="Assignments"
        description="Assignments given to this section, and the pre-made ones waiting to be given."
        action={
          <button type="button" onClick={() => setEditingAssignment({})} className="flex items-center gap-2 rounded-lg bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark">
            <Plus className="h-4 w-4" />
            New assignment
          </button>
        }
      />
      {notice && <div className="px-4 pt-4 sm:px-5"><FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner></div>}
      {errorNotice && <div className="px-4 pt-4 sm:px-5"><FeedbackBanner type="error" onDismiss={() => setErrorNotice("")}>{errorNotice}</FeedbackBanner></div>}
      {premadeByTerm.length > 0 && (
        <section className="mx-4 mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:mx-5">
          <h3 className="font-semibold text-stone-900">Ready to give <span className="text-sm font-normal text-stone-500">({premade.length} not given yet)</span></h3>
          <p className="mt-1 text-sm text-stone-600">Pre-made assignments students do not see until you give them and set the deadline.{assignments.length > 0 && ` The ${assignments.length} already given ${assignments.length === 1 ? "is" : "are"} listed below.`}</p>
          <div className="mt-3 space-y-4">
            {premadeByTerm.map(([term, items]) => (
              <div key={term}>
                <p className="text-xs font-semibold uppercase tracking-wider text-school-red">{term}</p>
                <div className="mt-2 overflow-hidden rounded-lg border border-amber-200 bg-white">
                  {items.map((item) => (
                    <div key={item.id} className="flex flex-wrap items-center gap-3 border-b border-stone-200 px-3 py-2.5 last:border-0">
                      <span className="min-w-0 flex-1">
                        <b className="block text-sm text-stone-900">{item.title}</b>
                        <span className="text-xs text-stone-500">{[moduleLabel(item.moduleId), plural(item.maxPoints, "point")].filter(Boolean).join(" • ")}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1">
                        <button type="button" onClick={() => setGivingAssignment(item)} className="flex items-center gap-1.5 rounded-lg bg-school-red px-3 py-1.5 text-xs font-semibold text-white hover:bg-school-red-dark">
                          <Send className="h-3.5 w-3.5" />
                          Give
                        </button>
                        <button type="button" onClick={() => setEditingAssignment(item)} aria-label={`Edit ${item.title}`} className="rounded-lg p-2 text-stone-400 hover:bg-amber-50 hover:text-school-red">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => setArchivingAssignment(item)} aria-label={`Archive ${item.title}`} className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-school-red">
                          <Archive className="h-4 w-4" />
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      <div className="grid gap-3 p-4 sm:p-5">
        {!assignments.length && <div className="rounded-xl border border-dashed border-stone-300"><EmptyState compact icon={ClipboardList} title="No assignments given yet" description={premade.length ? "Give a pre-made assignment above, or create your own." : "Create the first assignment for this section."} /></div>}
        {assignments.map((assignment) => (
          <div key={assignment.id} className="flex items-stretch gap-2">
          <button
            type="button"
            onClick={() => onSelect(assignment.id)}
            className="group flex min-w-0 flex-1 flex-col justify-between gap-4 rounded-xl border border-stone-200 bg-white p-4 text-left transition hover:border-school-red/40 hover:bg-amber-50 hover:shadow-md sm:flex-row sm:items-center"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red">
                <ClipboardList className="h-5 w-5" />
              </span>
              <span>
                <b className="block text-base text-stone-900">
                  {assignment.title}
                </b>
                <span className="mt-1 flex items-center gap-1 text-xs text-stone-500">
                  <Clock3 className="h-3.5 w-3.5" />
                  Due: {assignment.due}
                  {assignment.moduleId && moduleLabel(assignment.moduleId) && ` • ${moduleLabel(assignment.moduleId)}`}
                  {!assignment.allowLate && " • No late work"}
                </span>
              </span>
            </span>
            <span className="flex items-center gap-5 sm:text-right">
              <span>
                <b className="block text-sm text-stone-800">
                  {assignment.submitted} / {section.students} submitted
                </b>
                <span className="text-xs font-bold text-school-red">
                  {assignment.missing} missing
                </span>
              </span>
              <ChevronRight className="h-5 w-5 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-school-red" />
            </span>
          </button>
          <span className="flex flex-col justify-center gap-1">
            <button type="button" onClick={() => setEditingAssignment(assignment)} aria-label={`Edit ${assignment.title}`} className="rounded-lg p-2 text-stone-400 hover:bg-amber-50 hover:text-school-red">
              <Pencil className="h-4 w-4" />
            </button>
            {assignment.submitted === 0 && (
              <button type="button" onClick={() => setTakingBack(assignment)} aria-label={`Take back ${assignment.title}`} title="Take back (no student has submitted yet)" className="rounded-lg p-2 text-stone-400 hover:bg-amber-50 hover:text-school-red">
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
            <button type="button" onClick={() => setArchivingAssignment(assignment)} aria-label={`Archive ${assignment.title}`} className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-school-red">
              <Archive className="h-4 w-4" />
            </button>
          </span>
          </div>
        ))}
      </div>
      <ConfirmDialog
        open={Boolean(takingBack)}
        title="Take back this assignment?"
        message={`“${takingBack?.title ?? "This assignment"}” goes back to pre-made: the deadline is cleared and students stop seeing it. You can give it again later.`}
        confirmLabel="Take back"
        processingLabel="Taking back..."
        variant="warning"
        onCancel={() => setTakingBack(null)}
        onConfirm={async () => {
          await runAction(() => actions.takeBackAssignment(takingBack.id), `${takingBack.title} was taken back. It is ready to give again.`);
          setTakingBack(null);
        }}
      />
      {givingAssignment && (
        <GiveAssignmentDialog
          assignment={givingAssignment}
          subject={subject}
          section={section}
          onClose={() => setGivingAssignment(null)}
          onGive={async (details) => {
            await actions.giveAssignment(givingAssignment.id, details);
            setErrorNotice("");
            setNotice(`${givingAssignment.title} was given to ${section.name}. Students can see it now.`);
            setGivingAssignment(null);
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(archivingAssignment)}
        title="Archive this assignment?"
        message={`“${archivingAssignment?.title ?? "This assignment"}” will be removed from this class for you and your students. Submitted work and grades are kept in the records.`}
        confirmLabel="Archive assignment"
        processingLabel="Archiving..."
        variant="danger"
        onCancel={() => setArchivingAssignment(null)}
        onConfirm={async () => {
          try {
            await actions.archiveAssignment(archivingAssignment.id);
            setErrorNotice("");
            setNotice(`${archivingAssignment.title} was archived.`);
          } catch (error) {
            setNotice("");
            setErrorNotice(error.message);
          }
          setArchivingAssignment(null);
        }}
      />
      {editingAssignment && (
        <AssignmentForm
          assignment={editingAssignment}
          subject={subject}
          section={section}
          classOptions={classOptions}
          modulesFor={modulesFor}
          onClose={() => setEditingAssignment(null)}
          onSave={async (form) => {
            if (editingAssignment.id) await actions.updateAssignment(editingAssignment.id, form);
            else await actions.createAssignment(form.classId, form);
            const target = classOptions.find((option) => option.id === form.classId);
            const where = form.classId === section.id || !target ? "" : ` to ${target.label}`;
            setErrorNotice("");
            setNotice(
              editingAssignment.id || form.give
                ? `${form.title.trim()} was saved${where}.`
                : `${form.title.trim()} was saved as pre-made${where}. Give it when you are ready.`,
            );
            setEditingAssignment(null);
          }}
        />
      )}
    </div>
  );
}

function defaultDueDate() {
  const date = new Date(Date.now() + 7 * 24 * 60 * 60_000);
  return `${toDateTimeInput(date).slice(0, 10)}T23:59`;
}

// The deadline must be in the future; datetime-local values are school time.
const isFutureDeadline = (value) => new Date(`${value}:00+08:00`).getTime() > Date.now();

// New assignments name the class they go to (subject and section) and can be
// sent to any class the teacher handles; it starts on the class being viewed.
// An assignment can belong to a module of that class (it gets its own page
// there and follows the module's grading period), and can be given now (with
// a deadline) or saved as pre-made to give later. Pre-made assignments have
// no deadline until they are given.
function AssignmentForm({ assignment, subject, section, classOptions, modulesFor, initialModuleId = null, onClose, onSave }) {
  const isNew = !assignment.id;
  // The subject's competencies, so the same one is not typed two ways
  // ("Minerals & Rocks" / "Minerals and Rocks").
  const competencyOptions = useTeacherData().getSubjectCompetencies(subject.id);
  const matchingCompetency = (name) => competencyOptions.find((option) => competencyKey(option) === competencyKey(name)) ?? null;
  const [addingCompetency, setAddingCompetency] = useState(
    () => Boolean(assignment.competency) && !matchingCompetency(assignment.competency),
  );
  const [form, setForm] = useState({
    classId: section.id,
    moduleId: initialModuleId ? String(initialModuleId) : "",
    give: true,
    title: assignment.title ?? "",
    description: assignment.description ?? "",
    dueDate: assignment.dueDate ? toDateTimeInput(assignment.dueDate) : defaultDueDate(),
    // When students can start (empty = as soon as it is given).
    opensAt: assignment.opensAt ? toDateTimeInput(assignment.opensAt) : "",
    maxPoints: String(assignment.maxPoints ?? 100),
    gradingPeriod: assignment.gradingPeriod ?? currentGradingPeriod(),
    competency: assignment.competency ?? "",
    submissionType: assignment.submissionType ?? "text_file",
    allowLate: assignment.allowLate ?? true,
    // A new assignment starts with the essay template; one with no rubric shows None.
    rubric: assignment.rubric ?? (isNew ? templateRubric("essay", assignment.maxPoints ?? 100) : { source: "none", criteria: [] }),
    // Activity (students hand in work) or quiz (questions checked automatically).
    kind: assignment.kind ?? "activity",
    quiz: assignment.quiz ?? [newQuestion("choice")],
  });
  const isQuiz = form.kind === "quiz";
  // A new quiz is filled with its module's ready-made questions (server:
  // moduleQuestionBank) when a module is chosen, as long as the teacher has
  // not changed the questions yet; then they only check and edit them.
  const [quizSource, setQuizSource] = useState(null);
  const fillFromModule = (moduleId) => {
    const target = modulesFor(form.classId).find((item) => item.id === Number(moduleId));
    if (!isNew || !target) return;
    const untouched = (questions) =>
      JSON.stringify(questions) === JSON.stringify([newQuestion("choice")]) || JSON.stringify(questions) === quizSource?.json;
    if (!untouched(form.quiz)) return;
    teacherRequests.quizBank(target.id).then(
      (bank) => {
        // `from` (the lesson page it came from) is not part of a question.
        const questions = bank.map((question) => {
          const copy = { ...question };
          delete copy.from;
          return copy;
        });
        setQuizSource({ module: target, count: questions.length, json: JSON.stringify(questions) });
        if (questions.length) setForm((current) => (untouched(current.quiz) ? { ...current, quiz: questions } : current));
      },
      () => {},
    );
  };
  const [premadeRubric] = useState(() => (assignment.rubric?.source === "premade" ? assignment.rubric : null));
  const [baseline] = useState(() => JSON.stringify(form));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useUnsavedChanges(JSON.stringify(form) !== baseline);
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const selectClass = (event) => setForm((current) => ({ ...current, classId: Number(event.target.value), moduleId: "" }));
  // The rubric follows the points, each criterion keeping its share.
  const setMaxPoints = (event) => {
    // Whole points, never above 100 (at least 10 is checked when saving).
    const value = limitWhole(event.target.value, 100, form.maxPoints);
    const points = Number(value);
    setForm((current) => ({
      ...current,
      maxPoints: value,
      rubric: Number.isInteger(points) && points >= 10 && points <= 100 ? scaleRubric(current.rubric, points) : current.rubric,
    }));
  };

  const classModules = modulesFor(isNew ? form.classId : section.id);
  const moduleId = isNew ? Number(form.moduleId) || null : assignment.moduleId ?? null;
  const module = moduleId ? classModules.find((item) => item.id === moduleId) ?? null : null;
  // Given assignments have a deadline; pre-made ones get it when given.
  const needsDue = isNew ? form.give : assignment.given !== false;

  const submit = async () => {
    const points = isQuiz ? quizTotal(form.quiz) : Number(form.maxPoints);
    if (!form.title.trim()) return setError("Title is required.");
    if (needsDue && !form.dueDate) return setError("Due date is required.");
    if (isNew && needsDue && !isFutureDeadline(form.dueDate)) return setError("Deadline must be in the future.");
    if (needsDue && form.opensAt && form.opensAt >= form.dueDate) return setError("The start must be before the deadline.");
    if (isQuiz) {
      const quizError = quizProblem(form.quiz);
      if (quizError) return setError(quizError);
    } else {
      if (!Number.isInteger(points) || points < 10 || points > 100) return setError("Points must be 10 to 100.");
      const rubricError = rubricProblem(form.rubric, points);
      if (rubricError) return setError(rubricError);
    }
    setSaving(true);
    setError("");
    try {
      await onSave({
        ...form,
        maxPoints: String(points),
        // The pre-made rubric is not stored: the server reads it from the
        // activity. A quiz is checked automatically, with no rubric.
        rubric: isQuiz ? undefined : form.rubric.source === "premade" ? null : form.rubric,
        competency: matchingCompetency(form.competency) ?? form.competency.replace(/\s+/g, " ").trim(),
        dueDate: needsDue ? form.dueDate : "",
        gradingPeriod: module ? module.gradingPeriod : form.gradingPeriod,
      });
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const noun = isQuiz ? "quiz" : "assignment";
  const saveLabel = !isNew ? `Save ${noun}` : form.give ? `Give ${noun}` : "Save as pre-made";

  return (
    <AdminModal
      eyebrow={`${subject.name} / ${section.name}`}
      title={isNew ? "New assignment" : `Edit ${assignment.given === false ? "pre-made " : ""}${noun}`}
      onClose={onClose}
      wide
      footer={<><button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button><button type="button" onClick={submit} disabled={saving} className={adminPrimaryButton}>{saving ? "Saving..." : saveLabel}</button></>}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {isNew && (
          <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2" role="radiogroup" aria-label="What kind of assignment">
            {[
              ["activity", "Activity", "Students hand in a written answer or a file. You grade it with a rubric."],
              ["quiz", "Quiz", "Students answer questions. It is checked automatically and the score goes to the Gradebook."],
            ].map(([value, label, help]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={form.kind === value}
                onClick={() => {
                  setForm((current) => ({ ...current, kind: value }));
                  if (value === "quiz" && form.moduleId) fillFromModule(form.moduleId);
                }}
                className={`rounded-xl border p-3 text-left ${form.kind === value ? "border-school-red bg-red-50 ring-1 ring-school-red" : "border-stone-200 hover:border-school-red/50"}`}
              >
                <b className="block text-sm text-stone-900">{label}</b>
                <span className="mt-0.5 block text-xs text-stone-500">{help}</span>
              </button>
            ))}
          </div>
        )}
        {isNew && !initialModuleId && (
          <label className="text-sm font-semibold text-stone-700 sm:col-span-2">
            Class
            <select value={form.classId} onChange={selectClass} className={adminFieldClass}>
              {classOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>
        )}
        {isNew && (
          <label className="text-sm font-semibold text-stone-700 sm:col-span-2">
            Module
            <select
              value={form.moduleId}
              onChange={(event) => {
                update("moduleId")(event);
                if (isQuiz) fillFromModule(event.target.value);
              }}
              className={adminFieldClass}
            >
              <option value="">Not in a module</option>
              {classModules.map((item) => (
                <option key={item.id} value={item.id}>Module {item.number}: {item.title} ({item.gradingPeriod})</option>
              ))}
            </select>
            <span className="mt-1 block text-xs font-normal text-stone-500">
              {module ? "It gets its own page in this module and uses the module's grading period." : "Choose the module (handout) this assignment is for, if any."}
            </span>
          </label>
        )}
        {!isNew && module && (
          <p className="rounded-xl bg-stone-50 px-3 py-2.5 text-sm text-stone-600 sm:col-span-2">In Module {module.number}: {module.title}</p>
        )}
        <label className="text-sm font-semibold text-stone-700 sm:col-span-2">
          <span className="flex justify-between gap-2">
            Title
            <span className={`text-xs font-normal ${form.title.length >= assignmentTitleMax ? "text-school-red" : "text-stone-500"}`}>
              {form.title.length}/{assignmentTitleMax}
            </span>
          </span>
          <input value={form.title} onChange={update("title")} maxLength={assignmentTitleMax} className={adminFieldClass} placeholder="e.g. Speech Outline" />
        </label>
        <label className="text-sm font-semibold text-stone-700 sm:col-span-2">Instructions<textarea maxLength={3000} rows="4" value={form.description} onChange={update("description")} className={`${adminFieldClass} resize-none`} placeholder="What students need to do and submit" /></label>
        {isNew && (
          <label className="flex items-start gap-3 rounded-xl border border-stone-200 px-3 py-2.5 text-sm text-stone-700 sm:col-span-2">
            <input type="checkbox" checked={form.give} onChange={(event) => setForm((current) => ({ ...current, give: event.target.checked }))} className="mt-0.5 h-4 w-4 accent-school-red" />
            <span>
              <b className="block font-semibold">Give it to students now</b>
              <span className="text-xs text-stone-500">
                {form.give ? "Students see it right away and get a notification." : "It is saved as pre-made: no deadline yet, and students do not see it until you give it."}
              </span>
            </span>
          </label>
        )}
        {!isNew && !needsDue && (
          <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-stone-600 sm:col-span-2">Not given yet. Use Give to set the deadline when the class is ready.</p>
        )}
        {needsDue && (
          <OpensAtField value={form.opensAt} onChange={(opensAt) => setForm((current) => ({ ...current, opensAt }))} />
        )}
        {needsDue && (
          <label className="text-sm font-semibold text-stone-700">Due date and time<input type="datetime-local" value={form.dueDate} onChange={update("dueDate")} className={adminFieldClass} /></label>
        )}
        {needsDue && (
          <LateWorkOption checked={form.allowLate} onChange={(allowLate) => setForm((current) => ({ ...current, allowLate }))} />
        )}
        {isQuiz ? (
          <label className="text-sm font-semibold text-stone-700">
            Points
            <input value={quizTotal(form.quiz)} readOnly className={`${adminFieldClass} bg-stone-50`} />
            <span className="mt-1 block text-xs font-normal text-stone-500">The questions&apos; points added up.</span>
          </label>
        ) : (
          <label className="text-sm font-semibold text-stone-700">
            Points
            <input inputMode="numeric" maxLength={3} value={form.maxPoints} onChange={setMaxPoints} className={adminFieldClass} />
            <span className="mt-1 block text-xs font-normal text-stone-500">10 to 100.</span>
          </label>
        )}
        <label className="text-sm font-semibold text-stone-700">
          Grading period
          {module ? (
            <>
              <select value={module.gradingPeriod} disabled className={`${adminFieldClass} opacity-70`}><option>{module.gradingPeriod}</option></select>
              <span className="mt-1 block text-xs font-normal text-stone-500">Set by Module {module.number} ({module.gradingPeriod}). Activities follow their module&apos;s grading period.</span>
            </>
          ) : (
            <select value={form.gradingPeriod} onChange={update("gradingPeriod")} className={adminFieldClass}>{gradingPeriods.map((period) => <option key={period}>{period}</option>)}</select>
          )}
        </label>
        {!isQuiz && (
          <label className="text-sm font-semibold text-stone-700">
            Students hand in
            <select value={form.submissionType} onChange={update("submissionType")} className={adminFieldClass}>
              {Object.entries(submissionTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        )}
        <label className="text-sm font-semibold text-stone-700 sm:col-span-2">
          Learning competency <span className="font-normal text-stone-500">(used for Mastery)</span>
          {addingCompetency ? (
            <span className="flex gap-2">
              <input maxLength={150} autoFocus value={form.competency} onChange={update("competency")} className={adminFieldClass} placeholder="New competency, e.g. Graphing functions" />
              {competencyOptions.length > 0 && (
                <button type="button" onClick={() => { setAddingCompetency(false); setForm((current) => ({ ...current, competency: "" })); }} className="mt-1.5 shrink-0 rounded-xl border border-stone-200 px-3 text-sm font-semibold text-stone-700 hover:bg-stone-50">
                  Choose from list
                </button>
              )}
            </span>
          ) : (
            <select
              value={matchingCompetency(form.competency) ?? ""}
              onChange={(event) => {
                if (event.target.value === "__new") {
                  setAddingCompetency(true);
                  setForm((current) => ({ ...current, competency: "" }));
                } else {
                  setForm((current) => ({ ...current, competency: event.target.value }));
                }
              }}
              className={adminFieldClass}
            >
              <option value="">No competency (not counted in Mastery)</option>
              {competencyOptions.map((name) => <option key={name} value={name}>{name}</option>)}
              <option value="__new">+ Add new competency…</option>
            </select>
          )}
          {addingCompetency && matchingCompetency(form.competency) && (
            <span className="mt-1 block text-xs font-normal text-stone-500">Already in the list as “{matchingCompetency(form.competency)}”; that one will be used.</span>
          )}
        </label>
        {isQuiz ? (
          <QuizBuilder
            questions={form.quiz}
            module={module}
            source={quizSource?.module.id === module?.id ? quizSource : null}
            needsModule={isNew && !module}
            onChange={(quiz) => setForm((current) => ({ ...current, quiz }))}
          />
        ) : (
          <RubricEditor
            rubric={form.rubric}
            premade={premadeRubric}
            points={Number(form.maxPoints)}
            onChange={(rubric) => setForm((current) => ({ ...current, rubric }))}
          />
        )}
        {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red sm:col-span-2">{error}</p>}
      </div>
    </AdminModal>
  );
}

// When students can start submitting: right away (empty) or from a date and
// time. Before then they see the assignment and when it opens.
function OpensAtField({ value, onChange }) {
  return (
    <label className="text-sm font-semibold text-stone-700">
      <span className="flex items-center justify-between gap-2">
        Opens <span className="font-normal text-stone-500">(start date and time)</span>
        {value && (
          <button type="button" onClick={() => onChange("")} className="text-xs font-semibold text-school-red hover:underline">
            Open right away
          </button>
        )}
      </span>
      <input type="datetime-local" value={value} onChange={(event) => onChange(event.target.value)} className={adminFieldClass} />
      <span className="mt-1 block text-xs font-normal text-stone-500">
        {value ? "Students see it now but can submit only from this time." : "Empty: students can start as soon as it is given."}
      </span>
    </label>
  );
}

// Whether students may still submit after the deadline (their work is marked
// late), or the assignment closes at the deadline.
function LateWorkOption({ checked, onChange }) {
  return (
    <label className="flex items-start gap-3 rounded-xl border border-stone-200 px-3 py-2.5 text-sm text-stone-700 sm:col-span-2">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 h-4 w-4 accent-school-red" />
      <span>
        <b className="block font-semibold">Accept late submissions</b>
        <span className="text-xs text-stone-500">
          {checked ? "Students can still submit after the deadline; their work is marked late." : "The assignment closes at the deadline. Students cannot submit after it."}
        </span>
      </span>
    </label>
  );
}

// Gives a pre-made assignment to the class: the teacher sets the deadline
// (date and time) and can change the points.
function GiveAssignmentDialog({ assignment, subject, section, onClose, onGive }) {
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [opensAt, setOpensAt] = useState("");
  const [maxPoints, setMaxPoints] = useState(String(assignment.maxPoints ?? 100));
  const [allowLate, setAllowLate] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    const points = Number(maxPoints);
    if (!dueDate) return setError("Deadline is required.");
    if (!isFutureDeadline(dueDate)) return setError("Deadline must be in the future.");
    if (opensAt && opensAt >= dueDate) return setError("The start must be before the deadline.");
    if (assignment.kind !== "quiz" && (!Number.isInteger(points) || points < 10 || points > 100)) return setError("Points must be 10 to 100.");
    setSaving(true);
    setError("");
    try {
      await onGive({ dueDate, opensAt, maxPoints: points, allowLate });
    } catch (giveError) {
      setError(giveError.message);
      setSaving(false);
    }
  };

  return (
    <AdminModal
      eyebrow={`${subject.name} / ${section.name}`}
      title="Give assignment"
      onClose={onClose}
      footer={<><button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button><button type="button" onClick={submit} disabled={saving} className={adminPrimaryButton}>{saving ? "Giving..." : "Give to students"}</button></>}
    >
      <div className="space-y-4">
        <div className="rounded-xl bg-stone-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">{assignment.gradingPeriod}</p>
          <p className="mt-1 font-semibold text-stone-900">{assignment.title}</p>
          {assignment.description && <p className="mt-1 text-sm text-stone-600">{assignment.description}</p>}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <OpensAtField value={opensAt} onChange={setOpensAt} />
          <label className="text-sm font-semibold text-stone-700">
            Deadline (date and time)
            <input type="datetime-local" value={dueDate} min={toDateTimeInput(new Date())} onChange={(event) => setDueDate(event.target.value)} className={adminFieldClass} />
          </label>
          <label className="text-sm font-semibold text-stone-700">
            Points
            {assignment.kind === "quiz" ? (
              <input value={maxPoints} readOnly title="A quiz is worth its questions' points." className={`${adminFieldClass} bg-stone-50`} />
            ) : (
              <input inputMode="numeric" maxLength={3} value={maxPoints} onChange={(event) => setMaxPoints(limitWhole(event.target.value, 100, maxPoints))} className={adminFieldClass} />
            )}
          </label>
          <LateWorkOption checked={allowLate} onChange={setAllowLate} />
        </div>
        <p className="text-sm text-stone-500">
          {section.students === 1 ? "The 1 student" : `The ${section.students} students`} in {section.name} will see it right away and get a notification. Its activity page appears in the module, and the grading table on that page matches the points.
        </p>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{error}</p>}
      </div>
    </AdminModal>
  );
}

function SubmissionList({
  assignment,
  subject,
  section,
  filterBy,
  onBack,
  onFilterChange,
  onSelect,
}) {
  const [messaging, setMessaging] = useState(null);
  const [lateWork, setLateWork] = useState(null);
  const [notice, setNotice] = useState("");
  const [fileError, setFileError] = useState("");
  const [viewing, setViewing] = useState(null);
  const summary = [
    ["Submitted", assignment.submitted, "bg-stone-100 text-stone-900"],
    ["Missing", assignment.missing, "bg-red-50 text-school-red"],
    ["Late", assignment.late, "bg-amber-100 text-stone-900"],
    ["Graded", assignment.graded, "bg-emerald-50 text-stone-900"],
    ["Ungraded", assignment.ungraded, "bg-violet-50 text-stone-900"],
  ];
  const visibleSubmissions = filterBy
    ? assignment.submissions.filter((submission) =>
        submissionMatchesFilter(submission, filterBy),
      )
    : assignment.submissions;

  return (
    <div>
      <div className="border-b border-stone-100 px-5 py-4 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-bold text-school-red hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Assignments
        </button>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-stone-900">
              {assignment.title}
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              {subject.name} / {section.name} • {assignment.gradingPeriod}{assignment.opens ? ` • Opens ${assignment.opens}` : ""} • Due {assignment.due}{assignment.allowLate ? "" : " • No late work"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLateWork([])}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm font-semibold text-stone-700 hover:border-school-red hover:text-school-red"
          >
            <Clock3 className="h-4 w-4" />
            Open or close for students
          </button>
        </div>
      </div>
      {notice && <div className="px-4 pt-4 sm:px-5"><FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner></div>}
      {fileError && <div className="px-4 pt-4 sm:px-5"><FeedbackBanner type="error" onDismiss={() => setFileError("")}>{fileError}</FeedbackBanner></div>}

      <div className="grid grid-cols-2 gap-3 border-b border-stone-100 p-4 sm:grid-cols-5 sm:p-5">
        {summary.map(([label, value, style]) => (
          <button
            key={label}
            type="button"
            aria-pressed={filterBy === label}
            onClick={() => onFilterChange(filterBy === label ? null : label)}
            className={`rounded-xl p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-school-red ${style} ${
              filterBy === label ? "ring-2 ring-school-red ring-offset-2" : ""
            }`}
            title={`Show ${label.toLowerCase()} submissions`}
          >
            <p className="text-3xl font-bold">{value}</p>
            <p className="mt-1 text-sm font-bold text-stone-500">{label}</p>
          </button>
        ))}
      </div>

      <div className="hidden border-b border-stone-100 bg-stone-50 pr-14 text-sm font-semibold uppercase tracking-wider text-stone-400 xl:flex">
        <div className="grid flex-1 grid-cols-[minmax(0,1fr)_140px_200px_130px_24px] px-5 py-3">
          <span>Student</span>
          <span>Status</span>
          <span>Submitted</span>
          <span className="text-right">Grade</span>
          <span />
        </div>
        <span className="w-24 py-3 text-center">File</span>
      </div>
      <div className="divide-y divide-stone-100">
        {visibleSubmissions.map((submission) => {
          return (
            <div key={submission.id} className="flex items-stretch">
            <button
              type="button"
              onClick={() => onSelect(submission.id)}
              className="group grid min-w-0 flex-1 grid-cols-1 gap-2 px-4 py-4 text-left hover:bg-amber-50 sm:px-5 xl:grid-cols-[minmax(0,1fr)_140px_200px_130px_24px] xl:items-center"
            >
              <span className="flex min-w-0 items-center gap-3">
                <UserAvatar userId={submission.id} name={submission.name} className="h-10 w-10 bg-school-red text-xs font-black text-white" />
                <b className="truncate text-base text-stone-800">
                  {submission.name}
                </b>
              </span>
              <span className="flex items-center gap-2 xl:block">
                <span className="text-sm font-semibold text-stone-400 xl:hidden">
                  Status:
                </span>
                <span
                  className={`inline-flex rounded-full px-3 py-1.5 text-sm font-semibold ${statusStyles[submission.status]}`}
                >
                  {submission.status}
                </span>
                {submission.extension && (
                  <span className={`mt-1 block text-xs font-semibold ${submission.extension.open ? "text-emerald-700" : "text-stone-500"}`}>
                    {extensionLabel(submission.extension)}
                  </span>
                )}
              </span>
              <span className="text-base text-stone-500">
                <span className="text-sm font-semibold text-stone-400 xl:hidden">
                  Submitted: {" "}
                </span>
                {submission.submittedAt}
              </span>
              <span className="text-left text-base font-bold text-stone-800 xl:text-right">
                <span className="text-sm font-semibold text-stone-400 xl:hidden">
                  Grade: {" "}
                </span>
                {submission.grade === null
                  ? "-"
                  : `${submission.grade} / ${assignment.maxPoints}`}
              </span>
              <ChevronRight className="h-4 w-4 text-stone-300 group-hover:text-school-red" />
            </button>
            <span className="flex w-24 shrink-0 items-center justify-center gap-1">
              {submission.fileName && submission.submissionId && (
                <>
                  <button
                    type="button"
                    onClick={() => setViewing(submission)}
                    aria-label={`View ${submission.name}'s file`}
                    title={`View ${submission.fileName}`}
                    className="grid h-9 w-9 place-items-center rounded-lg text-stone-400 hover:bg-amber-50 hover:text-school-red"
                  >
                    <Eye className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFileError("");
                      downloadSubmissionFile(submission.submissionId, submission.fileName).catch((error) => setFileError(error.message));
                    }}
                    aria-label={`Download ${submission.name}'s file`}
                    title={`Download ${submission.fileName}`}
                    className="grid h-9 w-9 place-items-center rounded-lg text-stone-400 hover:bg-amber-50 hover:text-school-red"
                  >
                    <Download className="h-5 w-5" />
                  </button>
                </>
              )}
            </span>
            <button
              type="button"
              onClick={() => setLateWork([submission.id])}
              aria-label={`Open or close for ${submission.name}`}
              title={`Open or close this assignment for ${submission.name}`}
              className={`grid w-12 shrink-0 place-items-center hover:bg-amber-50 hover:text-school-red ${submission.extension?.open ? "text-emerald-600" : "text-stone-400"}`}
            >
              <Clock3 className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setMessaging({ recipients: [submission], reminder: submission.status === "Missing" || submission.status === "Not submitted" })}
              aria-label={`Message ${submission.name}`}
              title={`Message ${submission.name}`}
              className="grid w-14 shrink-0 place-items-center text-stone-400 hover:bg-amber-50 hover:text-school-red"
            >
              <MessageCircle className="h-5 w-5" />
            </button>
            </div>
          );
        })}
      </div>
      {viewing && (
        <SubmissionFileViewer
          submissionId={viewing.submissionId}
          fileName={viewing.fileName}
          studentName={viewing.name}
          onClose={() => setViewing(null)}
        />
      )}
      {messaging && (
        <MessageStudentsDialog
          recipients={messaging.recipients}
          reminder={messaging.reminder}
          assignment={assignment}
          subject={subject}
          section={section}
          onClose={() => setMessaging(null)}
          onSent={() => {
            setNotice("Message sent.");
            setMessaging(null);
          }}
        />
      )}
      {lateWork && (
        <OpenForStudentsDialog
          assignment={assignment}
          subject={subject}
          section={section}
          initialIds={lateWork}
          onClose={() => setLateWork(null)}
          onDone={(message) => {
            setNotice(message);
            setLateWork(null);
          }}
        />
      )}
    </div>
  );
}

// One line about what the teacher set for this student.
function extensionLabel(extension) {
  if (extension.status === "open") return extension.open ? `Open for them until ${extension.openUntilText}` : `Extra time ended ${extension.openUntilText}`;
  return "Closed for this student";
}

// Late work, decided by the teacher: when a student gives a valid reason, the
// teacher opens the assignment again for that student (or several, or the
// whole class) until a new deadline. They can also close it for chosen
// students, or set them back to the class deadline. `initialIds`: the
// students ticked at first (one, from a row's clock button, or none).
function OpenForStudentsDialog({ assignment, subject, section, initialIds, onClose, onDone }) {
  const { actions } = useTeacherData();
  const students = assignment.submissions;
  const turnedIn = (student) => Boolean(student.submittedAtTime);
  const [chosen, setChosen] = useState(() => new Set(initialIds));
  const [openUntil, setOpenUntil] = useState(() => toDateTimeInput(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)));
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const notSubmitted = students.filter((student) => !turnedIn(student));
  const picked = students.filter((student) => chosen.has(student.id));
  const toOpen = picked.filter((student) => !turnedIn(student));
  const allPicked = notSubmitted.length > 0 && notSubmitted.every((student) => chosen.has(student.id));

  const toggle = (id) =>
    setChosen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const save = async (action) => {
    const ids = (action === "open" ? toOpen : picked).map((student) => student.id);
    if (!ids.length) return setError(action === "open" ? "Tick the students who have not submitted yet." : "Tick at least one student.");
    if (action === "open" && !isFutureDeadline(openUntil)) return setError("The new deadline must be later than now.");
    setSaving(action);
    setError("");
    try {
      const { count } = await actions.setExtensions(assignment.id, ids, action, { openUntil, note: note.trim() });
      const who = plural(count, "student");
      onDone({
        open: `${assignment.title} is open again for ${who}. They were notified.`,
        close: `${assignment.title} is closed for ${who}.`,
        clear: `${who} follow the class deadline again.`,
      }[action]);
    } catch (saveError) {
      setError(saveError.message);
      setSaving("");
    }
  };

  const button = (action, label, primary = false, disabled = false) => (
    <button
      type="button"
      disabled={Boolean(saving) || disabled}
      onClick={() => save(action)}
      className={`${primary ? adminPrimaryButton : adminSecondaryButton} disabled:opacity-50`}
    >
      {saving === action ? "Saving..." : label}
    </button>
  );

  return (
    <AdminModal
      eyebrow={`${subject.name} / ${section.name}`}
      title="Open or close for students"
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button>
          {button("clear", "Back to class deadline", false, !picked.some((student) => student.extension))}
          {button("close", picked.length ? `Close for ${plural(picked.length, "student")}` : "Close", false, !picked.length)}
          {button("open", toOpen.length ? `Open for ${plural(toOpen.length, "student")}` : "Open", true, !toOpen.length)}
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-stone-600">
          Class deadline: <b>{assignment.due}</b> · {assignment.allowLate ? "late work accepted (marked late)" : "closes at the deadline"}.
          {" "}When a student gives you a valid reason, tick them and open the assignment again just for them.
        </p>
        <div className="rounded-xl border border-stone-200">
          <label className="flex items-center gap-3 border-b border-stone-100 bg-stone-50 px-4 py-2.5 text-sm font-semibold text-stone-800">
            <input
              type="checkbox"
              checked={allPicked}
              disabled={!notSubmitted.length}
              onChange={() => setChosen(allPicked ? new Set() : new Set(notSubmitted.map((student) => student.id)))}
              className="h-4 w-4 accent-school-red"
            />
            Everyone who has not submitted ({notSubmitted.length})
          </label>
          <ul className="max-h-72 divide-y divide-stone-100 overflow-y-auto">
            {students.map((student) => (
              <li key={student.id}>
                <label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm hover:bg-amber-50">
                  <input type="checkbox" checked={chosen.has(student.id)} onChange={() => toggle(student.id)} className="h-4 w-4 accent-school-red" />
                  <span className="min-w-0 flex-1 truncate font-semibold text-stone-800">{student.name}</span>
                  <span className="shrink-0 text-xs text-stone-500">
                    {turnedIn(student) ? "Submitted" : student.extension ? extensionLabel(student.extension) : student.status}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
        <label className="block text-sm font-semibold text-stone-700">
          Open for them until
          <input type="datetime-local" value={openUntil} min={toDateTimeInput(new Date())} onChange={(event) => setOpenUntil(event.target.value)} className={adminFieldClass} />
          <span className="mt-1 block text-xs font-normal text-stone-500">Only the ticked students get this deadline; their work is still marked late. Students who already submitted are skipped.</span>
        </label>
        <label className="block text-sm font-semibold text-stone-700">
          Note to the students <span className="font-normal text-stone-500">(optional, sent with the notification)</span>
          <textarea rows="2" maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} className={`${adminFieldClass} resize-none`} placeholder="e.g. Your excuse letter was accepted." />
        </label>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{error}</p>}
      </div>
    </AdminModal>
  );
}
// Sends the same message to each student as a direct message (the teacher's
// existing chat with them, or a new one), in one request to the server. Used
// to remind students who have not submitted, or to talk to one student about
// their work.
function MessageStudentsDialog({ recipients, reminder, assignment, subject, section, onClose, onSent }) {
  const [text, setText] = useState(() =>
    reminder
      ? `Reminder: "${assignment.title}" (${subject.name}) is due ${assignment.due}. To submit it, go to Subjects → ${subject.name} → Assignments.`
      : `About your work on "${assignment.title}" (${subject.name}): `,
  );
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const names = recipients.length === 1 ? recipients[0].name : `${recipients.length} students`;

  const send = async () => {
    if (!text.trim()) return setError("Message is required.");
    setSending(true);
    setError("");
    try {
      const { sent, skipped } = await teacherRequests.messageStudents(assignment.id, recipients.map((student) => student.id), text.trim());
      onSent(skipped ? `${sent} ${sent === 1 ? "student" : "students"} (${skipped} blocked the chat and did not get it)` : names);
    } catch (sendError) {
      setError(apiErrorMessage(sendError, "Failed to send the message."));
      setSending(false);
    }
  };

  return (
    <AdminModal
      eyebrow={`${subject.name} / ${section.name}`}
      title={reminder && recipients.length > 1 ? "Remind students" : `Message ${names}`}
      onClose={onClose}
      footer={<><button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button><button type="button" onClick={send} disabled={sending} className={adminPrimaryButton}>{sending ? "Sending..." : `Send to ${names}`}</button></>}
    >
      <div className="space-y-3">
        {recipients.length > 1 && (
          <p className="text-sm text-stone-600">
            To: {recipients.map((student) => student.name).join(", ")}
          </p>
        )}
        <label className="block text-sm font-semibold text-stone-700">
          Message
          <textarea maxLength={2000} rows="5" value={text} onChange={(event) => setText(event.target.value)} maxLength={2000} className={`${adminFieldClass} resize-none`} />
        </label>
        <p className="text-xs text-stone-500">Each student gets it as a direct message in Messages{recipients.length > 1 ? "; they do not see who else received it" : ""}.</p>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{error}</p>}
      </div>
    </AdminModal>
  );
}

// "Not submitted" (deadline not reached) is neither submitted nor missing.
function submissionMatchesFilter(submission, filterBy) {
  const turnedIn = !["Missing", "Not submitted"].includes(submission.status);
  if (filterBy === "Submitted") return turnedIn;
  if (filterBy === "Missing") return submission.status === "Missing";
  if (filterBy === "Late") return submission.isLate;
  if (filterBy === "Graded") return submission.status === "Graded";
  return turnedIn && submission.status !== "Graded";
}

function SubmissionReview({
  assignment,
  submission,
  subject,
  section,
  backLabel,
  onBack,
  onSave,
  position,
  onPrev,
  onNext,
  nextUngradedName,
  onNextUngraded,
}) {
  // Only handed-in work can be graded (the server refuses anything else).
  const turnedIn = Boolean(submission.submittedAtTime);
  // With a rubric the teacher types the total score and it is split over the
  // criteria by their points (shown, not typed; the server splits it the same way).
  const rubric = assignment.rubric;
  const maxes = (rubric?.criteria ?? []).map((criterion) => criterion.points);
  const breakdownOf = (value) => {
    const number = Number(value);
    const fits = value !== "" && Number.isFinite(number) && number >= 0 && number <= assignment.maxPoints && Number.isInteger(number * 2);
    return rubric && fits ? splitScore(maxes, number) : null;
  };
  const [score, setScore] = useState(submission.grade?.toString() ?? "");
  const breakdown = breakdownOf(score);
  // The feedback box is filled from the score (suggestedFeedback) and follows
  // it while the feedback is still the app's own (isWrittenFeedback); once the
  // teacher writes their own, it is left alone. A saved grade with the app's
  // feedback opens with the line for its score.
  const [initialFeedback] = useState(() => {
    const saved = submission.feedback ?? "";
    return isWrittenFeedback(saved) && submission.grade !== null ? suggestedFeedback(submission.grade, assignment.maxPoints) : saved;
  });
  const [feedback, setFeedback] = useState(initialFeedback);
  const changeScore = (value) => {
    setScore(value);
    if (isWrittenFeedback(feedback)) setFeedback(suggestedFeedback(value, assignment.maxPoints));
  };
  const setRubricScore = (value) => {
    changeScore(value);
    setSaved(false);
    setSaveError("");
    setShowError(false);
  };
  const [showError, setShowError] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [confirmingGrade, setConfirmingGrade] = useState(false);
  // Leaving with an unsaved grade (Back, Previous or Next) asks first.
  const [pendingLeave, setPendingLeave] = useState(null);
  const [messaging, setMessaging] = useState(false);
  const [messageNotice, setMessageNotice] = useState("");
  const [fullScreenFile, setFullScreenFile] = useState(null);
  const hasUnsavedGrade =
    score !== (submission.grade?.toString() ?? "") ||
    feedback !== initialFeedback;
  useUnsavedChanges(hasUnsavedGrade);
  const numericScore = Number(score);
  const scoreIsValid =
    score !== "" &&
    Number.isFinite(numericScore) &&
    numericScore >= 0 &&
    numericScore <= assignment.maxPoints;
  const type = assignment.submissionType ?? "text_file";
  const { showsText, showsFile } = submissionParts(type, Boolean(submission.text?.trim()), Boolean(submission.fileName));
  const previousAttempts = submission.previousAttempts ?? [];
  const leave = (action) => {
    if (hasUnsavedGrade) setPendingLeave(() => action);
    else action();
  };

  // "Save and next" opens the next ungraded work once this grade is saved.
  // A rubric grade shows its score on the button, so it saves without asking.
  const [thenNext, setThenNext] = useState(false);
  const handleSubmit = (event) => {
    event.preventDefault();
    const goNext = event.nativeEvent?.submitter?.value === "next";
    if (!scoreIsValid) {
      setShowError(true);
      setSaved(false);
      return;
    }

    setShowError(false);
    setSaveError("");
    setThenNext(goNext);
    if (rubric) confirmGradeSave(goNext);
    else setConfirmingGrade(true);
  };

  const confirmGradeSave = async (goNext = thenNext) => {
    setSaving(true);
    try {
      await Promise.resolve(onSave({ score: numericScore, feedback: feedback.trim() }));
      setConfirmingGrade(false);
      if (goNext && onNextUngraded) {
        onNextUngraded();
        return;
      }
      setShowError(false);
      setSaveError("");
      setSaved(true);
    } catch (error) {
      setSaved(false);
      setSaveError(error.message || "Failed to save grade.");
      setConfirmingGrade(false);
    } finally {
      setSaving(false);
    }
  };

  const navButton =
    "inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-semibold text-stone-700 hover:bg-amber-50 hover:text-school-red disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div>
      <div className="border-b border-stone-100 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            // Back is a step in the browser's history: the portal asks about an
            // unsaved grade there (asking here too would ask twice).
            onClick={onBack}
            className="flex items-center gap-2 text-sm font-bold text-school-red hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </button>
          {position && position.total > 1 && (
            <div className="flex items-center gap-2">
              <button type="button" disabled={!onPrev} onClick={() => leave(onPrev)} className={navButton}>
                <ChevronLeft className="h-4 w-4" /> Previous student
              </button>
              <span className="text-sm tabular-nums text-stone-500">{position.index} of {position.total}</span>
              <button type="button" disabled={!onNext} onClick={() => leave(onNext)} className={navButton}>
                Next student <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-school-red">
          Student Submission
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-2xl font-semibold text-stone-900">
            {assignment.title}
          </h2>
          <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700" title="What students may hand in for this assignment">
            Accepts: {submissionTypeLabels[type].toLowerCase()}
          </span>
        </div>
        <p className="mt-1 text-sm text-stone-500">
          {subject.name} / {section.name}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <article className="min-w-0 space-y-5 rounded-xl border border-stone-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <UserAvatar userId={submission.id} name={submission.name} className="h-12 w-12 bg-school-red text-xs font-black text-white" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                Student
              </p>
              <h3 className="text-lg font-semibold text-stone-900">
                {submission.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setMessaging(true)}
              className="ml-auto flex shrink-0 items-center gap-2 rounded-lg border border-stone-200 px-3 py-2 text-sm font-semibold text-school-red hover:bg-amber-50"
            >
              <MessageCircle className="h-4 w-4" />
              Message
            </button>
          </div>
          {messageNotice && <FeedbackBanner onDismiss={() => setMessageNotice("")}>{messageNotice}</FeedbackBanner>}
          {messaging && (
            <MessageStudentsDialog
              recipients={[submission]}
              reminder={false}
              assignment={assignment}
              subject={subject}
              section={section}
              onClose={() => setMessaging(false)}
              onSent={() => {
                setMessageNotice("Message sent.");
                setMessaging(false);
              }}
            />
          )}

          <dl className="grid grid-cols-2 gap-3 rounded-xl bg-stone-50 p-4 xl:grid-cols-4">
            <SubmissionDetail label="Status">
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[submission.status]}`}
              >
                {submission.status}
              </span>
            </SubmissionDetail>
            <SubmissionDetail label="Submitted">
              {submission.submittedAt}
              {submission.isLate && <span className="block text-xs font-bold text-school-red">Submitted late</span>}
            </SubmissionDetail>
            <SubmissionDetail label="Attempt">
              {turnedIn && submission.attempts > 0
                ? `Attempt ${submission.attempts} of ${submissionAttemptLimit}`
                : "-"}
            </SubmissionDetail>
            <SubmissionDetail label="Maximum points">
              {assignment.maxPoints}
            </SubmissionDetail>
          </dl>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Submitted work
            </p>
            {!turnedIn ? (
              <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-4">
                <b className="block text-sm text-stone-900">Nothing handed in yet</b>
                <span className="text-xs text-stone-500">It can be graded once the student submits.</span>
              </div>
            ) : assignment.kind === "quiz" && assignment.quiz ? (
              <>
                <p className="text-sm text-stone-600">Checked automatically when submitted. You can still change the score below.</p>
                <QuizReview questions={assignment.quiz} results={submission.quizAnswers} answerKey={answerKeyOf(assignment.quiz)} />
              </>
            ) : (
              <>
                {showsText && <WrittenAnswer text={submission.text} />}
                {showsFile && (
                  submission.fileName && submission.submissionId ? (
                    <SubmittedFile
                      submissionId={submission.submissionId}
                      fileName={submission.fileName}
                      fileSize={submission.fileSize}
                      onFullScreen={() => setFullScreenFile({ fileName: submission.fileName, fileSize: submission.fileSize })}
                      onError={setSaveError}
                    />
                  ) : (
                    <NoFile />
                  )
                )}
              </>
            )}
            {previousAttempts.length > 0 && (
              <details className="rounded-xl border border-stone-200 bg-white">
                <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-school-red">
                  View previous attempts ({previousAttempts.length})
                </summary>
                <div className="space-y-4 border-t border-stone-100 p-4">
                  {previousAttempts.map((attempt) => (
                    <div key={attempt.attemptNo} className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                        Attempt {attempt.attemptNo} · Submitted {attempt.submittedAt}
                        {attempt.late && <span className="text-school-red"> · Submitted late</span>}
                      </p>
                      {(attempt.text || !attempt.fileName) && <WrittenAnswer text={attempt.text} />}
                      {attempt.fileName && (
                        <SubmittedFile
                          submissionId={submission.submissionId}
                          attemptNo={attempt.attemptNo}
                          fileName={attempt.fileName}
                          fileSize={attempt.fileSize}
                          preview={false}
                          onFullScreen={() => setFullScreenFile({ attemptNo: attempt.attemptNo, fileName: attempt.fileName, fileSize: attempt.fileSize })}
                          onError={setSaveError}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </details>
            )}
            {/* The rubric to grade by, like the last page of a printed task. */}
            {rubric && <RubricTable rubric={rubric} />}
          </div>
          {fullScreenFile && (
            <SubmissionFileViewer
              submissionId={submission.submissionId}
              attemptNo={fullScreenFile.attemptNo ?? null}
              fileName={fullScreenFile.fileName}
              fileSize={fullScreenFile.fileSize}
              studentName={submission.name}
              onClose={() => setFullScreenFile(null)}
            />
          )}
        </article>

        {!turnedIn ? (
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-5 lg:sticky lg:top-4 lg:self-start">
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
              Grade submission
            </p>
            <h3 className="mt-1 text-lg font-semibold text-stone-900">
              Nothing to grade yet
            </h3>
            <p className="mt-2 text-sm text-stone-600">
              A score can be given only after {submission.name} submits this assignment.
            </p>
          </div>
        ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-stone-200 bg-stone-50 p-5 lg:sticky lg:top-4 lg:self-start"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
            Grade submission
          </p>
          <h3 className="mt-1 text-lg font-semibold text-stone-900">
            Score and feedback
          </h3>

          {rubric ? (
            <RubricScoreSheet
              rubric={rubric}
              score={score}
              breakdown={breakdown}
              maxPoints={assignment.maxPoints}
              invalid={score !== "" && !breakdown}
              onScoreChange={(value) => setRubricScore(limitScore(value, assignment.maxPoints, score))}
            />
          ) : (
          <>
          <label
            className="mt-5 block text-sm font-semibold text-stone-800"
            htmlFor="submission-score"
          >
            Score
          </label>
          <div className="mt-2 flex items-center gap-3">
            <input
              id="submission-score"
              inputMode="decimal"
              maxLength={5}
              value={score}
              onChange={(event) => {
                changeScore(limitScore(event.target.value, assignment.maxPoints, score));
                setSaved(false);
                setSaveError("");
              }}
              className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2.5 font-black text-stone-900 outline-none focus:border-school-red"
              placeholder="Enter score"
            />
            <span className="shrink-0 font-black text-stone-600">
              / {assignment.maxPoints}
            </span>
          </div>
          </>
          )}
          {showError && (
            <p className="mt-2 text-xs font-bold text-school-red">
              {rubric ? `Enter a score from 0 to ${assignment.maxPoints}, in whole or half points.` : `Enter a score from 0 to ${assignment.maxPoints}.`}
            </p>
          )}

          <label
            className="mt-5 block text-sm font-semibold text-stone-800"
            htmlFor="submission-feedback"
          >
            Feedback{" "}
            <span className="font-normal text-stone-500">(optional)</span>
          </label>
          <textarea maxLength={1000}
            id="submission-feedback"
            rows="5"
            value={feedback}
            onChange={(event) => {
              setFeedback(event.target.value);
              setSaved(false);
              setSaveError("");
            }}
            className="mt-2 w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none focus:border-school-red"
            placeholder="Add feedback for the student..."
          />
          <p className="mt-1 text-xs text-stone-500">
            {isWrittenFeedback(feedback) ? "Written from the score. Edit it to write your own." : "Your own feedback. It stays as you wrote it."}
          </p>

          {onNextUngraded && (
            <button
              type="submit"
              value="next"
              disabled={saving}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-school-red px-4 py-3 text-sm font-semibold text-white hover:bg-school-red-dark disabled:cursor-not-allowed disabled:opacity-70"
            >
              <ChevronRight className="h-4 w-4" />
              {saving ? "Saving grade..." : `Save${score !== "" ? ` ${score}/${assignment.maxPoints}` : ""} and grade next`}
            </button>
          )}
          {onNextUngraded && nextUngradedName && (
            <p className="mt-1 text-center text-xs text-stone-500">Next waiting: {nextUngradedName}</p>
          )}
          <button
            type="submit"
            value="save"
            disabled={saving}
            className={`${onNextUngraded ? "mt-2 border border-stone-300 bg-white text-stone-700 hover:bg-stone-100" : "mt-5 bg-school-red text-white hover:bg-school-red-dark"} flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70`}
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving grade..." : onNextUngraded ? "Save only" : `Save grade${rubric && score !== "" ? ` (${score}/${assignment.maxPoints})` : ""}`}
          </button>
          {saved && (
            <FeedbackBanner className="mt-3" onDismiss={() => setSaved(false)}>
              Grade saved. This student is now marked as Graded.
            </FeedbackBanner>
          )}
          {saveError && (
            <FeedbackBanner
              type="error"
              className="mt-3"
              onDismiss={() => setSaveError("")}
            >
              {saveError}
            </FeedbackBanner>
          )}
        </form>
        )}
      </div>
      <ConfirmDialog
        open={confirmingGrade}
        title="Save this student's grade?"
        message={`${submission.name}: ${numericScore}/${assignment.maxPoints}.`}
        confirmLabel="Save grade"
        processingLabel="Saving grade..."
        variant="warning"
        onCancel={() => setConfirmingGrade(false)}
        onConfirm={() => confirmGradeSave()}
      />
      <ConfirmDialog
        open={Boolean(pendingLeave)}
        title="Discard unsaved changes?"
        message="Unsaved changes will be lost."
        confirmLabel="Discard changes"
        cancelLabel="Stay on page"
        variant="warning"
        onCancel={() => setPendingLeave(null)}
        onConfirm={() => {
          const action = pendingLeave;
          setPendingLeave(null);
          action?.();
        }}
      />
    </div>
  );
}

// Scores for every assignment; click a score to grade that student's work,
// or an assignment's name to see all its submissions.
function GradesTable({ assignments, subject, section, onOpenAssignment, onOpenSubmission }) {
  const { getClassRoster } = useTeacherData();
  const students = getClassRoster(section);

  return (
    <div>
      <WorkspaceHeading
        eyebrow={`${subject.name} / ${section.name}`}
        title="Grades"
        description="Click a score to grade or change it. Click an assignment's name to see all its submissions."
      />
      <div className="overflow-x-auto p-4 sm:p-5">
        <table className="w-full min-w-[760px] border-separate border-spacing-0 overflow-hidden rounded-xl border border-stone-200 text-left">
          <thead className="bg-stone-50 text-xs uppercase tracking-wider text-stone-500">
            <tr>
              <th className="border-b border-stone-200 px-4 py-3 font-semibold">
                Student
              </th>
              {assignments.map((assignment) => (
                <th
                  key={assignment.id}
                  className="border-b border-stone-200 px-2 py-2 text-center font-semibold"
                >
                  <button
                    type="button"
                    onClick={() => onOpenAssignment(assignment.id)}
                    title={`See all submissions for ${assignment.title}`}
                    className="w-full rounded-lg px-2 py-1 hover:bg-amber-50 hover:text-school-red"
                  >
                    <span className="block text-stone-700 normal-case tracking-normal">
                      {assignment.title}
                    </span>
                    <span className="mt-0.5 block text-xs font-bold">
                      /{assignment.maxPoints}
                    </span>
                  </button>
                </th>
              ))}
              <th className="border-b border-stone-200 px-4 py-3 text-center font-semibold">
                Average
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {students.map((student) => {
              const records = assignments.map((assignment) =>
                assignment.submissions.find((submission) => submission.id === student.user_id) ?? null,
              );
              // The Gradebook's rule (utils/grading): percent of points, missing work as 0.
              const average = gradeTotals(
                records.map((record, index) => ({ status: workStatus(record), score: record?.grade ?? null, maxScore: assignments[index].maxPoints })),
              ).percent;

              return (
                <tr key={student.user_id} className="hover:bg-amber-50/50">
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-3">
                      <UserAvatar userId={student.user_id} name={student.name} className="h-8 w-8 bg-school-red text-xs font-black text-white" />
                      <b className="text-sm text-stone-800">{student.name}</b>
                    </span>
                  </td>
                  {records.map((record, index) => (
                    <td key={assignments[index].id} className="px-2 py-1.5 text-center">
                      {record ? (
                        <button
                          type="button"
                          onClick={() => onOpenSubmission(assignments[index].id, student.user_id)}
                          aria-label={`Grade ${student.name}: ${assignments[index].title}`}
                          title={record.grade === null ? `${record.status} – click to grade` : "Click to change the grade"}
                          className={`w-full rounded-lg px-2 py-2 text-sm font-bold hover:bg-amber-100 hover:text-school-red ${
                            record.grade !== null ? "text-stone-800" : record.status === "Missing" ? "text-school-red" : "text-stone-400"
                          }`}
                        >
                          {record.grade ?? (record.status === "Missing" ? "Missing" : record.status === "Not submitted" ? "-" : "To grade")}
                        </button>
                      ) : (
                        <span className="text-sm text-stone-300" title="Joined the class after the deadline, so this was not given to them">Not given</span>
                      )}
                    </td>
                  ))}
                  <td className="bg-stone-50 px-4 py-3 text-center text-sm font-bold text-school-red">
                    {average === null ? "-" : `${average}%`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SubmissionDetail({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wider text-stone-400">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-bold text-stone-800">{children}</dd>
    </div>
  );
}

function WorkspaceHeading({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-col gap-3 border-b border-stone-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
          {eyebrow}
        </p>
        <h2 className="mt-1 text-xl font-semibold text-stone-900">{title}</h2>
        <p className="mt-1 text-sm text-stone-500">{description}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

function Placeholder({ tab, subject, section }) {
  const Icon = tabIcons[tab];
  return (
    <div className="grid min-h-80 place-items-center p-8 text-center">
      <div>
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-school-red">
          <Icon className="h-7 w-7" />
        </span>
        <h2 className="mt-4 text-xl font-semibold text-stone-900">{tab}</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-stone-500">
          {subject.name} / {section.name}. This workspace tab will be completed
          in a later step.
        </p>
      </div>
    </div>
  );
}

export default ClassWorkspace;
