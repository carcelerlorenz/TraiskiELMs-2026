import { useRef, useState } from "react";
import {
  LayoutDashboard,
  BookOpen,
  Inbox,
  Mail,
  UsersRound,
  CircleHelp,
  ClipboardList,
  Presentation,
  Users,
  CalendarDays,
  CalendarRange,
  CalendarClock,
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
  Archive,
  BarChart3,
  UserX,
  X,
} from "lucide-react";
import schoollogo from "../../PHOTO/optimized/logo.webp";
import { useOptionalStudentData } from "../contexts/studentData";
import { savedUserIsOwner } from "../utils/savedUser";
import SubjectsFlyout from "./SubjectsFlyout";

const navigation = [
  ["Dashboard", LayoutDashboard],
  ["Subjects", BookOpen],
  ["My Schedule", CalendarClock],
  ["Messages", Mail],
  ["Peer Learning", UsersRound],
  ["School Mail", Inbox],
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
  ["My Schedule", CalendarClock, "Schedule and messages"],
  ["Calendar", CalendarDays, "Schedule and messages"],
  ["Messages", Mail, "Schedule and messages"],
  ["Peer Learning", UsersRound, "Schedule and messages"],
  ["School Mail", Inbox, "Schedule and messages"],
];

// The admin's pages in groups, so it is clear what belongs together.
const adminNavigation = [
  ["Dashboard", LayoutDashboard],
  ["User Management", UserCog, "People and classes"],
  ["Classes & Subjects", School, "People and classes"],
  ["Grading Periods", CalendarRange, "People and classes"],
  ["Content Monitoring", FileSearch, "Learning content"],
  ["Announcements", Megaphone, "Learning content"],
  ["Dashboard Slides", GalleryHorizontal, "Learning content"],
  ["Peer Moderation", ShieldAlert, "Learning content"],
  ["Help & Support", CircleHelp, "Support and records"],
  ["Reports", BarChart3, "Support and records"],
  ["School Mail", Inbox, "Support and records"],
  // System Owner only (the server refuses everyone else too).
  ["System Settings", Settings2, "Support and records", "owner"],
  // Nothing is deleted: archived sections, classes, subjects and accounts wait here to be restored.
  ["Audit Logs", ScrollText, "Records"],
  ["Archived Classes & Subjects", Archive, "Records"],
  ["Archived Accounts", UserX, "Records"],
];

function Sidebar({
  activePage,
  isOpen,
  onClose,
  onNavigate,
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
  // The Subjects pop-out (students): opens while the pointer is on the item or
  // the pop-out and closes 200 ms after it leaves; opens on keyboard focus,
  // Enter, Space or Down (which also moves into the list). A click or tap on
  // Subjects opens the Subjects page instead.
  const subjectsRef = useRef(null);
  const closeTimer = useRef(null);
  const skipFocusOpen = useRef(false);
  const [flyout, setFlyout] = useState(null);
  const cancelClose = () => clearTimeout(closeTimer.current);
  const openSubjects = (focusFirst = false) => {
    cancelClose();
    setFlyout((current) => (current && !focusFirst ? current : { focusRequest: (current?.focusRequest ?? 0) + (focusFirst ? 1 : 0) }));
  };
  const closeSubjectsSoon = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setFlyout(null), 200);
  };
  const closeSubjects = (refocus = false) => {
    cancelClose();
    setFlyout(null);
    if (!refocus) return;
    skipFocusOpen.current = true;
    subjectsRef.current?.focus();
    skipFocusOpen.current = false;
  };
  const canHover = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const subjectsHandlers = {
    ref: subjectsRef,
    onMouseEnter: () => canHover() && openSubjects(),
    onMouseLeave: closeSubjectsSoon,
    onFocus: (event) => {
      if (!skipFocusOpen.current && event.currentTarget.matches(":focus-visible")) openSubjects();
    },
    onBlur: (event) => {
      if (event.relatedTarget && !document.getElementById("subjects-flyout")?.contains(event.relatedTarget)) closeSubjects();
    },
    onKeyDown: (event) => {
      if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") {
        event.preventDefault();
        openSubjects(true);
      } else if (event.key === "Escape" || event.key === "Tab") {
        closeSubjects();
      }
    },
  };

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
          className="portal-sidebar-nav portal-sidebar-scroll min-h-0 flex-1 space-y-1.5 overflow-x-hidden overflow-y-auto px-3 pb-4 pt-2"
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
            // Subjects is the student's subject pages (Modules), nothing else.
            const active = activePage === label || (hasCourseFlyout && activePage === "Modules");

            return (
              <div key={label}>
                {startsGroup && (
                  <p className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-stone-400">
                    {group}
                  </p>
                )}
                <button
                  type="button"
                  {...(hasCourseFlyout ? subjectsHandlers : {})}
                  onClick={() => {
                    if (hasCourseFlyout) {
                      closeSubjects();
                      onNavigate("Modules");
                      onClose();
                    } else {
                      onNavigate(label);
                    }
                  }}
                  aria-label={badgeLabel ? `${label}, ${badgeLabel}` : undefined}
                  aria-haspopup={hasCourseFlyout ? "menu" : undefined}
                  aria-expanded={hasCourseFlyout ? Boolean(flyout) : undefined}
                  aria-controls={hasCourseFlyout && flyout ? "subjects-flyout" : undefined}
                  aria-current={active ? "page" : undefined}
                  className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition-all duration-200 ${
                    active
                      ? "bg-school-red text-white shadow-sm"
                      : "text-stone-600 hover:bg-school-gold/10 hover:text-school-red"
                  }`}
                >
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-base transition ${
                      active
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

                {hasCourseFlyout && flyout && (
                  <SubjectsFlyout
                    anchorRef={subjectsRef}
                    subjects={enrolledSubjects}
                    focusRequest={flyout.focusRequest}
                    onPointerEnter={cancelClose}
                    onPointerLeave={closeSubjectsSoon}
                    onClose={closeSubjects}
                    onChoose={(subject) => {
                      closeSubjects();
                      onNavigate("Modules", subject);
                      onClose();
                    }}
                  />
                )}
              </div>
            );
          })}
        </nav>

        {/* Admins have Help & Support in their menu. Log out is in the profile menu. */}
        {role !== "admin" && (
          <div className="portal-sidebar-footer shrink-0 border-t border-stone-100 p-3">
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
          </div>
        )}
      </aside>
    </>
  );
}

export default Sidebar;
