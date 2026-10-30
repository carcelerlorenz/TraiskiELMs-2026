import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Bell,
  Inbox,
  KeyRound,
  CheckCheck,
  ChevronDown,
  CircleHelp,
  LogOut,
  Smartphone,
  Moon,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import useCurrentTime from "../hooks/useCurrentTime";
import ChangePasswordDialog from "./ChangePasswordDialog";
import AuthenticatorSetup from "./AuthenticatorSetup";
import ProfileGmail from "./ProfileGmail";
import { formatDateTime, formatRelativeTime } from "../utils/dateTime";
import { savedUserIsOwner, savedUserName } from "../utils/savedUser";

function Header({
  onMenuClick,
  // Something new in Messages or Peer Learning: a dot on the phone menu button.
  menuHasNew = false,
  onNavigate,
  onOpenNotification,
  darkMode,
  onToggleDarkMode,
  onLogout,
  role = "student",
  avatar,
  notifications,
  setNotifications,
  onArchiveNotification,
  // School Mail lives beside the bell: the newest few messages, the unread
  // count for the badge, and what to do when one is opened.
  schoolMail = [],
  unreadSchoolMail = 0,
  onOpenSchoolMail,
  onMarkAllSchoolMailRead,
  identity,
}) {
  const isTeacher = role === "teacher";
  const isAdmin = role === "admin";
  // `identity` is the signed-in account once App has loaded it from the
  // backend; until then, the name saved at login.
  const roleLabel = isAdmin ? "Administrator" : isTeacher ? "Teacher" : "Student";
  const displayName = identity?.name || savedUserName() || roleLabel;
  const adminLabel = savedUserIsOwner() ? "System Owner" : "Portal Administration";
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name[0])
    .join("")
    .toUpperCase();
  const displayAvatar = isAdmin ? "" : avatar;
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mailOpen, setMailOpen] = useState(false);
  const currentTime = useCurrentTime();
  const [isScrolled, setIsScrolled] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  // Admins: linking an authenticator app is optional (never asked at login).
  const [showAuthenticator, setShowAuthenticator] = useState(false);
  const [toast, setToast] = useState("");
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  const notificationsRef = useRef(null);
  const mailRef = useRef(null);
  const profileRef = useRef(null);
  const unreadCount = notifications.filter((item) => item.unread).length;

  useEffect(() => {
    const closeNotifications = (event) => {
      if (event.type === "keydown" && event.key !== "Escape") {
        return;
      }

      const inside = (ref) =>
        event.type === "mousedown" && ref.current?.contains(event.target);

      if (inside(notificationsRef) || inside(mailRef)) {
        return;
      }

      setNotificationsOpen(false);
      setMailOpen(false);
      if (!inside(profileRef)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", closeNotifications);
    document.addEventListener("keydown", closeNotifications);

    return () => {
      document.removeEventListener("mousedown", closeNotifications);
      document.removeEventListener("keydown", closeNotifications);
    };
  }, []);

  useEffect(() => {
    const updateHeader = () => setIsScrolled(window.scrollY > 12);

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });

    return () => window.removeEventListener("scroll", updateHeader);
  }, []);

  const markAllAsRead = () => {
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, unread: false })),
    );
  };

  // The X on a notification in the bell moves it to the Archive, the same as
  // the trash icon on the Notifications page; it is never deleted here.
  const dismissNotification = (id) => {
    onArchiveNotification?.(id);
  };

  const toggleNotifications = () => {
    setMailOpen(false);
    setNotificationsOpen((current) => !current);
  };

  const toggleMail = () => {
    setNotificationsOpen(false);
    setMailOpen((current) => !current);
  };

  const openMail = (mail) => {
    setMailOpen(false);
    onOpenSchoolMail?.(mail.id);
  };

  const openNotification = (notification) => {
    setNotifications((current) =>
      current.map((item) =>
        item.id === notification.id ? { ...item, unread: false } : item,
      ),
    );
    if (notification.category === "Announcement") return;
    setNotificationsOpen(false);
    onOpenNotification(notification);
  };

  return (
    <header
      className={`portal-header-shell fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b-4 px-2.5 transition-all duration-300 sm:px-4 md:h-16 lg:h-20 lg:px-8 ${
        isScrolled
          ? "border-school-gold/80 bg-white/75 shadow-lg backdrop-blur-xl backdrop-saturate-150"
          : "border-school-gold bg-white shadow-sm"
      }`}
    >
      {/* LEFT SIDE */}
      <div className="portal-header-left flex min-w-0 items-center gap-2 sm:gap-3">
        {/* Mobile Menu */}
        <button
          type="button"
          onClick={onMenuClick}
          className="portal-mobile-menu-button relative grid h-8 w-8 shrink-0 place-items-center rounded-lg text-base text-stone-600 hover:bg-amber-50 md:h-9 md:w-9 md:rounded-xl md:text-lg lg:hidden"
          aria-label={menuHasNew ? "Open navigation, new messages or Peer Learning activity" : "Open navigation"}
        >
          ☰
          {menuHasNew && (
            <span aria-hidden="true" className="absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full bg-school-red ring-2 ring-white" />
          )}
        </button>

        {/* School Name */}
        <div className="hidden min-w-0 leading-tight md:block">
          <p className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-school-red sm:block">
            TraiSki {isAdmin ? "Admin" : isTeacher ? "Teacher" : "Student"} Portal
          </p>

          <p className="mt-0.5 truncate text-xs font-semibold tracking-tight text-stone-900 sm:text-sm lg:text-base">
            San Rafael Technological and
          </p>

          <p className="truncate text-xs font-semibold tracking-tight text-stone-900 sm:text-sm lg:text-base">
            Vocational High School
          </p>
        </div>

        <p className="portal-compact-title min-w-0 truncate text-sm font-semibold text-stone-900 md:hidden">
          TraiSki {isAdmin ? "Admin" : isTeacher ? "Teacher" : "Student"} Portal
        </p>
      </div>

      {/* RIGHT SIDE */}
      <div className="portal-header-right flex shrink-0 items-center gap-2 sm:gap-3 lg:gap-4">
        {/* School Mail */}
        <div ref={mailRef} className="relative">
          <button
            type="button"
            onClick={toggleMail}
            className={`portal-header-icon-button relative grid h-9 w-9 place-items-center rounded-lg transition md:h-10 md:w-10 md:rounded-xl lg:h-12 lg:w-12 ${
              mailOpen
                ? "bg-amber-50 text-school-red"
                : "text-stone-600 hover:bg-amber-50 hover:text-school-red"
            }`}
            aria-label={`School Mail${unreadSchoolMail ? `, ${unreadSchoolMail} unread` : ""}`}
            aria-expanded={mailOpen}
            aria-haspopup="true"
          >
            <Inbox className="h-5 w-5 md:h-6 md:w-6 lg:h-7 lg:w-7" strokeWidth={2.2} />

            {unreadSchoolMail > 0 && (
              <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-school-red px-1 text-xs font-bold leading-none text-white shadow-md ring-2 ring-white lg:h-7 lg:min-w-7 lg:px-1.5 lg:text-sm lg:ring-[3px]">
                {unreadSchoolMail}
              </span>
            )}
          </button>

          {mailOpen && (
            <section className="portal-notification-popover fixed right-2 top-[3.75rem] z-50 w-[min(380px,calc(100vw-1rem))] sm:right-4 md:top-[4.25rem] lg:right-8 lg:top-[5.25rem] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
              <div className="portal-notification-header flex items-center justify-between border-b border-stone-100 px-4 py-3.5">
                <div>
                  <h2 className="text-base font-semibold text-stone-900">School Mail</h2>
                  <p className="portal-notification-subtitle mt-0.5 text-xs text-stone-500">
                    {unreadSchoolMail
                      ? `${unreadSchoolMail} unread message${unreadSchoolMail === 1 ? "" : "s"}`
                      : "You're all caught up"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onMarkAllSchoolMailRead?.()}
                  disabled={unreadSchoolMail === 0}
                  className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold text-school-red transition hover:bg-red-50 disabled:cursor-default disabled:text-stone-300 disabled:hover:bg-transparent"
                >
                  <CheckCheck className="h-4 w-4" />
                  Mark all read
                </button>
              </div>

              <div className="portal-notification-list max-h-[420px] divide-y divide-stone-100 overflow-y-auto">
                {schoolMail.length ? (
                  schoolMail.map((mailItem) => (
                    <article
                      key={mailItem.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => openMail(mailItem)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") openMail(mailItem);
                      }}
                      className={`portal-notification-item flex cursor-pointer gap-3 px-4 py-3.5 ${
                        mailItem.read ? "bg-white hover:bg-stone-50" : "bg-amber-50/70 hover:bg-amber-50"
                      }`}
                    >
                      <span
                        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                          mailItem.read ? "bg-stone-300" : "bg-school-red"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-stone-900">
                          {mailItem.subject}
                        </p>
                        <p className="mt-0.5 truncate text-sm leading-5 text-stone-600">
                          {mailItem.preview.replace(/\s+/g, " ")}
                        </p>
                        <p className="mt-1 text-xs font-medium text-stone-400">
                          {formatDateTime(mailItem.created_at)}
                        </p>
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="px-6 py-10 text-center">
                    <Inbox className="mx-auto h-8 w-8 text-stone-300" />
                    <p className="mt-3 text-sm font-semibold text-stone-500">
                      No school mail yet.
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setMailOpen(false);
                  onNavigate("School Mail");
                }}
                className="portal-notification-footer w-full border-t border-stone-100 px-4 py-3 text-center text-sm font-bold text-school-red transition hover:bg-red-50"
              >
                See all school mail →
              </button>
            </section>
          )}
        </div>

        {/* Notification */}
        <div ref={notificationsRef} className="relative">
          <button
            type="button"
            onClick={toggleNotifications}
            className={`portal-header-icon-button relative grid h-9 w-9 place-items-center rounded-lg transition md:h-10 md:w-10 md:rounded-xl lg:h-12 lg:w-12 ${
              notificationsOpen
                ? "bg-amber-50 text-school-red"
                : "text-stone-600 hover:bg-amber-50 hover:text-school-red"
            }`}
            aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
            aria-expanded={notificationsOpen}
            aria-haspopup="true"
          >
            <Bell
              className="h-5 w-5 md:h-6 md:w-6 lg:h-7 lg:w-7"
              strokeWidth={2.2}
            />

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-school-red px-1 text-xs font-bold leading-none text-white shadow-md ring-2 ring-white lg:h-7 lg:min-w-7 lg:px-1.5 lg:text-sm lg:ring-[3px]">
                {unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <section className="portal-notification-popover fixed right-2 top-[3.75rem] z-50 w-[min(380px,calc(100vw-1rem))] sm:right-4 md:top-[4.25rem] lg:right-8 lg:top-[5.25rem] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
              <div className="portal-notification-header flex items-center justify-between border-b border-stone-100 px-4 py-3.5">
                <div>
                  <h2 className="text-base font-semibold text-stone-900">
                    Notifications
                  </h2>
                  <p className="portal-notification-subtitle mt-0.5 text-xs text-stone-500">
                    {unreadCount
                      ? `${unreadCount} unread update${unreadCount === 1 ? "" : "s"}`
                      : "You're all caught up"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={markAllAsRead}
                  disabled={unreadCount === 0}
                  className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold text-school-red transition hover:bg-red-50 disabled:cursor-default disabled:text-stone-300 disabled:hover:bg-transparent"
                >
                  <CheckCheck className="h-4 w-4" />
                  Mark all read
                </button>
              </div>

              <div className="portal-notification-list max-h-[420px] divide-y divide-stone-100 overflow-y-auto">
                {notifications.length ? (
                  notifications.map((notification) => (
                    <article
                      key={notification.id}
                      role={
                        notification.category === "Announcement"
                          ? undefined
                          : "button"
                      }
                      tabIndex={
                        notification.category === "Announcement" ? undefined : 0
                      }
                      onClick={
                        notification.category === "Announcement"
                          ? undefined
                          : () => openNotification(notification)
                      }
                      onKeyDown={
                        notification.category === "Announcement"
                          ? undefined
                          : (event) => {
                              if (event.key === "Enter" || event.key === " ")
                                openNotification(notification);
                            }
                      }
                      className={`portal-notification-item relative flex gap-3 px-4 py-3.5 pr-11 ${
                        notification.category === "Announcement"
                          ? notification.unread
                            ? "bg-amber-50/70"
                            : "bg-white"
                          : notification.unread
                            ? "cursor-pointer bg-amber-50/70 hover:bg-amber-50"
                            : "cursor-pointer bg-white hover:bg-stone-50"
                      }`}
                    >
                      <span
                        className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                          notification.unread ? "bg-school-red" : "bg-stone-300"
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-stone-900">
                          {notification.title}
                        </p>
                        <p className="mt-0.5 text-sm leading-5 text-stone-600">
                          {notification.message}
                        </p>
                        <p className="mt-1 text-xs font-medium text-stone-400">
                          {notification.createdAt
                            ? formatRelativeTime(
                                notification.createdAt,
                                currentTime.getTime(),
                              )
                            : notification.time}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          dismissNotification(notification.id);
                        }}
                        className="absolute right-3 top-3 grid h-7 w-7 place-items-center rounded-lg text-stone-400 transition hover:bg-white hover:text-school-red"
                        aria-label={`Dismiss ${notification.title} notification`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </article>
                  ))
                ) : (
                  <div className="px-6 py-10 text-center">
                    <Bell className="mx-auto h-8 w-8 text-stone-300" />
                    <p className="mt-3 text-sm font-semibold text-stone-500">
                      No notifications right now.
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen(false);
                  onNavigate("Notifications");
                }}
                className="portal-notification-footer w-full border-t border-stone-100 px-4 py-3 text-center text-sm font-bold text-school-red transition hover:bg-red-50"
              >
                See all notifications →
              </button>
            </section>
          )}
        </div>

        {/* Student Information */}
        <div className="hidden text-right lg:block">
          <p className="text-base font-semibold text-stone-900">
            {displayName}
          </p>

          {isAdmin && (
            <p className="mt-0.5 text-xs font-medium text-stone-500">
              {adminLabel}
            </p>
          )}
        </div>

        {/* Profile Menu */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((current) => !current)}
            className="flex items-center gap-1 rounded-full transition hover:bg-amber-50"
            aria-label={`Open ${isAdmin ? "admin" : isTeacher ? "teacher" : "student"} menu`}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
          >
            <span className="portal-header-avatar grid h-9 w-9 place-items-center overflow-hidden rounded-full border-2 border-school-gold bg-amber-50 text-xs font-bold text-school-red md:h-10 md:w-10 lg:h-12 lg:w-12 lg:text-sm">
              {displayAvatar ? (
                <img
                  src={displayAvatar}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </span>
            <ChevronDown
              className={`hidden h-4 w-4 text-stone-500 transition lg:block ${profileOpen ? "rotate-180" : ""}`}
            />
          </button>

          {profileOpen && (
            <div
              role="menu"
              className="portal-profile-popover absolute right-0 top-14 z-50 w-[min(18rem,calc(100vw-1rem))] overflow-x-hidden overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-2xl"
            >
              <div className="portal-profile-summary flex items-center gap-3 border-b border-stone-100 bg-gradient-to-r from-red-50 to-amber-50 px-4 py-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full bg-school-red text-sm font-bold text-white">
                  {displayAvatar ? (
                    <img
                      src={displayAvatar}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-stone-900">
                    {displayName}
                  </p>
                  {isAdmin && (
                    <p className="mt-0.5 text-xs text-stone-500">{adminLabel}</p>
                  )}
                </div>
              </div>

              <div className="portal-profile-actions p-2">
                <button
                  type="button"
                  onClick={onToggleDarkMode}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-stone-100"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-stone-100 text-school-red">
                    {darkMode ? (
                      <Sun className="h-5 w-5" />
                    ) : (
                      <Moon className="h-5 w-5" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-stone-800">
                      Dark mode
                    </span>
                    <span className="block text-xs text-stone-500">
                      {darkMode ? "On" : "Off"}
                    </span>
                  </span>
                  <span
                    className={`h-6 w-11 rounded-full p-1 transition ${darkMode ? "bg-school-red" : "bg-stone-300"}`}
                  >
                    <span
                      className={`block h-4 w-4 rounded-full bg-white transition ${darkMode ? "translate-x-5" : ""}`}
                    />
                  </span>
                </button>
                {/* Admins only; students and teachers ask the admin for a reset. */}
                {isAdmin && <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setChangingPassword(true);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-stone-700 hover:bg-stone-100"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-stone-100 text-stone-500">
                    <KeyRound className="h-4.5 w-4.5" />
                  </span>
                  Change password
                </button>}
                {isAdmin && <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setShowAuthenticator(true);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-stone-700 hover:bg-stone-100"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-stone-100 text-stone-500">
                    <Smartphone className="h-4.5 w-4.5" />
                  </span>
                  Login security
                </button>}
                {[
                  ...(isAdmin ? [] : [["My profile", UserRound, "Profile"]]),
                  ["Help & support", CircleHelp, "Help & Support"],
                ].map(([label, Icon, page]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate(page);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-stone-700 hover:bg-stone-100"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-stone-100 text-stone-500">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    {label}
                  </button>
                ))}
              </div>
              <div className="portal-profile-footer border-t border-stone-100 p-2">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-red-50">
                    <LogOut className="h-4.5 w-4.5" />
                  </span>
                  Log out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Outside the header (which may blur its background) so the dialog
          and the confirmation cover the whole screen. */}
      {changingPassword && createPortal(
        <ChangePasswordDialog
          onClose={() => setChangingPassword(false)}
          onChanged={(message) => {
            setChangingPassword(false);
            setToast(message);
          }}
        />,
        document.body,
      )}
      {/* Below the setup's own dialogs (z-[80]), which open over it. */}
      {showAuthenticator && createPortal(
        <div
          className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-stone-950/55 p-3 backdrop-blur-sm sm:p-5"
          onClick={(event) => event.target === event.currentTarget && setShowAuthenticator(false)}
        >
          <div className="relative w-full max-w-md space-y-3">
            <button
              type="button"
              onClick={() => setShowAuthenticator(false)}
              aria-label="Close login security"
              className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-lg text-stone-500 transition hover:bg-stone-100 hover:text-school-red"
            >
              <X className="h-5 w-5" />
            </button>
            <AuthenticatorSetup optional />
            {/* The personal Gmail login codes can go to (after "Set up later" at login). */}
            <ProfileGmail />
          </div>
        </div>,
        document.body,
      )}
      {toast && createPortal(
        <div role="status" className="fixed inset-x-0 top-4 z-[90] flex justify-center px-4">
          <p className="max-w-md rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-2xl">{toast}</p>
        </div>,
        document.body,
      )}
    </header>
  );
}

export default Header;
