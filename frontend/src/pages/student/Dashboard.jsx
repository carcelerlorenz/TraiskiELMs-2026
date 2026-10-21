import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  Lightbulb,
  Search,
} from "lucide-react";
import { useStudentData } from "../../contexts/studentData";
import { gradeAndStrand } from "../../utils/studentApi";
import JoinClassButton from "../../components/JoinClassButton";
import { savedUserFirstName } from "../../utils/savedUser";
import {
  BookOpenIcon,
  ChartIcon,
  ClipboardCheckIcon,
  MessageIcon,
} from "../../components/PortalIcons";
import useCurrentTime from "../../hooks/useCurrentTime";
import useMediaQuery from "../../hooks/useMediaQuery";
import useRememberedState from "../../hooks/useRememberedState";
import {
  formatSchoolDate,
  getAcademicContext,
  getGreeting,
  getMonthMeta,
  getSchoolDateParts,
  shiftMonth,
} from "../../utils/dateTime";

// Unsubmitted work (before or after its deadline), per subject, soonest due
// first: [{ subject, count, next }], where `next` is the most urgent one.
function getTaskSubjects(enrolledSubjects, courseAssignments) {
  return enrolledSubjects
    .map((subject) => {
      const tasks = (courseAssignments[subject.code] ?? [])
        .filter((assignment) => assignment.status === "To submit" || assignment.status === "Missing")
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
      return { subject, count: tasks.length, next: tasks[0] };
    })
    .filter((item) => item.count > 0)
    .sort((a, b) => new Date(a.next.dueDate) - new Date(b.next.dueDate));
}

// Every unsubmitted assignment, soonest deadline first, grouped by day
// (Today, Tomorrow, then each date). `past` marks days already gone.
function getDeadlineGroups(enrolledSubjects, courseAssignments, now) {
  const dayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const today = dayKey(now);
  const tomorrow = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  const tasks = enrolledSubjects
    .flatMap((subject) =>
      (courseAssignments[subject.code] ?? [])
        .filter((assignment) => assignment.status === "To submit" || assignment.status === "Missing")
        .map((assignment) => ({ subject, assignment, due: new Date(assignment.dueDate) })),
    )
    .filter((task) => !Number.isNaN(task.due.getTime()))
    .sort((a, b) => a.due - b.due);
  const groups = [];
  for (const task of tasks) {
    const key = dayKey(task.due);
    const label = key === today
        ? "Today"
        : key === tomorrow
          ? "Tomorrow"
          : task.due.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const group = groups.find((item) => item.key === key) ?? groups[groups.push({ key, label, past: key < today, tasks: [] }) - 1];
    group.tasks.push(task);
  }
  return groups;
}

