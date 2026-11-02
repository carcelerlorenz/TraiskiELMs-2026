import { useEffect, useMemo, useState } from "react";
import {
  Check,
  CircleAlert,
  ClipboardCheck,
  Pencil,
  Search,
  TrendingUp,
  UsersRound,
  X,
} from "lucide-react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import {
  ConfirmDialog,
  EmptyState,
  FeedbackBanner,
} from "../../components/UIFeedback";
import { getStudentAverage, gradingPeriods, knownGradingPeriod } from "../../utils/teacherApi";
import { gradingRuleText } from "../../utils/grading";
import { useTeacherData } from "../../contexts/teacherData";
import { useUnsavedChanges } from "../../contexts/unsavedChanges";
import ClassRecordExport from "./ClassRecordExport";
import UserAvatar from "../../components/UserAvatar";
import { plural } from "../../utils/plural";
import InfoTip from "../../components/InfoTip";

const summaryIcons = [UsersRound, ClipboardCheck, TrendingUp, CircleAlert];

// Each cell's state, with colours that also read well in dark mode.
const cellStyles = {
  graded: "text-stone-800",
  ungraded: "bg-violet-50 text-violet-700",
  missing: "bg-red-50 text-school-red",
  notDue: "bg-stone-100 text-stone-600",
};
const cellLabels = { ungraded: "Ungraded", missing: "Missing", notDue: "Not yet due" };

// The subject, section and period chosen last, so coming back from grading a
// submission opens the same class record (this browser tab only).
const contextKey = "traiski-gradebook";
function savedContext() {
  try {
    return JSON.parse(sessionStorage.getItem(contextKey)) ?? {};
  } catch {
    return {};
  }
}

