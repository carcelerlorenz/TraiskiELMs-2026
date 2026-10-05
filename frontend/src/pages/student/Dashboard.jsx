import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStudentData } from "../../contexts/studentData";
import { savedUserFirstName } from "../../utils/savedUser";
import {
  BookOpenIcon,
  ChartIcon,
  ClipboardCheckIcon,
  MessageIcon,
} from "../../components/PortalIcons";
import useCurrentTime from "../../hooks/useCurrentTime";
import {
  formatSchoolDate,
  getAcademicContext,
  getGreeting,
  getMonthMeta,
  getSchoolDateParts,
  parsePortalDate,
  shiftMonth,
} from "../../utils/dateTime";

// Upcoming deadlines grouped by date; a placeholder group keeps the card usable when there are none.
function getDeadlineGroups(deadlineDates, enrolledSubjects, courseAssignments) {
  const groups = deadlineDates.map((date) => ({
    date,
    tasks: enrolledSubjects
      .map((subject) => {
        const tasks = (courseAssignments[subject.code] ?? []).filter(
          (assignment) => assignment.status === "To submit" && assignment.due.startsWith(date),
        );
        return {
          code: subject.code,
          title: subject.name,
          type: tasks[0]?.title,
          count: tasks.length,
        };
      })
      .filter((subject) => subject.count > 0),
  }));
  return groups.length ? groups : [{ date: "No upcoming deadlines", tasks: [] }];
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
    deadlineDates,
  } = useStudentData();
  const deadlineGroups = getDeadlineGroups(deadlineDates, enrolledSubjects, courseAssignments);
  const currentTime = useCurrentTime(1_000);
  const schoolDate = getSchoolDateParts(currentTime);
  const academicContext = getAcademicContext(currentTime);
  const [courseTab, setCourseTab] = useState("enrolled");
  const [courseStart, setCourseStart] = useState(0);
  const [deadlineIndex, setDeadlineIndex] = useState(0);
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
  const taskDates = useMemo(
    () =>
      new Set(
        Object.values(courseAssignments)
          .flat()
          .map((assignment) => parsePortalDate(assignment.due))
          .filter(Boolean)
          .map(
            (date) =>
              `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`,
          ),
      ),
    [courseAssignments],
  );
  const allAssignments = Object.values(courseAssignments).flat();
  const pendingTasks = allAssignments.filter(
    (assignment) => {
      if (assignment.status !== "To submit") return false;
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
      label: "Enrolled Courses",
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
  const visibleSubjects =
    courseTab === "enrolled" ? enrolledSubjects : completedSubjects;
  const coursesPerPage = 3;
  const lastCourseStart = Math.max(0, visibleSubjects.length - coursesPerPage);
  const displayedSubjects = visibleSubjects.slice(
    courseStart,
    courseStart + coursesPerPage,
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
              Check your courses, modules, activities, and messages regularly to
              stay updated with your training.
            </p>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
      <section className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* My Courses */}
        <section className="flex h-full flex-col rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-4 sm:px-6 sm:py-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                Learning
              </p>

              <h2 className="mt-1 text-xl font-semibold text-stone-900">
                My Courses
              </h2>

              <p className="mt-1 text-sm text-stone-500">
                Continue learning and track your academic progress.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-3 pt-4 sm:px-5">
            <div
              role="tablist"
              aria-label="Course status"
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
                      className={`ml-2 rounded-full px-2 py-0.5 text-[10px] ${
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
                {courseStart + 1}–
                {Math.min(courseStart + coursesPerPage, visibleSubjects.length)}{" "}
                of {visibleSubjects.length}
              </span>
              <button
                type="button"
                aria-label="Previous courses"
                disabled={courseStart === 0}
                onClick={() =>
                  setCourseStart((current) => Math.max(0, current - 1))
                }
                className="grid h-9 w-9 place-items-center rounded-full border border-stone-200 bg-white text-school-red shadow-sm transition hover:border-school-red hover:bg-red-50 disabled:cursor-not-allowed disabled:text-stone-300 disabled:shadow-none disabled:hover:border-stone-200 disabled:hover:bg-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next courses"
                disabled={courseStart === lastCourseStart}
                onClick={() =>
                  setCourseStart((current) =>
                    Math.min(lastCourseStart, current + 1),
                  )
                }
                className="grid h-9 w-9 place-items-center rounded-full bg-school-red text-white shadow-sm transition hover:bg-school-red-dark disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400 disabled:shadow-none"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div
            role="tabpanel"
            className="grid flex-1 items-stretch gap-4 p-3 sm:grid-cols-2 sm:p-5 xl:grid-cols-3"
          >
            {displayedSubjects.map((subject) => (
              <button
                key={subject.name}
                type="button"
                onClick={() => onNavigate("Modules", subject)}
                className="group flex h-full min-h-[325px] flex-col overflow-hidden rounded-xl border border-stone-200 bg-white text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:border-school-red/30 hover:shadow-xl"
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
                        ? "Course completed"
                        : "Grade 11 STEM"}
                    </span>

                    <span className="text-sm font-semibold text-school-red">
                      {courseTab === "completed" ? "Review →" : "Continue →"}
                    </span>
                  </div>
                </div>
              </button>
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

            <div className="mt-3 grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold text-stone-400">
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
                    className={`relative grid h-7 place-items-center rounded-md text-[11px] transition-colors duration-200 ${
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

          {/* Tasks */}
          <article className="rounded-xl border border-stone-200 bg-stone-50 shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-4 py-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                  To-do
                </p>
                <h2 className="mt-1 text-lg font-semibold text-stone-900">
                  Deadlines
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous deadline date"
                  disabled={deadlineIndex === 0}
                  onClick={() =>
                    setDeadlineIndex((current) => Math.max(0, current - 1))
                  }
                  className="grid h-8 w-8 place-items-center rounded-lg border border-stone-200 text-school-red hover:bg-red-50 disabled:text-stone-300 disabled:hover:bg-transparent"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-14 text-center text-sm font-semibold text-stone-800">
                  {deadlineGroups[deadlineIndex].date}
                </span>
                <button
                  type="button"
                  aria-label="Next deadline date"
                  disabled={deadlineIndex === deadlineGroups.length - 1}
                  onClick={() =>
                    setDeadlineIndex((current) =>
                      Math.min(deadlineGroups.length - 1, current + 1),
                    )
                  }
                  className="grid h-8 w-8 place-items-center rounded-lg bg-school-red text-white hover:bg-school-red-dark disabled:bg-stone-200 disabled:text-stone-400"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="max-h-52 divide-y divide-stone-100 overflow-y-auto">
              {deadlineGroups[deadlineIndex].tasks.map((deadline) => (
                <button
                  key={deadline.title}
                  type="button"
                  onClick={() =>
                    onNavigate(
                      "Modules",
                      enrolledSubjects.find(
                        (subject) => subject.code === deadline.code,
                      ),
                      "Assignments",
                    )
                  }
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-200 hover:bg-amber-100"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-stone-800">
                      {deadline.title}
                    </span>

                    <span className="mt-1 block text-xs text-stone-500 group-hover:text-red-100">
                      {deadline.type}
                    </span>
                  </span>
                  <span className="grid h-8 min-w-8 shrink-0 place-items-center rounded-full bg-school-red px-2 text-sm font-bold text-white shadow-sm">
                    {deadline.count}
                  </span>
                </button>
              ))}
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
