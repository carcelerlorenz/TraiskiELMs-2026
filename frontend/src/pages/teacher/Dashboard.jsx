import { useMemo, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Megaphone,
  Send,
  UsersRound,
  X,
} from "lucide-react";
import { useTeacherData } from "../../contexts/teacherData";
import useRememberedState from "../../hooks/useRememberedState";
import TeacherTodo from "./TeacherTodo";
import MiniCalendar from "../../components/MiniCalendar";
import { savedUserFirstName } from "../../utils/savedUser";
import useCurrentTime from "../../hooks/useCurrentTime";
import {
  formatSchoolDate,
  getGreeting,
  getSchoolDateParts,
  parsePortalDate,
} from "../../utils/dateTime";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import DashboardSlides from "../../components/DashboardSlides";
import { openAssignmentsOn } from "../../utils/teacherNav";
import { plural } from "../../utils/plural";

const statusStyle = {
  Ungraded: "bg-red-50 text-school-red",
  Graded: "bg-emerald-50 text-emerald-700",
  Late: "bg-amber-100 text-amber-800",
  Resubmitted: "bg-violet-50 text-violet-700",
};

function TeacherDashboard({ onNavigate, onOpenClass, onOpenCalendar }) {
  const {
    teacherDashboardStats,
    teacherSubjects,
    teacherSubmissions,
    getTeacherScheduleForDate,
    getClassAssignments,
    actions,
    profile,
  } = useTeacherData();
  const currentTime = useCurrentTime(1_000);
  const schoolDate = getSchoolDateParts(currentTime);
  const todaysSchedule = getTeacherScheduleForDate(currentTime);
  const submissionsRef = useRef(null);
  const todoRef = useRef(null);
  const [todoGroup, setTodoGroup] = useState(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [announcementOpen, setAnnouncementOpen] = useState(false);
  const [audienceSubject, setAudienceSubject] = useState("all");
  const [audienceSection, setAudienceSection] = useState("all");
  const [message, setMessage] = useState("");
  const [posted, setPosted] = useState(false);
  const [postError, setPostError] = useState("");
  const [confirmingAnnouncement, setConfirmingAnnouncement] = useState(false);
  const [filters, setFilters] = useRememberedState("dashboard.submissions", {
    subject: "All",
    section: "All",
    sort: "Latest",
    status: "All",
  });

  const audience = teacherSubjects.find(
    (subject) => String(subject.id) === audienceSubject,
  );
  const sections =
    filters.subject === "All"
      ? [
          ...new Set(
            teacherSubjects.flatMap((subject) =>
              subject.sections.map((section) => section.name),
            ),
          ),
        ]
      : (teacherSubjects
          .find((subject) => subject.name === filters.subject)
          ?.sections.map((section) => section.name) ?? []);
  const filtered = useMemo(
    () =>
      teacherSubmissions
        .filter(
          (item) =>
            (filters.subject === "All" || item.subject === filters.subject) &&
            (filters.section === "All" || item.section === filters.section) &&
            (filters.status === "All" || item.status === filters.status),
        )
        .sort((a, b) =>
          filters.sort === "Latest"
            ? b.timestamp - a.timestamp
            : a.timestamp - b.timestamp,
        ),
    [filters, teacherSubmissions],
  );
  const setFilter = (key, value) =>
    setFilters((current) => ({
      ...current,
      [key]: value,
      ...(key === "subject" ? { section: "All" } : {}),
    }));
  const focusSubmissions = () =>
    submissionsRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  const postAnnouncement = () => {
    if (!message.trim()) return;
    setConfirmingAnnouncement(true);
  };
  const confirmAnnouncement = async () => {
    const targetSections = audience
      ? audience.sections.filter(
          (section) => audienceSection === "all" || String(section.id) === audienceSection,
        )
      : teacherSubjects.flatMap((subject) => subject.sections);
    try {
      await actions.postAnnouncement(targetSections, "Class announcement", message.trim());
      setMessage("");
      setPostError("");
      setPosted(true);
      setConfirmingAnnouncement(false);
      window.setTimeout(() => setPosted(false), 3000);
    } catch (error) {
      setPosted(false);
      setPostError(error.message);
      setConfirmingAnnouncement(false);
    }
  };
  const announcementAudience = audience
    ? audienceSection === "all"
      ? `all ${audience.name} sections`
      : audience.sections.find((section) => section.id === audienceSection)?.name ?? audience.name
    : "all your classes";
  // Assignment deadlines, shown as dots on the calendar.
  const dueDates = useMemo(
    () =>
      new Set(
        teacherSubjects.flatMap((subject) =>
          subject.sections.flatMap((section) =>
            getClassAssignments(subject, section)
              .map((assignment) => parsePortalDate(assignment.due))
              .filter(Boolean)
              .map((date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`),
          ),
        ),
      ),
    [getClassAssignments, teacherSubjects],
  );
  const assignmentSummary = useMemo(() => {
    const assignments = teacherSubjects.flatMap((subject) =>
      subject.sections.flatMap((section) =>
        getClassAssignments(subject, section).map((assignment) => ({
          ...assignment,
          subjectId: subject.id,
          sectionId: section.id,
        })),
      ),
    );
    const remainingToGrade = (assignment) => assignment.ungraded;
    const bySubject = Object.fromEntries(
      teacherSubjects.map((subject) => {
        const subjectAssignments = assignments.filter(
          (assignment) => assignment.subjectId === subject.id,
        );
        return [
          subject.id,
          subjectAssignments.reduce(
            (total, assignment) => total + remainingToGrade(assignment),
            0,
          ),
        ];
      }),
    );
    const totalSlots = assignments.reduce(
      (total, assignment) => total + assignment.submissions.length,
      0,
    );
    const submitted = assignments.reduce(
      (total, assignment) => total + assignment.submitted,
      0,
    );
    const datedAssignments = assignments
      .map((assignment) => ({
        assignment,
        dueDate: parsePortalDate(assignment.due),
      }))
      .filter((item) => item.dueDate)
      .sort((a, b) => a.dueDate - b.dueDate);
    return {
      toGrade: Object.values(bySubject).reduce(
        (total, count) => total + count,
        0,
      ),
      bySubject,
      missing: assignments.reduce(
        (total, assignment) => total + assignment.missing,
        0,
      ),
      late: assignments.reduce(
        (total, assignment) => total + assignment.late,
        0,
      ),
      nextDue: datedAssignments[0]?.assignment,
      submissionRate: totalSlots
        ? Math.round((submitted / totalSlots) * 100)
        : 0,
    };
  }, [getClassAssignments, teacherSubjects]);
  const currentMinutes = schoolDate.hour * 60 + schoolDate.minute;
  const nextClass = todaysSchedule.find((item) => {
    const match = item.time.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return false;
    let hour = Number(match[1]) % 12;
    if (match[3].toUpperCase() === "PM") hour += 12;
    return hour * 60 + Number(match[2]) >= currentMinutes;
  });
  const stats = [
    [teacherDashboardStats.activeClasses, "Active Classes", BookOpen],
    [teacherDashboardStats.totalStudents, "Total Students", UsersRound],
    [assignmentSummary.toGrade, "To Grade", ClipboardCheck],
    [
      `${assignmentSummary.submissionRate}%`,
      "Submission Rate",
      CheckCircle2,
    ],
  ];
  const statAction = (label) => {
    setScheduleOpen(false);
    if (label === "Active Classes") onNavigate("Classes");
    if (label === "Total Students") onNavigate("Students");
    // Straight to the work waiting for a grade.
    if (label === "To Grade") {
      openAssignmentsOn("to-grade");
      onNavigate("Assignments");
    }
    if (label === "Submission Rate") focusSubmissions();
  };

  return (
    <div className="space-y-5">
      {/* Welcome, then the school's events and news (Dashboard Slides) */}
      <DashboardSlides
        welcome={
          <section className="relative overflow-hidden rounded-2xl bg-school-red text-white shadow-lg">
            <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-school-gold/20" />
            <div className="relative flex flex-col justify-between gap-5 px-4 py-5 sm:px-8 sm:py-7 md:flex-row md:items-center">
              <div>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-100">
                  Teacher Portal
                </span>
                <h1 className="mt-4 text-2xl font-bold sm:text-4xl">
                  {getGreeting(currentTime)}, {profile?.firstName || savedUserFirstName() || "Teacher"}!
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-red-100">
                  Manage your classes, review student work, and keep your learners
                  on track.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setScheduleOpen((value) => !value);
                }}
                className="flex w-full items-center justify-between gap-4 rounded-xl border border-white/20 bg-white/10 px-5 py-4 text-left backdrop-blur-sm transition hover:bg-white/15 sm:min-w-56 md:w-auto"
              >
                <span>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-amber-100">
                    Today&apos;s classes
                  </span>
                  <span className="mt-1 block text-2xl font-bold">
                    {todaysSchedule.length}
                  </span>
                  <span className="block text-xs text-red-100">
                    {nextClass
                      ? `Next: ${nextClass.section} • ${nextClass.time}`
                      : "No more classes scheduled today"}
                  </span>
                </span>
                <ChevronDown
                  className={`h-5 w-5 transition ${scheduleOpen ? "rotate-180" : ""}`}
                />
              </button>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-1.5 bg-school-gold" />
          </section>
        }
      />

      {scheduleOpen && (
        <section className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                Today&apos;s schedule
              </p>
              <p className="mt-1 text-xs text-stone-500">
                {formatSchoolDate(currentTime, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setScheduleOpen(false)}
              className="grid h-8 w-8 place-items-center rounded-lg text-stone-500 hover:bg-stone-100"
              aria-label="Close schedule"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 divide-y divide-stone-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {todaysSchedule.map((item) => (
              <button
                key={item.time}
                type="button"
                onClick={() => onNavigate("Classes")}
                className="flex items-center gap-4 px-5 py-4 text-left hover:bg-amber-50"
              >
                <span className="grid h-11 min-w-20 place-items-center rounded-xl bg-red-50 px-2 text-xs font-semibold text-school-red">
                  {item.time}
                </span>
                <span className="min-w-0">
                  <b className="block truncate text-sm text-stone-900">
                    {item.subject}
                  </b>
                  <span className="text-xs text-stone-500">{item.section}</span>
                </span>
                <ChevronRight className="ml-auto h-4 w-4 text-stone-300" />
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([value, label, Icon]) => (
          <button
            key={label}
            type="button"
            onClick={() => statAction(label)}
            className="group rounded-2xl border border-stone-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-school-red/40 hover:bg-amber-50 hover:shadow-md"
          >
            <div className="flex items-center gap-4">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-amber-50 text-school-red">
                <Icon className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-2xl text-stone-900">{value}</b>
                <span className="text-sm text-stone-500">{label}</span>
              </span>
              <ChevronRight className="h-4 w-4 text-stone-300 group-hover:text-school-red" />
            </div>
          </button>
        ))}
      </section>

      <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
        <article className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4 sm:px-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                Teaching
              </p>
              <h2 className="mt-1 text-xl font-semibold text-stone-900">
                My Classes
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("Classes")}
              className="text-sm font-semibold text-school-red hover:underline"
            >
              View all classes →
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
            {teacherSubjects.map((subject) => (
              <button
                key={subject.id}
                type="button"
                onClick={() => onNavigate("Classes")}
                className="group overflow-hidden rounded-xl border border-stone-200 bg-white text-left transition hover:-translate-y-0.5 hover:border-school-red/40 hover:shadow-lg"
              >
                <div className="relative h-32 overflow-hidden">
                  <img
                    src={subject.image}
                    alt=""
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4">
                    <p className="text-base font-semibold text-white">
                      {subject.name}
                    </p>
                    <p className="mt-1 text-xs font-bold text-white/80">
                      {plural(subject.sections.length, "section")} • {plural(subject.studentCount, "student")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-xs font-bold text-stone-600">
                    Open class details
                  </span>
                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-school-red">
                    {assignmentSummary.bySubject[subject.id] ?? 0} to grade
                  </span>
                </div>
              </button>
            ))}
          </div>
        </article>
          <SubmissionsPanel
            ref={submissionsRef}
            filtered={filtered}
            filters={filters}
            sections={sections}
            setFilter={setFilter}
            onNavigate={onNavigate}
          />
        </div>

        <aside className="space-y-4">
          <MiniCalendar markedDates={dueDates} onOpenDay={onOpenCalendar} />
          <TeacherTodo
            ref={todoRef}
            now={currentTime.getTime()}
            onOpenClass={onOpenClass}
            openGroup={todoGroup}
            onOpenGroupChange={setTodoGroup}
          />
          <article className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-school-red">
                <Megaphone className="h-5 w-5" />
                <b className="text-xs uppercase tracking-wider">
                  Quick announcement
                </b>
              </span>
              {announcementOpen && (
                <button
                  type="button"
                  onClick={() => setAnnouncementOpen(false)}
                >
                  <X className="h-4 w-4 text-stone-500" />
                </button>
              )}
            </div>
            {posted && (
              <FeedbackBanner className="mt-3" onDismiss={() => setPosted(false)}>
                Announcement posted successfully.
              </FeedbackBanner>
            )}
            {postError && (
              <FeedbackBanner type="error" className="mt-3" onDismiss={() => setPostError("")}>
                {postError}
              </FeedbackBanner>
            )}
            {!announcementOpen ? (
              <>
                <p className="mt-3 text-sm leading-6 text-stone-600">
                  Post a class reminder, schedule change, or learning update for
                  your students.
                </p>
                <button
                  type="button"
                  onClick={() => setAnnouncementOpen(true)}
                  className="mt-3 text-sm font-semibold text-school-red hover:underline"
                >
                  Create announcement →
                </button>
              </>
            ) : (
              <div className="mt-3 space-y-2">
                <select
                  value={audienceSubject}
                  onChange={(event) => {
                    setAudienceSubject(event.target.value);
                    setAudienceSection("all");
                  }}
                  className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700"
                >
                  <option value="all">All my classes</option>
                  {teacherSubjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
                {audience && (
                  <select
                    value={audienceSection}
                    onChange={(event) => setAudienceSection(event.target.value)}
                    className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700"
                  >
                    <option value="all">All {audience.name} sections</option>
                    {audience.sections.map((section) => (
                      <option key={section.id} value={section.id}>
                        {section.name} only
                      </option>
                    ))}
                  </select>
                )}
                <textarea maxLength={2000}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  rows="3"
                  placeholder="Write your announcement..."
                  className="w-full resize-none rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm text-stone-800 outline-none focus:border-school-red"
                />
                <button
                  type="button"
                  disabled={!message.trim()}
                  onClick={postAnnouncement}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-school-red px-3 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark disabled:bg-stone-300"
                >
                  <Send className="h-4 w-4" />
                  Post announcement
                </button>
              </div>
            )}
          </article>
        </aside>
      </section>
      <ConfirmDialog
        open={confirmingAnnouncement}
        title="Post this announcement?"
        message={`Your message will be published to ${announcementAudience}. Review the audience and message before continuing.`}
        confirmLabel="Post announcement"
        processingLabel="Posting..."
        variant="warning"
        onCancel={() => setConfirmingAnnouncement(false)}
        onConfirm={confirmAnnouncement}
      />
    </div>
  );
}

function SubmissionsPanel({
  ref,
  filtered,
  filters,
  sections,
  setFilter,
  onNavigate,
}) {
  const { teacherSubjects } = useTeacherData();
  const options = [
    ["subject", ["All", ...teacherSubjects.map((item) => item.name)]],
    ["section", ["All", ...sections]],
    ["sort", ["Latest", "Oldest"]],
    ["status", ["All", "Ungraded", "Graded", "Late", "Resubmitted"]],
  ];
  return (
    <article
      ref={ref}
      className="scroll-mt-24 rounded-2xl border border-stone-200 bg-white shadow-sm"
    >
      <div className="border-b border-stone-100 px-4 py-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
          Review queue
        </p>
        <h2 className="mt-1 text-lg font-semibold text-stone-900">
          Recent Submissions
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {options.map(([key, values]) => (
            <select
              key={key}
              value={filters[key]}
              onChange={(event) => setFilter(key, event.target.value)}
              aria-label={`Filter by ${key}`}
              className="min-w-0 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-2 text-sm font-semibold text-stone-700"
            >
              {values.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          ))}
        </div>
      </div>
      <div className="max-h-[30rem] divide-y divide-stone-100 overflow-y-auto">
        {filtered.length ? (
          filtered.slice(0, 5).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate("Assignments")}
              className="flex w-full gap-3 px-4 py-3.5 text-left hover:bg-amber-50"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-school-red text-sm font-semibold text-white">
                {item.student
                  .split(" ")
                  .map((part) => part[0])
                  .join("")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex justify-between gap-2">
                  <b className="truncate text-base text-stone-900">
                    {item.student}
                  </b>
                  <span
                    className={`shrink-0 self-start rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle[item.status]}`}
                  >
                    {item.status}
                  </span>
                </span>
                <span className="block truncate text-sm font-medium text-stone-700">
                  {item.activity}
                </span>
                <span className="block truncate text-sm text-stone-500">
                  {item.subject} • {item.section}
                </span>
                <span className="mt-1 flex items-center gap-1.5 text-sm text-stone-500">
                  <Clock3 className="h-4 w-4" />
                  {item.submittedAt}
                </span>
              </span>
            </button>
          ))
        ) : (
          <p className="px-4 py-8 text-center text-sm text-stone-500">
            No submissions match these filters.
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onNavigate("Assignments")}
        className="w-full border-t border-stone-100 px-4 py-3 text-left text-sm font-semibold text-school-red hover:bg-amber-50"
      >
        View all submissions →
      </button>
    </article>
  );
}

export default TeacherDashboard;