function TeacherGradebook({ onOpenSubmission }) {
  const { teacherSubjects, getGradebookData, actions } = useTeacherData();
  const [saved] = useState(savedContext);
  const [subjectId, setSubjectId] = useState(
    teacherSubjects.some((item) => item.id === saved.subjectId) ? saved.subjectId : teacherSubjects[0].id,
  );
  const subject =
    teacherSubjects.find((item) => item.id === subjectId) ?? teacherSubjects[0];
  const [sectionId, setSectionId] = useState(saved.sectionId ?? subject.sections[0].id);
  const [period, setPeriod] = useState(knownGradingPeriod(saved.period));
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [editingCell, setEditingCell] = useState(null);
  const [draftScore, setDraftScore] = useState("");
  const [editError, setEditError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [pendingGradeSave, setPendingGradeSave] = useState(null);
  const [pendingContextChange, setPendingContextChange] = useState(null);
  const hasUnsavedGrade = Boolean(
    editingCell && draftScore !== editingCell.originalScore,
  );
  useUnsavedChanges(hasUnsavedGrade);
  const section =
    subject.sections.find((item) => item.id === sectionId) ?? subject.sections[0];
  const { assessments, students } = useMemo(
    () => getGradebookData(subject, section, period),
    [getGradebookData, period, section, subject],
  );

  useEffect(() => {
    try {
      sessionStorage.setItem(contextKey, JSON.stringify({ subjectId: subject.id, sectionId: section.id, period }));
    } catch {
      // Storage blocked: the gradebook simply opens on the first class next time.
    }
  }, [subject.id, section.id, period]);

  const studentRecords = useMemo(
    () =>
      students.map((student) => ({
        ...student,
        average: getStudentAverage(student, assessments),
        pending: student.cells.filter((cell) => cell.status === "ungraded").length,
      })),
    [assessments, students],
  );
  const pendingGrades = studentRecords.reduce(
    (total, student) => total + student.pending,
    0,
  );
  // An activity is fully graded when no one's work is waiting for a grade
  // or still not due.
  const fullyGraded = assessments.filter((_, index) =>
    students.every((student) => !["ungraded", "notDue"].includes(student.cells[index].status)),
  ).length;
  const measured = studentRecords.filter((student) => student.average !== null);
  const classAverage = measured.length
    ? Math.round(measured.reduce((total, student) => total + student.average, 0) / measured.length)
    : null;
  const visibleStudents = [...studentRecords]
    .filter((student) =>
      student.name.toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => {
      if (sortBy === "average-high") return (b.average ?? -1) - (a.average ?? -1);
      if (sortBy === "average-low") return (a.average ?? 101) - (b.average ?? 101);
      if (sortBy === "pending") return b.pending - a.pending;
      return a.name.localeCompare(b.name);
    });
  const summaries = [
    [studentRecords.length, "Total students", "Enrolled in this section"],
    [`${fullyGraded} of ${assessments.length}`, "Activities fully graded", "Every student's work graded or missing"],
    [
      classAverage === null ? "—" : `${classAverage}%`,
      "Class average (all graded activities)",
      measured.length < studentRecords.length
        ? `Based on ${measured.length} of ${studentRecords.length} students with graded work`
        : `Based on all ${plural(studentRecords.length, "student")}`,
      "Every graded activity in this grading period counts by its points; missing work counts as 0; ungraded and not-yet-due work is left out. The class average is the average of the students' averages. It is different from Mastery, which uses only activities tagged with a competency and averages the competencies.",
    ],
    [pendingGrades, pendingGrades === 1 ? "Pending grade" : "Pending grades", "Handed in, waiting for a grade"],
  ];

  const cancelEditing = () => {
    setEditingCell(null);
    setDraftScore("");
    setEditError("");
  };

  const startEditing = (student, assessment, score) => {
    setEditingCell({
      assignmentId: assessment.id,
      studentId: student.id,
      maxScore: assessment.maxScore,
      originalScore: score === null ? "" : String(score),
      studentName: student.name,
      assessmentName: assessment.name,
    });
    setDraftScore(score === null ? "" : String(score));
    setEditError("");
  };

  const requestScoreSave = () => {
    if (!editingCell) return;
    const trimmedScore = draftScore.trim();
    const numericScore = Number(trimmedScore);

    if (!trimmedScore || !Number.isFinite(numericScore)) {
      setEditError("Invalid score.");
      return;
    }
    if (numericScore < 0) {
      setEditError("Invalid score.");
      return;
    }
    if (numericScore > editingCell.maxScore) {
      setEditError(`Maximum score: ${editingCell.maxScore}.`);
      return;
    }

    setPendingGradeSave({ ...editingCell, numericScore });
  };

  const confirmScoreSave = async () => {
    if (!pendingGradeSave) return;
    try {
      await actions.saveGrade(
        pendingGradeSave.assignmentId,
        pendingGradeSave.studentId,
        pendingGradeSave.numericScore,
      );
      setFeedback({
        type: "success",
        message: `${pendingGradeSave.assessmentName} grade saved for ${pendingGradeSave.studentName}.`,
      });
      setPendingGradeSave(null);
      cancelEditing();
    } catch (error) {
      setFeedback({
        type: "error",
        message: error.message,
      });
      setPendingGradeSave(null);
    }
  };

  const requestContextChange = (change) => {
    if (hasUnsavedGrade) {
      setPendingContextChange(() => change);
      return;
    }
    change();
  };

  const changeSubject = (nextSubjectId) => requestContextChange(() => {
    const nextSubject =
      teacherSubjects.find((item) => item.id === Number(nextSubjectId)) ??
      teacherSubjects[0];
    setSubjectId(nextSubject.id);
    setSectionId(nextSubject.sections[0].id);
    cancelEditing();
  });

  return (
    <div className="space-y-5">
      <TeacherPageHeader
        eyebrow="Academic records"
        title="Gradebook"
        description="View and manage student scores across graded activities."
      />

      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          onDismiss={() => setFeedback(null)}
        >
          {feedback.message}
        </FeedbackBanner>
      )}

      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <ContextSelect
            label="Subject"
            value={subject.id}
            onChange={changeSubject}
          >
            {teacherSubjects.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </ContextSelect>
          <ContextSelect
            label="Class / Section"
            value={section.id}
            onChange={(nextSectionId) => requestContextChange(() => {
              setSectionId(Number(nextSectionId));
              cancelEditing();
            })}
          >
            {subject.sections.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </ContextSelect>
          <ContextSelect
            label="Grading Period"
            value={period}
            onChange={(nextPeriod) => requestContextChange(() => {
              setPeriod(nextPeriod);
              cancelEditing();
            })}
          >
            {gradingPeriods.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </ContextSelect>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summaries.map(([value, label, hint, info], index) => {
          const Icon = summaryIcons[index];
          return (
            <article
              key={label}
              className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-school-red">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-2xl font-bold text-stone-900">{value}</p>
                <p className="flex items-center gap-1 text-sm font-semibold text-stone-600">
                  {label}
                  {info && <InfoTip label={`What ${label.toLowerCase()} includes`}>{info}</InfoTip>}
                </p>
                <p className="text-xs text-stone-500">{hint}</p>
              </div>
            </article>
          );
        })}
      </section>

      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-stone-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
              Digital class record
            </p>
            <h2 className="mt-1 text-xl font-semibold text-stone-900">
              {subject.name} · {section.name}
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              {period} · {assessments.length} {assessments.length === 1 ? "activity" : "activities"} given to students, by due date
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="flex min-w-0 items-center gap-2 rounded-xl bg-stone-100 px-3 py-2.5 sm:w-64">
              <Search className="h-4 w-4 shrink-0 text-stone-400" />
              <span className="sr-only">Search student</span>
              <input maxLength={100}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search student"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </label>
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              aria-label="Sort students"
              className="rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-medium text-stone-700"
            >
              <option value="name">Name A–Z</option>
              <option value="average-high">Highest average</option>
              <option value="average-low">Lowest average</option>
              <option value="pending">Most pending</option>
            </select>
            <ClassRecordExport
              subject={subject}
              section={section}
              period={period}
              assessments={assessments}
              students={studentRecords}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-max border-collapse text-left">
            <thead className="bg-stone-50 text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th className="sticky left-0 z-20 min-w-56 border-b border-stone-200 bg-stone-50 px-5 py-3 font-semibold">
                  Student
                </th>
                {assessments.map((assessment) => (
                  <th
                    key={assessment.id}
                    className="min-w-40 border-b border-stone-200 px-4 py-3 text-center font-semibold"
                  >
                    <span className="block normal-case tracking-normal text-stone-700">
                      {assessment.name}
                    </span>
                    <span className="mt-0.5 block font-normal normal-case tracking-normal text-stone-500">
                      {plural(assessment.maxScore, "point")} · Due {assessment.due}
                    </span>
                  </th>
                ))}
                <th className="sticky right-0 z-20 min-w-28 border-b border-l border-stone-200 bg-amber-50 px-4 py-3 text-center font-semibold text-school-red">
                  Average
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {visibleStudents.map((student) => (
                <tr key={student.id} className="group">
                  <td className="sticky left-0 z-10 bg-white px-5 py-3 group-hover:bg-amber-50">
                    <div className="flex items-center gap-3">
                      <UserAvatar userId={student.id} name={student.name} className="h-9 w-9 bg-school-red text-xs font-semibold text-white" />
                      <span className="font-semibold text-stone-800">{student.name}</span>
                    </div>
                  </td>
                  {student.cells.map((cell, index) => {
                    const assessment = assessments[index];
                    const isEditing =
                      editingCell?.assignmentId === assessment.id &&
                      editingCell?.studentId === student.id;

                    return (
                      <td
                        key={assessment.id}
                        className="min-w-40 bg-white px-3 py-3 text-center text-sm text-stone-600 group-hover:bg-amber-50"
                      >
                        {isEditing ? (
                          <div className="mx-auto w-36">
                            <div className="flex items-center justify-center gap-1.5">
                              <input
                                autoFocus
                                type="number"
                                min="0"
                                max={assessment.maxScore}
                                step="0.5"
                                value={draftScore}
                                onChange={(event) => {
                                  setDraftScore(event.target.value);
                                  setEditError("");
                                }}
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.preventDefault();
                                    requestScoreSave();
                                  }
                                  if (event.key === "Escape") cancelEditing();
                                }}
                                aria-label={`Score for ${student.name} in ${assessment.name}`}
                                className="w-16 rounded-lg border border-school-red bg-white px-2 py-1.5 text-center font-semibold text-stone-900 outline-none ring-2 ring-school-red/10"
                              />
                              <span className="text-stone-400">
                                / {assessment.maxScore}
                              </span>
                            </div>
                            <div className="mt-2 flex justify-center gap-1">
                              <button
                                type="button"
                                onClick={requestScoreSave}
                                className="inline-flex items-center gap-1 rounded-md bg-school-red px-2 py-1 text-xs font-semibold text-white hover:bg-school-red-dark"
                              >
                                <Check className="h-3 w-3" />
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={cancelEditing}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stone-500 hover:bg-stone-100"
                              >
                                <X className="h-3 w-3" />
                                Cancel
                              </button>
                            </div>
                            {editError && (
                              <p className="mt-1 text-xs leading-4 text-school-red">
                                {editError}
                              </p>
                            )}
                          </div>
                        ) : cell.status === "notAssigned" ? (
                          <span className="text-stone-500" title={`${student.name} joined the class after this was due`}>
                            Not assigned
                          </span>
                        ) : (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenSubmission?.(subject, section, assessment.id, student.id)}
                              className={`min-h-9 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition hover:ring-2 hover:ring-school-red/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-school-red ${cellStyles[cell.status]}`}
                              title={`Open ${student.name}'s work on ${assessment.name}`}
                            >
                              {cell.status === "graded" ? (
                                <>
                                  {cell.score}
                                  <span className="font-normal text-stone-500"> / {assessment.maxScore}</span>
                                </>
                              ) : (
                                cellLabels[cell.status]
                              )}
                            </button>
                            {cell.turnedIn && (
                              <button
                                type="button"
                                onClick={() =>
                                  assessment.hasRubric
                                    ? onOpenSubmission?.(subject, section, assessment.id, student.id)
                                    : startEditing(student, assessment, cell.score)
                                }
                                aria-label={`${assessment.hasRubric ? "Grade" : "Change"} the ${assessment.name} score for ${student.name}`}
                                title={assessment.hasRubric ? "Grade with the rubric" : "Change the score here"}
                                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-stone-400 hover:bg-stone-100 hover:text-school-red"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                  <td className="sticky right-0 z-10 border-l border-stone-200 bg-amber-50 px-4 py-3 text-center group-hover:bg-amber-100">
                    <span className="inline-flex rounded-lg bg-white px-2.5 py-1 text-sm font-bold text-school-red shadow-sm">
                      {student.average === null ? "—" : `${student.average}%`}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visibleStudents.length && <EmptyState icon={UsersRound} title={students.length ? "No students match your search" : "No grade records yet"} description={students.length ? "Clear the search to view the full gradebook." : "Student scores will appear after learners are enrolled and assessments are graded."} />}
        {!assessments.length && students.length > 0 && (
          <p className="border-t border-stone-100 px-5 py-4 text-sm text-stone-500">
            No activities have been given to students for {period} yet.
          </p>
        )}
        <p className="border-t border-stone-100 px-5 py-3 text-xs leading-5 text-stone-500">
          <b className="text-stone-700">How the average is calculated:</b> {gradingRuleText}{" "}
          Click a cell to open the student&apos;s work, or the pencil to change the score here.
        </p>
      </section>
      <ConfirmDialog
        open={Boolean(pendingGradeSave)}
        title="Save this grade?"
        message={
          pendingGradeSave
            ? `Record ${pendingGradeSave.numericScore} out of ${pendingGradeSave.maxScore} for ${pendingGradeSave.studentName} in ${pendingGradeSave.assessmentName}? This will update the student's class record.`
            : ""
        }
        confirmLabel="Save grade"
        processingLabel="Saving grade..."
        variant="warning"
        onCancel={() => setPendingGradeSave(null)}
        onConfirm={confirmScoreSave}
      />
      <ConfirmDialog
        open={Boolean(pendingContextChange)}
        title="Discard unsaved changes?"
        message="Unsaved changes will be lost."
        confirmLabel="Discard changes"
        cancelLabel="Stay on page"
        variant="warning"
        onCancel={() => setPendingContextChange(null)}
        onConfirm={() => {
          const change = pendingContextChange;
          setPendingContextChange(null);
          change?.();
        }}
      />
    </div>
  );
}

function ContextSelect({ label, value, onChange, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-500">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-medium text-stone-700 outline-none focus:border-school-red"
      >
        {children}
      </select>
    </label>
  );
}

export default TeacherGradebook;
