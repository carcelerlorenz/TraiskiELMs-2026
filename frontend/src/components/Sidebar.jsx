import { useState } from "react";
import {
  LayoutDashboard,
  BookOpen,
  Mail,
  UsersRound,
  LogOut,
  CircleHelp,
  ClipboardList,
  Presentation,
  Users,
  CalendarDays,
  TableProperties,
  Target,
  UserCog,
  School,
  FileSearch,
  Megaphone,
  Settings2,
  GalleryHorizontal,
  ShieldAlert,
  ScrollText,
  X,
} from "lucide-react";
import schoollogo from "../../PHOTO/optimized/logo.webp";
import { useOptionalStudentData } from "../contexts/studentData";
import { savedUserIsOwner } from "../utils/savedUser";

const navigation = [
  ["Dashboard", LayoutDashboard],
  ["Subjects", BookOpen],
  ["Messages", Mail],
  ["Peer Learning", UsersRound],
];

// The teacher's pages in groups, like the admin's.
const teacherNavigation = [
  ["Dashboard", LayoutDashboard],
  ["Classes", Presentation, "Teaching"],
  ["Modules", BookOpen, "Teaching"],
  ["Assignments", ClipboardList, "Teaching"],
  ["Gradebook", TableProperties, "Teaching"],
  ["Students", Users, "Learners"],
  ["Mastery", Target, "Learners"],
  ["Calendar", CalendarDays, "Schedule and messages"],
  ["Messages", Mail, "Schedule and messages"],
  ["Peer Learning", UsersRound, "Schedule and messages"],
];

// The admin's pages in groups, so it is clear what belongs together.
const adminNavigation = [
  ["Dashboard", LayoutDashboard],
  ["User Management", UserCog, "People and classes"],
  ["Classes & Subjects", School, "People and classes"],
  ["Content Monitoring", FileSearch, "Learning content"],
  ["Announcements", Megaphone, "Learning content"],
  ["Dashboard Slides", GalleryHorizontal, "Learning content"],
  ["Peer Moderation", ShieldAlert, "Learning content"],
  ["Help & Support", CircleHelp, "Support and records"],
  ["Reports & Logs", ScrollText, "Support and records"],
  // System Owner only (the server refuses everyone else too).
  ["System Settings", Settings2, "Support and records", "owner"],
];