function Dashboard({
  onNavigate,
  onOpenCalendar,
  unreadMessages = 0,
}) {
  const {
    identity,
    enrolledSubjects,
    completedSubjects,
    courseAssignments,
    studentSubmissions,
    calendarEvents,
  } = useStudentData();
  const taskGroups = [
    { key: "assignments", label: (count) => `${count} ${count === 1 ? "assignment" : "assignments"}`, icon: ClipboardList, color: "text-school-red" },
  ]
    .map((group) => {
      const subjects = getTaskSubjects(enrolledSubjects, courseAssignments);
      return { ...group, subjects, total: subjects.reduce((sum, item) => sum + item.count, 0) };
    })
    .filter((group) => group.total > 0);
  const needsPhoto = !identity.avatar && !identity.pendingAvatar;
  const [openTaskGroup, setOpenTaskGroup] = useState(null);
  // To-do arranged by subject (counts) or by deadline date.
  const [todoView, setTodoView] = useRememberedState("dashboard.todoView", "subject");
  const [courseQuery, setCourseQuery] = useState("");
  const currentTime = useCurrentTime(1_000);
  const schoolDate = getSchoolDateParts(currentTime);
  const academicContext = getAcademicContext(currentTime);
  const [courseTab, setCourseTab] = useState("enrolled");
  const [courseStart, setCourseStart] = useState(0);
  const [calendarOffset, setCalendarOffset] = useState(0);
  const safeCalendarOffset = Number.isInteger(calendarOffset)
    ? calendarOffset
    : 0;
  const calendarView = shiftMonth(
    schoolDate.year,
    schoolDate.monthIndex,
    safeCalendarOffset,
  );
  const calendar = getMonthMeta(calendarView.year, calendarView.monthIndex);
  const calendarCells = [
    ...Array(calendar.firstWeekday).fill(null),
    ...Array.from({ length: calendar.days }, (_, index) => index + 1),
  ];
  // Days with a deadline, exam, quiz or other event from a teacher.
  const taskDates = useMemo(
    () =>
      new Set(
        calendarEvents.map(
          ({ date }) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`,
        ),
      ),
    [calendarEvents],
  );
  const allAssignments = Object.values(courseAssignments).flat();
  // Work still to hand in, missing work included: the same count as To-do.
  const pendingTasks = allAssignments.filter(
    (assignment) => {
      if (assignment.status !== "To submit" && assignment.status !== "Missing") return false;
      const subject = enrolledSubjects.find((item) =>
        (courseAssignments[item.code] ?? []).includes(assignment),
      );
      return (
        studentSubmissions[`${subject?.code}:${assignment.id}`]?.status !==
        "Submitted for grading"
      );
    },
  ).length;
  const overallProgress = enrolledSubjects.length
    ? Math.round(
        enrolledSubjects.reduce((total, subject) => total + subject.progress, 0) /
          enrolledSubjects.length,
      )
    : 0;
  const stats = [
    {
      value: enrolledSubjects.length,
      label: "Enrolled Subjects",
      Icon: BookOpenIcon,
    },
    {
      value: pendingTasks,
      label: "Pending Tasks",
      Icon: ClipboardCheckIcon,
    },
    {
      value: unreadMessages,
      label: "Unread Messages",
      Icon: MessageIcon,
    },
    {
      value: `${overallProgress}%`,
      label: "Overall Progress",
      Icon: ChartIcon,
    },
  ];
  // Search by subject name, code or teacher.
  const courseSearch = courseQuery.trim().toLowerCase();
  const visibleSubjects = (courseTab === "enrolled" ? enrolledSubjects : completedSubjects).filter(
    (subject) => !courseSearch || `${subject.name} ${subject.code} ${subject.teacher ?? ""}`.toLowerCase().includes(courseSearch),
  );
  // Three course cards fit side by side from 1440px; between that and phone
  // width (where cards stack) two fit beside the calendar column.
  const wideCourses = useMediaQuery("(min-width: 1440px)");
  const stackedCourses = !useMediaQuery("(min-width: 640px)");
  const coursesPerPage = wideCourses || stackedCourses ? 3 : 2;
  const lastCourseStart = Math.max(0, visibleSubjects.length - coursesPerPage);
  const firstCourse = Math.min(courseStart, lastCourseStart);
  const displayedSubjects = visibleSubjects.slice(
    firstCourse,
    firstCourse + coursesPerPage,
  );

  const changeCourseTab = (tab) => {
    setCourseTab(tab);
    setCourseStart(0);
  };

  return (
    <div className="student-dashboard space-y-5">
      {/* Welcome */}
      <section className="student-welcome-banner relative overflow-hidden rounded-2xl bg-school-red shadow-lg">
        <div className="student-welcome-decoration absolute -right-12 -top-16 h-48 w-48 rounded-full bg-school-gold/20" />
        <div className="student-welcome-decoration absolute -bottom-24 right-24 h-40 w-40 rounded-full bg-white/5" />

        <div className="student-welcome-content relative flex flex-col justify-between gap-5 px-4 py-5 sm:px-8 sm:py-7 md:flex-row md:items-center">
          <div>
            <div className="student-welcome-label mb-3 inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-100">
              STUDENT PORTAL
            </div>

            <h1 className="student-welcome-title text-2xl font-bold text-white sm:text-4xl">
              {getGreeting(currentTime)}, {identity.firstName || savedUserFirstName() || "there"}! 👋
            </h1>

            <p className="student-welcome-copy mt-2 max-w-xl text-sm leading-6 text-red-100">
              Welcome back to SRTVHS. Keep learning, complete your tasks, and
              continue building your skills.
            </p>
          </div>

          <div className="student-welcome-date shrink-0 rounded-xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-100">
              Today
            </p>
            <p className="mt-1 text-lg font-bold text-white">
              {formatSchoolDate(currentTime, {
                weekday: "long",
                month: "short",
                day: "numeric",
              })}
            </p>
            <p className="mt-1 text-xs text-red-100">
              {formatSchoolDate(currentTime, {
                hour: "numeric",
                minute: "2-digit",
                second: "2-digit",
              })}{" "}
              • {academicContext.semester} • {identity.section}
            </p>
          </div>
        </div>

        <div className="h-1.5 bg-school-gold" />
      </section>

      {/* Announcement */}
      <section className="rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-white p-4 shadow-sm sm:p-6">
        <div className="flex gap-4">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-school-gold text-xl text-white">
            !
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
              Announcement
            </p>

            <h2 className="mt-1 font-semibold text-stone-900">
              Welcome to the TraiSki Student Portal
            </h2>

            <p className="mt-1 text-sm leading-6 text-stone-600">
              Check your subjects, modules, activities, and messages regularly to
              stay updated with your training.
            </p>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="group rounded-2xl border border-stone-200 bg-stone-50 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-center gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-amber-50 text-school-red">
                <stat.Icon className="h-6 w-6" />
              </div>

              <div>
                <p className="text-2xl font-bold text-stone-900">
                  {stat.value}
                </p>
                <p className="text-sm text-stone-500">{stat.label}</p>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Courses + Right Sidebar */}
      {/* items-start: opening the To-do must not stretch the course cards. */}
      <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* My Subjects */}
        <section className="flex flex-col rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-4 py-4 sm:px-6 sm:py-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                Learning
              </p>

              <h2 className="mt-1 text-xl font-semibold text-stone-900">
                My Subjects
              </h2>

              <p className="mt-1 text-sm text-stone-500">
                Continue learning and track your academic progress.
              </p>
            </div>
            <label className="flex w-full items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 sm:w-64">
              <Search className="h-4 w-4 shrink-0 text-stone-400" />
              <input
                id="course-search"
                type="search"
                value={courseQuery}
                onChange={(event) => {
                  setCourseQuery(event.target.value);
                  setCourseStart(0);
                }}
                placeholder="Search your subjects"
                aria-label="Search your subjects"
                className="min-w-0 flex-1 bg-transparent text-sm text-stone-800 outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-3 pt-4 sm:px-5">
            <div
              role="tablist"
              aria-label="Subject status"
              className="inline-flex rounded-xl bg-stone-100 p-1"
            >
              {[
                ["enrolled", "Enrolled", enrolledSubjects.length],
                ["completed", "Completed", completedSubjects.length],
              ].map(([value, label, count]) => {
                const isActive = courseTab === value;

                return (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => changeCourseTab(value)}
                    className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                      isActive
                        ? "bg-school-red text-white shadow-sm"
                        : "text-stone-600 hover:bg-white hover:text-school-red"
                    }`}
                  >
                    {label}
                    <span
                      className={`ml-2 rounded-full px-2 py-0.5 text-xs ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-white text-stone-500"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <span className="mr-1 text-sm font-medium text-stone-500">
                {firstCourse + 1}–
                {Math.min(firstCourse + coursesPerPage, visibleSubjects.length)}{" "}
                of {visibleSubjects.length}
              </span>
              <button
                type="button"
                aria-label="Previous subjects"
                disabled={firstCourse === 0}
                onClick={() => setCourseStart(Math.max(0, firstCourse - 1))}
                className="grid h-9 w-9 place-items-center rounded-full border border-stone-200 bg-white text-school-red shadow-sm transition hover:border-school-red hover:bg-red-50 disabled:cursor-not-allowed disabled:text-stone-300 disabled:shadow-none disabled:hover:border-stone-200 disabled:hover:bg-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next subjects"
                disabled={firstCourse === lastCourseStart}
                onClick={() => setCourseStart(Math.min(lastCourseStart, firstCourse + 1))}
                className="grid h-9 w-9 place-items-center rounded-full bg-school-red text-white shadow-sm transition hover:bg-school-red-dark disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400 disabled:shadow-none"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            role="tabpanel"
            className={`grid flex-1 items-stretch gap-4 p-3 sm:p-5 ${stackedCourses ? "grid-cols-1" : coursesPerPage === 3 ? "grid-cols-3" : "grid-cols-2"}`}
          >
            {!displayedSubjects.length && (
              <p className="col-span-full rounded-xl bg-stone-50 px-4 py-10 text-center text-sm leading-6 text-stone-500">
                {courseSearch
                  ? "No subjects match your search."
                  : courseTab === "enrolled"
                    ? "You are not in any class yet. Your school's TraiSki administrator will add you to your section's classes."
                    : "No completed subjects yet."}
              </p>
            )}
            {displayedSubjects.map((subject) => (
              <div key={subject.name} className="relative">
              <button
                type="button"
                onClick={() => onNavigate("Modules", subject)}
                className="group flex h-full min-h-[325px] w-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:border-school-red/30 hover:shadow-xl"
              >
                {/* Course Image */}
                <div className="relative min-h-44 flex-1 overflow-hidden">
                  <img
                    src={subject.image}
                    alt={subject.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                  />

                  {/* Dark image overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                  {/* Course code */}
                  <span className="absolute left-3 top-3 rounded-lg bg-school-red px-3 py-1.5 text-xs font-semibold tracking-wide text-white shadow-lg">
                    {subject.code}
                  </span>

                  {/* Course title on image */}
                  <div className="absolute bottom-3 left-4 right-4">
                    <h3 className="text-lg font-semibold leading-tight text-white drop-shadow-lg">
                      {subject.name}
                    </h3>

                    <p className="mt-1 text-sm font-medium text-white/90">
                      {subject.teacher}
                    </p>
                  </div>
                </div>

                {/* Course information */}
                <div className="shrink-0 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-stone-600">
                      {subject.schedule}
                    </span>

                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-school-red">
                      {subject.units}
                    </span>
                  </div>

                  {/* Progress */}
                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-semibold text-stone-600">
                        Progress
                      </span>

                      <span className="text-sm font-bold text-school-red">
                        {subject.progress}%
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-stone-200">
                      <div
                        className="h-full rounded-full bg-school-gold transition-all duration-500"
                        style={{ width: `${subject.progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                    <span className="text-sm font-medium text-stone-500">
                      {courseTab === "completed"
                        ? "Subject completed"
                        : gradeAndStrand(subject.section)}
                    </span>

                    <span className="text-sm font-semibold text-school-red">
                      {courseTab === "completed" ? "Review →" : "Continue →"}
                    </span>
                  </div>
                </div>
              </button>
              {/* Beside the card's button, not inside it: a link cannot sit in a button. */}
              <JoinClassButton compact link={subject.meetingLink} className="absolute right-3 top-3 bg-white text-school-red shadow-md hover:bg-amber-50" />
              </div>
            ))}
          </div>
        </section>

        {/* Right column */}
        <div className="space-y-6">
          {/* Calendar */}
          <article className="rounded-2xl border border-stone-200 bg-stone-50 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                  Schedule
                </p>
                <h2 className="mt-1 text-lg font-semibold text-stone-900">
                  Calendar
                </h2>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setCalendarOffset((current) =>
                    (Number.isInteger(current) ? current : 0) - 1,
                  )
                }
                aria-label="Previous month"
                className="grid h-8 w-8 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-50"
              >
                ‹
              </button>

              <p className="font-semibold text-stone-800">
                {calendar.name} {calendar.year}
              </p>

              <button
                type="button"
                onClick={() =>
                  setCalendarOffset((current) =>
                    (Number.isInteger(current) ? current : 0) + 1,
                  )
                }
                aria-label="Next month"
                className="grid h-8 w-8 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-50"
              >
                ›
              </button>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-0.5 text-center text-xs font-semibold text-stone-400">
              {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
                <span key={`${day}-${index}`} className="py-2">
                  {day}
                </span>
              ))}

              {calendarCells.map((day, index) =>
                day ? (
                  <button
                    key={day}
                    type="button"
                    onClick={() =>
                      onOpenCalendar({
                        year: calendar.year,
                        monthIndex: calendar.monthIndex,
                        day,
                      })
                    }
                    aria-label={`Open calendar for ${calendar.name} ${day}, ${calendar.year}`}
                    className={`relative grid h-7 place-items-center rounded-md text-xs transition-colors duration-200 ${
                      schoolDate.day === day &&
                      schoolDate.monthIndex === calendar.monthIndex &&
                      schoolDate.year === calendar.year
                        ? "bg-school-red font-bold text-white"
                        : "text-stone-700 hover:bg-school-red hover:text-white"
                    }`}
                  >
                    {day}
                    {taskDates.has(
                      `${calendar.year}-${calendar.monthIndex}-${day}`,
                    ) && (
                      <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-school-gold" />
                    )}
                  </button>
                ) : (
                  <span key={`blank-${index}`} className="h-7" />
                ),
              )}
            </div>
          </article>

          {/* To-do: a profile reminder, then every assignment not yet submitted,
              each opening into the subjects they belong to. */}
          <article className="rounded-2xl border border-stone-200 bg-stone-50 shadow-sm">
            {todoView === "date" ? (
              <DeadlineList
                groups={getDeadlineGroups(enrolledSubjects, courseAssignments, currentTime)}
                switcher={<TodoSwitch value={todoView} onChange={setTodoView} />}
                onOpen={(subject) => onNavigate("Modules", subject, "Assignments")}
              />
            ) : (
            <>
            <div className="border-b border-stone-100 px-4 pb-3 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-school-red">To-do</p>
              <h2 className="mt-1 text-lg font-semibold text-stone-900">Tasks</h2>
              <TodoSwitch value={todoView} onChange={setTodoView} />
            </div>
            <div className="divide-y divide-stone-100">
              {needsPhoto && (
                <button
                  type="button"
                  onClick={() => onNavigate("Profile")}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-school-red transition-colors duration-200 hover:bg-amber-100"
                >
                  <Lightbulb className="h-4 w-4 shrink-0" />
                  Add a profile photo
                </button>
              )}

              {taskGroups.map(({ key, label, icon: Icon, color, subjects, total }) => {
                const isOpen = openTaskGroup === key;
                return (
                  <div key={key}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenTaskGroup(isOpen ? null : key)}
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold transition-colors duration-200 hover:bg-amber-100 ${color}`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1">{label(total)}</span>
                      <ChevronDown className={`h-4 w-4 transition ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                    {isOpen && (
                      <div className="max-h-64 divide-y divide-stone-100 overflow-y-auto border-t border-stone-100 bg-stone-50/70">
                        {subjects.map(({ subject, count, next }) => (
                          <button
                            key={subject.code}
                            type="button"
                            onClick={() => onNavigate("Modules", subject, "Assignments")}
                            className="flex w-full items-center gap-3 py-2.5 pl-6 pr-4 text-left transition-colors duration-200 hover:bg-amber-100"
                          >
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-stone-400" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-stone-800">
                                {subject.name}
                              </span>
                              <span className="block truncate text-xs text-stone-500">
                                {next.title} · due {next.due}
                              </span>
                            </span>
                            <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-stone-200 px-1.5 text-xs font-bold text-stone-700">
                              {count}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {!needsPhoto && !taskGroups.length && (
                <p className="flex items-center gap-3 px-4 py-4 text-sm text-stone-500">
                  <CircleCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  You're all caught up. Nothing to do right now.
                </p>
              )}
            </div>
            </>
            )}
          </article>
        </div>
      </section>
    </div>
  );
}

// Switches the To-do between deadlines by day and tasks by subject.
function TodoSwitch({ value, onChange }) {
  return (
    <div role="tablist" aria-label="Arrange to-do" className="mt-2 inline-flex rounded-lg bg-stone-100 p-0.5 text-xs font-semibold">
      {[["date", "By date"], ["subject", "By subject"]].map(([option, label]) => (
        <button
          key={option}
          type="button"
          role="tab"
          aria-selected={value === option}
          onClick={() => onChange(option)}
          className={`rounded-md px-2.5 py-1 ${value === option ? "bg-school-red text-white" : "text-stone-600 hover:text-school-red"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// "Deadlines": one day at a time, each subject with how many of its
// assignments are due that day. ‹ and › step to the previous or next day
// that has deadlines; it opens on the nearest upcoming one, and earlier
// days (shown in red) are a step back.
function DeadlineList({ groups, switcher, onOpen }) {
  const upcoming = groups.findIndex((group) => !group.past);
  const firstUpcoming = upcoming === -1 ? Math.max(0, groups.length - 1) : upcoming;
  const [chosen, setChosen] = useState(null);
  const index = Math.min(chosen ?? firstUpcoming, Math.max(0, groups.length - 1));
  const group = groups[index];
  const past = Boolean(group?.past);
  const bySubject = [];
  for (const task of group?.tasks ?? []) {
    const row = bySubject.find((item) => item.subject.code === task.subject.code)
      ?? bySubject[bySubject.push({ subject: task.subject, titles: [] }) - 1];
    row.titles.push(task.assignment.title);
  }

  return (
    <>
      <div className="border-b border-stone-100 px-4 pb-3 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">To-do</p>
            <h2 className="mt-1 text-lg font-semibold text-stone-900">Deadlines</h2>
          </div>
          {group && (
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setChosen(index - 1)}
                disabled={index === 0}
                aria-label="Previous deadline day"
                className="grid h-8 w-6 place-items-center rounded-lg text-stone-500 hover:text-school-red disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className={`min-w-14 text-center text-sm font-bold ${past ? "text-school-red" : "text-stone-900"}`}>
                {group.label}
              </span>
              <button
                type="button"
                onClick={() => setChosen(index + 1)}
                disabled={index === groups.length - 1}
                aria-label="Next deadline day"
                className="grid h-8 w-8 place-items-center rounded-lg bg-school-red text-white shadow-sm hover:bg-school-red-dark disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
        {switcher}
      </div>

      {!group ? (
        <p className="flex items-center gap-3 px-4 py-4 text-sm text-stone-500">
          <CircleCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          You're all caught up. Nothing to do right now.
        </p>
      ) : (
        <div className="max-h-72 overflow-y-auto py-1">
          {bySubject.map(({ subject, titles }) => (
            <button
              key={subject.code}
              type="button"
              onClick={() => onOpen(subject)}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors duration-200 hover:bg-amber-100"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-stone-900">{subject.name}</span>
                <span className="block truncate text-xs text-stone-500">{titles.join(", ")}</span>
              </span>
              <span className="grid h-7 min-w-7 shrink-0 place-items-center rounded-full bg-school-red px-1.5 text-xs font-bold text-white shadow-sm">
                {titles.length}
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export default Dashboard;