function Sidebar({
  activePage,
  isOpen,
  onClose,
  onNavigate,
  onLogout,
  role = "student",
  // New activity per menu item: a number (shown as a count, "9+" above 9)
  // or true (shown as a dot). E.g. { Messages: 3, "Peer Learning": true }.
  badges = {},
}) {
  const enrolledSubjects = useOptionalStudentData()?.enrolledSubjects ?? [];
  const menuItems =
    role === "admin"
      ? adminNavigation.filter((item) => item[3] !== "owner" || savedUserIsOwner())
      : role === "teacher"
        ? teacherNavigation
        : navigation;
  const [subjectsOpen, setSubjectsOpen] = useState(false);

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-stone-900/35 lg:hidden"
          onClick={onClose}
          aria-label="Close navigation"
        />
      )}

      <aside
        className={`portal-sidebar-shell fixed bottom-0 left-0 top-14 z-40 flex w-[min(15rem,88vw)] flex-col border-r border-stone-200 bg-[#fffaf2] transition-transform md:top-16 lg:top-20 lg:w-64 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        {/* School Logo */}
        <div className="portal-sidebar-brand flex shrink-0 items-center gap-2 px-3 py-2 lg:flex-col lg:gap-0 lg:px-4 lg:pb-3 lg:pt-3">
          <div className="portal-sidebar-logo grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full md:h-16 md:w-16 lg:h-44 lg:w-44">
            <img
              src={schoollogo}
              alt="San Rafael Technological and Vocational High School logo"
              className="h-full w-full scale-150 object-contain"
            />
          </div>
          <p className="min-w-0 flex-1 text-sm font-bold tracking-[0.2em] text-school-red lg:-mt-1 lg:flex-none lg:text-base lg:tracking-[0.24em]">
            SRTVHS
          </p>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-lg text-stone-500 transition hover:bg-stone-100 hover:text-school-red lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav
          className={`portal-sidebar-nav min-h-0 flex-1 space-y-1.5 px-3 pb-4 pt-2 ${
            role !== "student"
              ? "portal-sidebar-scroll overflow-x-hidden overflow-y-auto"
              : "overflow-visible"
          }`}
        >
          {menuItems.map(([label, Icon, group], index) => {
            const hasCourseFlyout = label === "Subjects";
            const startsGroup = group && group !== menuItems[index - 1]?.[2];
            const badge = badges[label];
            const count = typeof badge === "number" ? badge : 0;
            const badgeLabel = count
              ? `${count} unread ${count === 1 ? "message" : "messages"}`
              : badge === true
                ? "new activity"
                : "";
            const active = activePage === label;

            return (
              <div
                key={label}
                className={hasCourseFlyout ? "group/subjects relative" : ""}
              >
                {startsGroup && (
                  <p className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-stone-400">
                    {group}
                  </p>
                )}
                <button
                  type="button"
                  onClick={
                    hasCourseFlyout
                      ? () => setSubjectsOpen((current) => !current)
                      : () => onNavigate(label)
                  }
                  aria-label={badgeLabel ? `${label}, ${badgeLabel}` : undefined}
                  aria-haspopup={hasCourseFlyout ? "menu" : undefined}
                  aria-expanded={hasCourseFlyout ? subjectsOpen : undefined}
                  className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition-all duration-200 ${
                    activePage === label
                      ? "bg-school-red text-white shadow-sm"
                      : "text-stone-600 hover:bg-school-gold/10 hover:text-school-red"
                  }`}
                >
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-base transition ${
                      activePage === label
                        ? "bg-white/15 text-white"
                        : "bg-amber-50 text-school-red group-hover:bg-school-gold/20"
                    }`}
                    aria-hidden="true"
                  >
                    <Icon className="h-5 w-5" />
                  </span>

                  <span>{label}</span>
                  {count > 0 && (
                    <span
                      aria-hidden="true"
                      className={`ml-auto min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-bold ${active ? "bg-white text-school-red" : "bg-school-red text-white"}`}
                    >
                      {count > 9 ? "9+" : count}
                    </span>
                  )}
                  {badge === true && (
                    <span
                      aria-hidden="true"
                      className={`ml-auto h-2.5 w-2.5 rounded-full ${active ? "bg-white" : "bg-school-red ring-2 ring-white"}`}
                    />
                  )}
                </button>

                {hasCourseFlyout && (
                  <div className="pointer-events-none invisible absolute left-full top-0 z-50 hidden w-96 translate-x-2 rounded-2xl border border-stone-200 bg-white p-3 opacity-0 shadow-2xl transition duration-200 group-hover/subjects:pointer-events-auto group-hover/subjects:visible group-hover/subjects:translate-x-0 group-hover/subjects:opacity-100 group-focus-within/subjects:pointer-events-auto group-focus-within/subjects:visible group-focus-within/subjects:translate-x-0 group-focus-within/subjects:opacity-100 min-[1801px]:block">
                    <div className="border-b border-stone-100 px-2 pb-3 pt-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                        Enrolled
                      </p>
                      <p className="mt-1 text-sm font-normal text-stone-500">
                        {enrolledSubjects.length} {enrolledSubjects.length === 1 ? "subject" : "subjects"}
                      </p>
                    </div>

                    <div className="mt-2 max-h-[430px] space-y-1 overflow-y-auto">
                      {enrolledSubjects.map((subject) => (
                        <button
                          key={subject.name}
                          type="button"
                          onClick={() => onNavigate("Modules", subject)}
                          className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-amber-50 focus:bg-amber-50 focus:outline-none"
                        >
                          <img
                            src={subject.image}
                            alt=""
                            className="h-12 w-16 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-stone-800">
                              {subject.name}
                            </p>
                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200">
                                <div
                                  className="h-full rounded-full bg-school-gold"
                                  style={{ width: `${subject.progress}%` }}
                                />
                              </div>
                              <span className="text-xs font-semibold text-school-red">
                                {subject.progress}%
                              </span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {hasCourseFlyout && subjectsOpen && (
                  <div className="mt-1 space-y-1 rounded-xl border border-stone-200 bg-[#fffaf2] p-2 shadow-sm min-[1801px]:hidden">
                    <div className="px-2 pb-1 pt-0.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                        Enrolled subjects
                      </p>
                    </div>
                    {enrolledSubjects.map((subject) => (
                      <button
                        key={subject.name}
                        type="button"
                        onClick={() => {
                          setSubjectsOpen(false);
                          onNavigate("Modules", subject);
                          onClose();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg p-2 text-left transition hover:bg-amber-50 focus:bg-amber-50 focus:outline-none"
                      >
                        <img
                          src={subject.image}
                          alt=""
                          className="h-9 w-12 shrink-0 rounded-md object-cover"
                        />
                        <span className="min-w-0 flex-1 truncate text-xs font-semibold text-stone-800">
                          {subject.name}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="portal-sidebar-footer shrink-0 border-t border-stone-100 p-3">
          {role !== "admin" && (
            <button
              type="button"
              onClick={() => onNavigate("Help & Support")}
              className="mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-stone-500 transition hover:bg-amber-50 hover:text-school-red"
            >
              <span
                className="grid h-9 w-9 place-items-center rounded-lg bg-stone-100 text-base"
                aria-hidden="true"
              >
                <CircleHelp className="h-5 w-5" />
              </span>
              <span>Help & Support</span>
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-stone-500 transition hover:bg-red-50 hover:text-school-red"
          >
            <span
              className="grid h-9 w-9 place-items-center rounded-lg bg-stone-100 text-base"
              aria-hidden="true"
            >
              <LogOut className="h-5 w-5" />
            </span>

            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
