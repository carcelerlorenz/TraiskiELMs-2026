import { useCallback, useEffect, useRef, useState } from "react";
import { School } from "lucide-react";
import API, { pendingLoginEvent, privacyRequiredEvent, sessionEndedEvent, setSignOutNotice } from "./utils/api";
import CalendarPage from "./pages/student/CalendarPage";
import CourseWorkspace from "./pages/student/CourseWorkspace";
import Dashboard from "./pages/student/Dashboard";
import Header from "./components/Header";
import HelpSupportPage from "./pages/student/HelpSupportPage";
import LoginPage from "./components/LoginPage";
import ChangePasswordPage from "./components/ChangePasswordPage";
import LinkAuthenticatorPage from "./components/LinkAuthenticatorPage";
import AddGmailPage from "./components/AddGmailPage";
import PrivacyConsentPage from "./components/PrivacyConsentPage";
import MessagesPage from "./pages/student/MessagesPage";
import PeerLearningPage from "./pages/student/PeerLearningPage";
import StudentProfile from "./pages/student/StudentProfile";
import Sidebar from "./components/Sidebar";
import TeacherDashboard from "./pages/teacher/Dashboard";
import TeacherClasses from "./pages/teacher/Classes";
import TeacherClassWorkspace from "./pages/teacher/ClassWorkspace";
import TeacherCalendar from "./pages/teacher/Calendar";
import MySchedule from "./pages/shared/MySchedule";
import TeacherModules from "./pages/teacher/Modules";
import TeacherStudents from "./pages/teacher/Students";
import TeacherAssignments from "./pages/teacher/Assignments";
import TeacherHelpSupport from "./pages/teacher/HelpSupport";
import TeacherProfile from "./pages/teacher/TeacherProfile";
import TeacherGradebook from "./pages/teacher/Gradebook";
import TeacherMastery from "./pages/teacher/Mastery";
import NotificationsPage from "./pages/shared/NotificationsPage";
import LegalInformationPage from "./pages/shared/LegalInformationPage";
import PortalLoadingScreen from "./components/PortalLoadingScreen";
import AdminShell from "./pages/admin/AdminShell";
import SchoolMailPage from "./pages/shared/SchoolMailPage";
import { schoolMailRequests } from "./utils/sharedApi";
import NotFoundPage from "./pages/shared/NotFoundPage";
import { ConfirmDialog, EmptyState, FeedbackBanner } from "./components/UIFeedback";
import { TeacherDataContext } from "./contexts/teacherData";
import { StudentDataContext } from "./contexts/studentData";
import useStudentStore from "./hooks/useStudentStore";
import usePortalActivity from "./hooks/usePortalActivity";
import useTeacherStore from "./hooks/useTeacherStore";
import useIdleSignOut, { idleLimitMinutes } from "./hooks/useIdleSignOut";
import useVisibleInterval from "./hooks/useVisibleInterval";
import { UnsavedChangesContext } from "./contexts/unsavedChanges";
import { notFoundPage, portalPath, slug, stateFromPath } from "./utils/portalHistory";
import { messages } from "./utils/messages.js";

const legalPageNames = new Set([
  "Privacy Notice",
  "Terms of Use",
  "Community Guidelines",
]);

const rolePages = {
  student: new Set([
    "Dashboard",
    "Modules",
    "My Schedule",
    "Calendar",
    "Messages",
    "Peer Learning",
    "Profile",
    "Help & Support",
    "Notifications",
    "School Mail",
  ]),
  teacher: new Set([
    "Dashboard",
    "Classes",
    "Class Workspace",
    "Modules",
    "My Schedule",
    "Calendar",
    "Assignments",
    "Gradebook",
    "Mastery",
    "Students",
    "Messages",
    "Peer Learning",
    "Profile",
    "Help & Support",
    "Notifications",
    "School Mail",
  ]),
  admin: new Set([
    "Dashboard",
    "User Management",
    "Classes & Subjects",
    "Grading Periods",
    "Content Monitoring",
    "Announcements",
    "Dashboard Slides",
    "Peer Moderation",
    "Help & Support",
    "Reports",
    "Audit Logs",
    "Archived Classes & Subjects",
    "Archived Accounts",
    "System Settings",
    "Notifications",
    "School Mail",
  ]),
};

// Logged out, the address is kept so that page opens after logging in; one
// that is no page of any role shows the 404 page instead of the login.
const isPortalAddress = (pathname) =>
  Object.entries(rolePages).some(([role, pages]) =>
    stateFromPath(pathname, role, [...pages, ...legalPageNames]).page !== notFoundPage);

const teacherClassPages = new Set([
  "Classes",
  "Class Workspace",
  "Modules",
  "Calendar",
  "Students",
  "Gradebook",
  "Mastery",
]);

// "Remember me": a sign-in without it ends when the browser is closed. A
// cookie with no expiry date lives exactly that long, and every tab shares it.
const rememberKey = "traiski-remember";
const sessionCookie = "traiski_session=1";

// The sign-in token itself is an httpOnly cookie (see utils/api.js); the
// browser keeps only who is logged in, to show the right portal.
function saveSignIn(user, remember) {
  localStorage.removeItem("token");
  localStorage.setItem("user", JSON.stringify(user));
  localStorage.setItem(rememberKey, remember ? "1" : "0");
  document.cookie = `${sessionCookie}; path=/; SameSite=Lax`;
}

function clearSavedSignIn() {
  localStorage.removeItem("token"); // left by older versions
  localStorage.removeItem("user");
  localStorage.removeItem(rememberKey);
}

// The sign-in this browser saved at login (who is logged in), so a refresh or
// a new tab stays logged in. Null when there is none. The server checks the
// cookie on the first request and signs out if it has ended.
function readSavedSignIn() {
  try {
    const user = JSON.parse(localStorage.getItem("user") ?? "null");
    if (!user?.role) return null;
    // Not remembered and the browser was closed since: sign-in has ended.
    if (localStorage.getItem(rememberKey) === "0" && !document.cookie.split("; ").includes(sessionCookie)) {
      clearSavedSignIn();
      return null;
    }
    return {
      id: user.user_id ?? user.id,
      account: user.username || user.email,
      role: user.role.toLowerCase(),
      // Which login step was open when this browser last saw the account.
      // Only a hint for what to show first: GET /auth/pending decides, and
      // the server refuses everything else until the step is done.
      pendingStep: user.pendingStep ?? null,
      mustChangePassword: Boolean(user.mustChangePassword),
      mustAcceptPrivacy: Boolean(user.mustAcceptPrivacy),
      mustLinkAuthenticator: Boolean(user.mustLinkAuthenticator),
    };
  } catch {
    return null;
  }
}

// The portal page this tab showed before a refresh (kept in its history entry).
function readSavedPortalView(signIn) {
  if (!signIn || stepFromSaved(signIn)) return null;
  // A refresh keeps the history entry; a copied link or a new tab only has the address.
  const view = window.history.state?.traiski
    ? window.history.state
    : stateFromPath(window.location.pathname, signIn.role, [...(rolePages[signIn.role] ?? []), ...legalPageNames]);
  if (!view?.traiski || view.view !== "portal" || view.role !== signIn.role) return null;
  if (!rolePages[signIn.role]?.has(view.page) && !legalPageNames.has(view.page) && view.page !== notFoundPage) return null;
  return view;
}

// The login step this browser last saw, in the order the server asks them.
// The server is asked to confirm it on every start (GET /auth/pending).
function stepFromSaved(signIn) {
  if (!signIn) return null;
  if (signIn.pendingStep) return signIn.pendingStep;
  // An account saved by an older version of the app, before the step was
  // written down: work it out from the flags it did save.
  if (signIn.mustChangePassword) return "password";
  if (signIn.mustAcceptPrivacy) return "privacy";
  if (signIn.mustLinkAuthenticator) return "authenticator";
  return null;
}

// The saved user waiting on a login step, as the step screens need it.
function savedStepAccount() {
  try {
    const user = JSON.parse(localStorage.getItem("user") ?? "null");
    if (!user?.role) return null;
    return {
      id: user.user_id ?? user.id,
      account: user.username || user.email,
      role: user.role.toLowerCase(),
      mustChangePassword: Boolean(user.mustChangePassword),
      mustAcceptPrivacy: Boolean(user.mustAcceptPrivacy),
      mustLinkAuthenticator: Boolean(user.mustLinkAuthenticator),
      willAddGmail: Boolean(user.willAddGmail),
    };
  } catch {
    return null;
  }
}

function App() {
  const [savedSignIn] = useState(readSavedSignIn);
  const [savedView] = useState(() => readSavedPortalView(savedSignIn));
  // Signed in only when no login step is left. A step still open means the
  // browser holds a pending token, not a session (backend
  // utils/pendingLogin.js): the portal stays shut until GET /auth/pending
  // says the login is done. Reading mustLinkAuthenticator here is what was
  // missing before: a refresh on the "Link an authenticator app" screen
  // counted as signed in and opened the dashboard.
  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(savedSignIn && !savedSignIn.pendingStep && !savedSignIn.mustChangePassword && !savedSignIn.mustLinkAuthenticator && !savedSignIn.mustAcceptPrivacy),
  );
  const [userRole, setUserRole] = useState(savedSignIn?.role ?? "student");
  const [activePage, setActivePage] = useState(
    savedView?.page === "Class Workspace" ? "Classes" : savedView?.page ?? "Dashboard",
  );
  const [publicLegalPage, setPublicLegalPage] = useState(null);
  // Logged out on an address that leads nowhere: the 404 page, until "Return to Login".
  const [publicNotFound, setPublicNotFound] = useState(() => !isPortalAddress(window.location.pathname));
  // An account that must link an authenticator app before the portal opens
  // (OTP_CHANNEL=authenticator); the server allows nothing else until then.
  const [pendingLinkAccount, setPendingLinkAccount] = useState(() =>
    stepFromSaved(savedSignIn) === "authenticator" ? savedStepAccount() : null,
  );
  const [pendingPasswordAccount, setPendingPasswordAccount] = useState(() =>
    stepFromSaved(savedSignIn) === "password" ? { ...savedSignIn, ...savedStepAccount() } : null,
  );
  // An account that must agree to the Privacy Notice and Terms of Use first
  // (after a required password change, before linking an authenticator app).
  const [pendingConsentAccount, setPendingConsentAccount] = useState(() =>
    stepFromSaved(savedSignIn) === "privacy" ? savedStepAccount() : null,
  );
  // An account with the app linked but no Gmail yet: "Add your Gmail".
  const [pendingGmailAccount, setPendingGmailAccount] = useState(() =>
    stepFromSaved(savedSignIn) === "gmail" ? savedStepAccount() : null,
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(
    savedView?.page === "Calendar" ? savedView.selectedDate ?? null : null,
  );
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedCourseTab, setSelectedCourseTab] = useState(
    savedView?.page === "Modules" ? savedView.courseTab ?? "Modules" : "Modules",
  );
  // The message the header's School Mail panel asked for, opened by the page.
  const [openSchoolMailId, setOpenSchoolMailId] = useState(null);
  // A class or course page restored after a refresh opens once its data has loaded.
  const [pendingRestore, setPendingRestore] = useState(
    savedView?.page === "Class Workspace" || savedView?.subjectCode ? savedView : null,
  );
  const [selectedTeacherClass, setSelectedTeacherClass] = useState(null);
  const [selectedTeacherClassTab, setSelectedTeacherClassTab] =
    useState("Overview");
  const [selectedTeacherAssignmentId, setSelectedTeacherAssignmentId] =
    useState(null);
  // A student's submission to open straight away (from the Gradebook).
  const [selectedTeacherStudentId, setSelectedTeacherStudentId] =
    useState(null);
  // Counts openings of a subject or class from outside it, so each opening
  // starts it fresh; moves inside it (tabs, lessons...) keep it as it is.
  const [workspaceOpenings, setWorkspaceOpenings] = useState(0);
  const [loadingMessage, setLoadingMessage] = useState(null);
  const [dirtySources, setDirtySources] = useState({});
  const [pendingNavigation, setPendingNavigation] = useState(null);
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const loadingTimerRef = useRef(null);
  const hasUnsavedChanges = Object.values(dirtySources).some(Boolean);
  const hasUnsavedChangesRef = useRef(hasUnsavedChanges);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("traiski-theme") === "dark",
  );
  // Identifies each sign-in so the portal stores reload for every new session.
  const [signIn, setSignIn] = useState(
    savedSignIn ? { accountId: savedSignIn.id, count: 1 } : null,
  );
  const sessionKey =
    isAuthenticated && signIn ? `${signIn.accountId}:${signIn.count}` : null;
  const teacherStore = useTeacherStore(userRole === "teacher" ? sessionKey : null);
  const { findSection, teacherSubjects } = teacherStore;
  const studentStore = useStudentStore(userRole === "student" ? sessionKey : null);
  const { findSubject } = studentStore;
  const {
    notifications,
    archivedNotifications,
    setNotifications,
    archiveNotification,
    restoreNotification,
    deleteNotification,
    unreadMessages,
    unreadSchoolMail,
    schoolMail,
    peerHasNew,
    markPeerSeen,
    refreshActivity,
  } = usePortalActivity(sessionKey, { withMessages: userRole !== "admin" });
  // Menu badges: unread chats and new Peer Learning activity for students and
  // teachers. School Mail has its own button in the header, with its own badge.
  const menuBadges = userRole === "admin"
    ? {}
    : { Messages: unreadMessages, "Peer Learning": peerHasNew };

  if (pendingRestore) {
    if (pendingRestore.page === "Class Workspace") {
      const classContext = findSection(
        pendingRestore.teacherSubjectId,
        pendingRestore.teacherSectionId,
      );
      if (classContext) {
        setPendingRestore(null);
        setSelectedTeacherClass(classContext);
        setSelectedTeacherClassTab(pendingRestore.teacherClassTab ?? "Overview");
        setSelectedTeacherAssignmentId(pendingRestore.teacherAssignmentId ?? null);
        setSelectedTeacherStudentId(pendingRestore.teacherStudentId ?? null);
        setActivePage("Class Workspace");
      }
    } else {
      const subject = findSubject(pendingRestore.subjectCode);
      if (subject) {
        setPendingRestore(null);
        setSelectedSubject(subject);
      }
    }
  }

  const showPortalLoading = useCallback((message = "Getting things ready") => {
    if (loadingTimerRef.current) window.clearTimeout(loadingTimerRef.current);
    setLoadingMessage(message);
    loadingTimerRef.current = window.setTimeout(() => {
      setLoadingMessage(null);
      loadingTimerRef.current = null;
    }, 550);
  }, []);

  const enterPortal = useCallback((role) => {
    showPortalLoading(
      role === "admin"
        ? "Opening the Admin Portal"
        : role === "teacher"
          ? "Welcome back"
          : "Welcome back",
    );
    setUserRole(role);
    setPendingPasswordAccount(null);
    setPublicLegalPage(null);
    // A copied link opened before logging in: go there now.
    const target = stateFromPath(window.location.pathname, role, [...(rolePages[role] ?? []), ...legalPageNames]);
    if (target.page === "Modules") setSelectedCourseTab(target.courseTab ?? "Modules");
    if (target.page === "Class Workspace" || target.subjectCode) setPendingRestore(target);
    setActivePage(target.page === "Class Workspace" ? "Classes" : target.page);
    setIsAuthenticated(true);
    window.history.replaceState(target, "", portalPath(target));
  }, [showPortalLoading]);

  // Shows the login step the server reports, or opens the portal when none
  // is left. Every step answer ({ step, user }) goes through here, at login,
  // after each step, and on a refresh, so the screen always follows the
  // server rather than what this browser happens to remember.
  const applyLoginStep = useCallback((data) => {
    const user = data?.user ?? {};
    const role = (user.role || "student").toLowerCase();
    const step = data?.step ?? null;
    // Keep the open step with the saved account, so a refresh starts here
    // again instead of assuming the portal.
    saveSignIn({ ...user, pendingStep: step }, localStorage.getItem(rememberKey) === "1");
    setSignIn((current) => ({
      accountId: user.user_id ?? user.id ?? current?.accountId,
      count: current?.count ?? 1,
    }));
    setUserRole(role);
    const account = {
      id: user.user_id ?? user.id,
      account: user.username || user.email,
      role,
      mustChangePassword: Boolean(user.mustChangePassword),
      mustAcceptPrivacy: Boolean(user.mustAcceptPrivacy),
      mustLinkAuthenticator: Boolean(user.mustLinkAuthenticator),
      willAddGmail: Boolean(user.willAddGmail),
    };
    setPendingPasswordAccount(step === "password" ? account : null);
    setPendingConsentAccount(step === "privacy" ? account : null);
    setPendingLinkAccount(step === "authenticator" ? account : null);
    setPendingGmailAccount(step === "gmail" ? account : null);
    if (step) {
      setIsAuthenticated(false);
      setPendingRestore(null);
      return;
    }
    enterPortal(role);
  }, [enterPortal]);

  // Signs this tab out without touching the browser's history (the saved
  // sign-in was rejected, or another tab logged out).
  const endSession = useCallback(() => {
    clearSavedSignIn();
    setPendingRestore(null);
    setPendingPasswordAccount(null);
    setPendingLinkAccount(null);
    setPendingConsentAccount(null);
    setPendingGmailAccount(null);
    setSidebarOpen(false);
    setIsAuthenticated(false);
    setPublicNotFound(false);
    window.history.replaceState(
      { traiski: true, view: "login", page: null, role: null },
      "",
      "/",
    );
  }, []);

  // A saved sign-in may have expired (tokens last a day): check it once.
  // A login still on its steps holds a pending token, which /auth/me refuses:
  // ask /auth/pending which step is open and show that one. An expired
  // pending token (10 minutes) is refused there too, and the login page
  // follows — the portal never opens on a half-finished login.
  useEffect(() => {
    if (!savedSignIn) return;
    const openStep = stepFromSaved(savedSignIn);
    if (openStep) {
      API.get("/auth/pending")
        .then((response) => applyLoginStep(response.data?.data))
        .catch(() => {
          setSignOutNotice("Your login was not finished. Please log in again.");
          endSession();
        });
      return;
    }
    API.get("/auth/me").catch((error) => {
      const status = error.response?.status;
      // The server says a step is still open although this browser thought
      // the login was done: go to that step, not to the portal.
      if (error.response?.data?.code === "PENDING_LOGIN") {
        API.get("/auth/pending")
          .then((response) => applyLoginStep(response.data?.data))
          .catch(() => endSession());
        return;
      }
      if (status === 401 || status === 403) endSession();
    });
  }, [savedSignIn, endSession, applyLoginStep]);

  // Every tab shares one sign-in: follow another tab that signs out, or
  // signs in (possibly as someone else).
  useEffect(() => {
    const followOtherTab = (event) => {
      if (event.key !== "user" && event.key !== null) return;
      if (!localStorage.getItem("user")) endSession();
      else if (event.newValue !== event.oldValue) window.location.reload();
    };
    // Signed in but not yet agreed (an older sign-in, or the notice changed).
    const askConsent = () => {
      const account = savedStepAccount();
      if (!account) return;
      setPendingConsentAccount((current) => current ?? account);
      setIsAuthenticated(false);
    };
    // The server refused something because this login is not finished: go
    // back to the step it is waiting on, or to the login page when the
    // pending token has run out.
    const askStep = () => {
      API.get("/auth/pending")
        .then((response) => applyLoginStep(response.data?.data))
        .catch(() => {
          setSignOutNotice("Your login was not finished. Please log in again.");
          endSession();
        });
    };
    window.addEventListener("storage", followOtherTab);
    window.addEventListener(sessionEndedEvent, endSession);
    window.addEventListener(privacyRequiredEvent, askConsent);
    window.addEventListener(pendingLoginEvent, askStep);
    return () => {
      window.removeEventListener("storage", followOtherTab);
      window.removeEventListener(sessionEndedEvent, endSession);
      window.removeEventListener(privacyRequiredEvent, askConsent);
      window.removeEventListener(pendingLoginEvent, askStep);
    };
  }, [endSession, applyLoginStep]);

  // A student may be logged in on one device at a time: ask every 30 seconds
  // (and on returning to the tab) whether this sign-in is still the current
  // one, so an older device signs out without waiting for a click.
  useVisibleInterval(
    () => API.get("/auth/me").catch(() => {}),
    30_000,
    isAuthenticated && userRole === "student",
  );

  // On Peer Learning, its new activity is seen: the menu dot and its bell
  // notifications clear (also when something new arrives while it is open).
  useEffect(() => {
    if (activePage === "Peer Learning" && peerHasNew && userRole !== "admin") markPeerSeen();
  }, [activePage, peerHasNew, userRole, markPeerSeen]);

  const signOutWhenIdle = useCallback(() => {
    API.post("/auth/logout").catch(() => {});
    setSignOutNotice(`Logged out after ${idleLimitMinutes} minutes of inactivity.`);
    endSession();
  }, [endSession]);
  const idle = useIdleSignOut(isAuthenticated, signOutWhenIdle);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("traiski-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    hasUnsavedChangesRef.current = hasUnsavedChanges;
  }, [hasUnsavedChanges]);

  useEffect(() => {
    const pageTitle = isAuthenticated && activePage !== "Dashboard"
      ? `${activePage} | SRTVHS LMS`
      : "SRTVHS Learning Management System";
    document.title = pageTitle;
  }, [activePage, isAuthenticated]);

  useEffect(() => {
    if (!hasUnsavedChanges) return undefined;
    const warnBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [hasUnsavedChanges]);

  const registerUnsavedChange = useCallback((sourceId, isDirty) => {
    setDirtySources((current) => {
      if (isDirty) return current[sourceId] ? current : { ...current, [sourceId]: true };
      if (!current[sourceId]) return current;
      const next = { ...current };
      delete next[sourceId];
      return next;
    });
  }, []);

  const requestNavigation = (navigate) => {
    if (hasUnsavedChangesRef.current) {
      setPendingNavigation(() => navigate);
      return;
    }
    navigate();
  };

  useEffect(
    () => () => {
      if (loadingTimerRef.current) window.clearTimeout(loadingTimerRef.current);
    },
    [],
  );


  useEffect(() => {
    if (!window.history.state?.traiski) {
      const initial = isAuthenticated
        ? savedView ?? { traiski: true, view: "portal", page: "Dashboard", role: userRole }
        : { traiski: true, view: "login", page: null, role: null };
      // Logged out, the address stays: after logging in, that page opens.
      window.history.replaceState(initial, "", isAuthenticated ? portalPath(initial) : window.location.pathname);
    }

    const restoreHistory = (event) => {
      const destination = event.state;
      if (!destination?.traiski) return;

      if (hasUnsavedChangesRef.current) {
        window.history.forward();
        setPendingNavigation(() => () => window.history.back());
        return;
      }

      setSidebarOpen(false);

      if (destination.view === "login") {
        setPublicLegalPage(null);
        setPendingPasswordAccount(null);
        setIsAuthenticated(false);
        setPublicNotFound(!isPortalAddress(window.location.pathname));
        return;
      }

      if (destination.view === "public-legal") {
        if (isAuthenticated) {
          setActivePage(destination.page);
        } else {
          setPublicLegalPage(destination.page);
        }
        return;
      }

      if (destination.view !== "portal") return;

      if (!isAuthenticated) {
        setPublicLegalPage(null);
        window.history.replaceState(
          { traiski: true, view: "login", page: null, role: null },
          "",
          "/",
        );
        return;
      }

      if (destination.role && destination.role !== userRole) {
        setActivePage("Dashboard");
        return;
      }

      let restoredPage = destination.page ?? "Dashboard";

      if (destination.subjectCode) {
        const subject = findSubject(destination.subjectCode);
        if (subject) setSelectedSubject(subject);
        setSelectedCourseTab(destination.courseTab ?? "Modules");
      }

      if (restoredPage === "Calendar") {
        setSelectedDate(destination.selectedDate ?? null);
      }

      if (restoredPage === "Class Workspace") {
        const classContext = findSection(
          destination.teacherSubjectId,
          destination.teacherSectionId,
        );

        if (classContext) {
          setSelectedTeacherClass(classContext);
          setSelectedTeacherClassTab(destination.teacherClassTab ?? "Overview");
          setSelectedTeacherAssignmentId(
            destination.teacherAssignmentId ?? null,
          );
          setSelectedTeacherStudentId(destination.teacherStudentId ?? null);
        } else {
          restoredPage = "Classes";
        }
      }

      setPublicLegalPage(null);
      setActivePage(restoredPage);
    };

    window.addEventListener("popstate", restoreHistory);
    return () => window.removeEventListener("popstate", restoreHistory);
  }, [findSection, findSubject, isAuthenticated, userRole, savedView]);

  const pushPortalHistory = (page, details = {}) => {
    setPendingRestore(null);
    const entry = {
      traiski: true,
      view: "portal",
      page,
      role: userRole,
      ...details,
    };
    window.history.pushState(entry, "", portalPath(entry));
  };

  const openPublicLegalPage = (page) => {
    window.history.pushState(
      { traiski: true, view: "public-legal", page, role: null },
      "",
      `/${slug(page)}`,
    );
    setPublicLegalPage(page);
  };

  // Remembers the signed-in user (the server has set the cookie) and returns
  // the account the portal opens with.
  const completeSignIn = (user, identifier, remember) => {
    saveSignIn({ ...user, pendingStep: user.pendingStep ?? null }, remember);
    return {
      pendingStep: user.pendingStep ?? null,
      id: user.user_id ?? user.id,
      account: user.username || user.email || identifier,
      role: user.role ? user.role.toLowerCase() : "student",
      mustChangePassword: user.mustChangePassword || false,
      mustLinkAuthenticator: user.mustLinkAuthenticator || false,
      willAddGmail: user.willAddGmail || false,
      mustAcceptPrivacy: user.mustAcceptPrivacy || false,
    };
  };

  // Signs in through the backend; every account lives in the database.
  // ownerOnly: the hidden "System owner login" pop-up. The server accepts the
  // Super Admin only there, and only the Super Admin there; anything else
  // gets the wrong-password answer.
  // captchaToken: the "Verify you are human" answer (components/HumanCheck.jsx).
  const handleAuthenticate = async (identifier, password, remember = false, { ownerOnly = false, captchaToken = "" } = {}) => {
    try {
      const response = await API.post(ownerOnly ? "/auth/owner-login" : "/auth/login", {
        username: identifier.trim(),
        password: password,
        remember,
        captcha_token: captchaToken,
      });

      // A right password leads to the second step: a code texted to the
      // user's phone (components/SignInCodeStep.jsx).
      if (response.data?.data?.two_step) {
        return { ok: false, twoStep: response.data.data, message: response.data.message };
      }

      // Backend responds with { success, message, data: { user, step } }.
      // A step still open gets a short-lived pending token; only an answer
      // with no step left carries a session cookie.
      const { user } = response.data?.data ?? {};

      if (!user) {
        return {
          ok: false,
          field: "none",
          message: messages.connection,
        };
      }

      return {
        ok: true,
        account: completeSignIn(user, identifier, remember),
        step: response.data?.data ?? null,
      };
    } catch (error) {
      // The backend answered (wrong login, inactive account, too many tries).
      // A wrong login marks both fields: it never says which one was wrong.
      if (error.response) {
        const status = error.response.status;
        // No message to show (the page only clears the password).
        if (error.response.data?.code === "NO_MESSAGE") return { ok: false, silent: true };
        return {
          ok: false,
          field: status === 401 || status === 429 ? "both" : "none",
          message:
            status >= 500 || !error.response.data?.message
              ? messages.connection
              : error.response.data.message,
        };
      }

      // No answer at all: the server or the internet connection is down.
      return {
        ok: false,
        field: "none",
        message: messages.connection,
      };
    }
  };

  // The step answer the server gave last, applied when the page says it has
  // finished showing its result (the new backup codes, for instance).
  const nextStepRef = useRef(null);

  const saveRequiredPassword = async (newPassword) => {
    if (!pendingPasswordAccount) return;
    try {
      // Changing the password ends older sign-ins. The answer says which
      // step comes next, or opens the portal when none is left.
      const response = await API.post("/auth/change-password", {
        new_password: newPassword,
        remember: localStorage.getItem(rememberKey) === "1",
      });
      nextStepRef.current = response.data?.data ?? null;
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
          messages.connection,
        { cause: error },
      );
    }
  };

  // Whatever the page was showing is done: move to the step the server named.
  const continueFromStep = () => {
    const next = nextStepRef.current;
    nextStepRef.current = null;
    if (next) {
      applyLoginStep(next);
      return;
    }
    // No answer to go on (an older page, or one that saved nothing): ask.
    API.get("/auth/pending")
      .then((response) => applyLoginStep(response.data?.data))
      .catch((error) => {
        // Nothing left to do means the portal is open.
        if (error.response?.status === 401) {
          API.get("/auth/me")
            .then(() => enterPortal(userRole))
            .catch(() => endSession());
          return;
        }
        endSession();
      });
  };


  const handleSuccessfulLogin = (account) => {
    setSignIn((current) => ({
      accountId: account.id,
      count: (current?.count ?? 0) + 1,
    }));
    // Which step is open was decided by the server; the portal opens only
    // when it reports none.
    const step = account.pendingStep
      ?? (account.mustChangePassword ? "password"
        : account.mustAcceptPrivacy ? "privacy"
          : account.mustLinkAuthenticator ? "authenticator" : null);
    if (step === "password") {
      setPendingPasswordAccount(account);
      window.history.replaceState(
        {
          traiski: true,
          view: "change-password",
          page: null,
          role: account.role,
        },
        "",
      );
      return;
    }
    if (step === "privacy") {
      setPendingConsentAccount(account);
      return;
    }
    if (step === "authenticator") {
      setPendingLinkAccount(account);
      return;
    }
    if (step === "gmail") {
      setPendingGmailAccount(account);
      return;
    }

    enterPortal(account.role);
  };

  // Agreed to the Privacy Notice and Terms of Use: the answer to that says
  // whether an authenticator app has to be linked next, or the portal opens.
  const finishConsent = (answer) => {
    nextStepRef.current = answer ?? nextStepRef.current;
    continueFromStep();
  };

  // The authenticator app is linked, a code was accepted instead, or the
  // setup was left for later (or the Gmail added or skipped): the same
  // answer says what follows.
  const finishLinking = (answer) => {
    nextStepRef.current = answer ?? nextStepRef.current;
    continueFromStep();
  };

  // open: one thing to go straight to on the page being opened —
  // { assignmentId } or { lessonId } inside a subject, or { conversationId }
  // in Messages. The calendar and the class list open their items this way.
  // The header's School Mail panel: a message opens the page on that message,
  // and "Mark all read" clears the badge without leaving the current page.
  const openSchoolMail = (mailId) => {
    setOpenSchoolMailId(mailId);
    goToPage("School Mail");
  };
  const markAllSchoolMailRead = () =>
    schoolMailRequests.markAllRead().then(refreshActivity, () => {});

  const goToPage = (page, subject, courseTab = "Modules", open = null) => requestNavigation(() => {
    showPortalLoading(`Getting ${page} ready`);
    if (page === "Calendar") setSelectedDate(null);
    if (page === "Modules" && subject) {
      setSelectedSubject(subject);
      setSelectedCourseTab(courseTab);
    }
    if (page === "Modules") setWorkspaceOpenings((count) => count + 1);
    setActivePage(page);
    setSidebarOpen(false);
    pushPortalHistory(page, {
      subjectCode:
        page === "Modules" ? (subject ?? selectedSubject)?.code : undefined,
      courseTab: page === "Modules" ? courseTab : undefined,
      assignmentId: page === "Modules" ? open?.assignmentId ?? undefined : undefined,
      lessonId: page === "Modules" ? open?.lessonId ?? undefined : undefined,
      conversationId: page === "Messages" ? open?.conversationId ?? undefined : undefined,
      selectedDate: page === "Calendar" ? null : undefined,
    });
  });

  const openCalendar = (day) => requestNavigation(() => {
    showPortalLoading("Getting your calendar ready");
    setSelectedDate(day);
    setActivePage("Calendar");
    setSidebarOpen(false);
    pushPortalHistory("Calendar", { selectedDate: day });
  });

  const openTeacherClass = (
    subject,
    section,
    tab = "Overview",
    assignmentId = null,
    studentId = null,
    reviewFrom = null,
  ) => requestNavigation(() => {
    showPortalLoading(`Getting ${section.name} ready`);
    setWorkspaceOpenings((count) => count + 1);
    setSelectedTeacherClass({ subject, section });
    setSelectedTeacherClassTab(tab);
    setSelectedTeacherAssignmentId(assignmentId);
    setSelectedTeacherStudentId(studentId);
    setActivePage("Class Workspace");
    setSidebarOpen(false);
    pushPortalHistory("Class Workspace", {
      teacherSubjectId: subject.id,
      teacherSectionId: section.id,
      teacherClassTab: tab,
      teacherAssignmentId: assignmentId,
      teacherStudentId: studentId,
      teacherReviewFrom: reviewFrom,
    });
  });

  const openNotificationDestination = (notification) => {
    if (notification.category === "Announcement") return;
    if (userRole === "admin") {
      if (notification.page && rolePages.admin.has(notification.page)) {
        goToPage(notification.page);
        return;
      }
      goToPage(
        notification.category === "Assignment" ||
          notification.category === "Grade"
          ? "Content Monitoring"
          : notification.category === "Course"
            ? "Classes & Subjects"
            : notification.page === "Peer Learning"
              ? "Peer Moderation"
              : "Dashboard",
      );
      return;
    }
    if (userRole === "teacher") {
      // Work submitted in one class opens that class's assignment, not the
      // class viewed last.
      const subject = notification.classId
        ? teacherSubjects.find((item) => item.sections.some((section) => Number(section.id) === notification.classId))
        : null;
      if (subject) {
        const section = subject.sections.find((item) => Number(item.id) === notification.classId);
        openTeacherClass(subject, section, "Assignments", notification.assignmentId ?? null);
        return;
      }
      goToPage(
        notification.category === "Assignment" ||
          notification.category === "Grade"
          ? "Assignments"
          : notification.category === "Course"
            ? "Modules"
            : notification.page ?? "Dashboard",
      );
      return;
    }
    if (!notification.page) return;
    const subject = findSubject(notification.courseCode);
    if (notification.page === "Modules" && !subject) return;
    goToPage(notification.page, subject, notification.courseTab);
  };

  const logOut = () => requestNavigation(() => {
    // The server cancels this sign-in and removes the cookie (best effort:
    // the browser forgets who was logged in either way).
    API.post("/auth/logout").catch(() => {});
    clearSavedSignIn();
    setPendingRestore(null);
    setActivePage("Dashboard");
    setPublicLegalPage(null);
    setPendingPasswordAccount(null);
    setSidebarOpen(false);
    setIsAuthenticated(false);
    window.history.pushState(
      { traiski: true, view: "login", page: null, role: null },
      "",
      "/",
    );
  });

  const confirmDiscardAndNavigate = () => {
    const navigate = pendingNavigation;
    setPendingNavigation(null);
    setDirtySources({});
    hasUnsavedChangesRef.current = false;
    window.setTimeout(() => navigate?.(), 0);
  };

  if (!isAuthenticated) {
    if (pendingGmailAccount) {
      return (
        <AddGmailPage
          account={pendingGmailAccount}
          onDone={finishLinking}
          onLogout={() => {
            API.post("/auth/logout").catch(() => {});
            endSession();
          }}
        />
      );
    }
    if (pendingLinkAccount) {
      return (
        <LinkAuthenticatorPage
          account={pendingLinkAccount}
          onDone={finishLinking}
          onLogout={() => {
            API.post("/auth/logout").catch(() => {});
            endSession();
          }}
        />
      );
    }
    if (pendingPasswordAccount) {
      return (
        <ChangePasswordPage
          account={pendingPasswordAccount}
          onPasswordChanged={saveRequiredPassword}
          // The password is changed: the server's answer says what follows
          // (agree to the Privacy Notice, link an authenticator app, or the
          // portal).
          onContinue={continueFromStep}
        />
      );
    }

    if (pendingConsentAccount && !publicLegalPage) {
      return (
        <PrivacyConsentPage
          account={pendingConsentAccount}
          onDone={finishConsent}
          onOpenLegal={openPublicLegalPage}
          onLogout={() => {
            API.post("/auth/logout").catch(() => {});
            endSession();
          }}
        />
      );
    }

    if (publicLegalPage) {
      return (
        <LegalInformationPage
          documentKey={publicLegalPage}
          onBack={() => window.history.back()}
          publicAccess
        />
      );
    }

    if (publicNotFound) {
      return (
        <main className="grid min-h-screen place-items-center bg-stone-100 px-4">
          <NotFoundPage
            isAuthenticated={false}
            onReturn={() => {
              window.history.replaceState({ traiski: true, view: "login", page: null, role: null }, "", "/");
              setPublicNotFound(false);
            }}
          />
        </main>
      );
    }

    return (
      <LoginPage
        onAuthenticate={handleAuthenticate}
        onCodeVerified={completeSignIn}
        onOpenLegal={openPublicLegalPage}
        onLogin={handleSuccessfulLogin}
      />
    );
  }

  const isKnownPage =
    legalPageNames.has(activePage) || rolePages[userRole]?.has(activePage);

  return (
    <UnsavedChangesContext.Provider value={registerUnsavedChange}>
    <TeacherDataContext.Provider value={teacherStore}>
    <StudentDataContext.Provider value={userRole === "student" ? studentStore : null}>
    <div className="min-h-screen overflow-x-hidden bg-stone-100 text-stone-800">
      {loadingMessage && <PortalLoadingScreen message={loadingMessage} />}
      <Header
        onMenuClick={() => setSidebarOpen(true)}
        menuHasNew={unreadMessages > 0 || peerHasNew}
        onNavigate={goToPage}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((current) => !current)}
        onLogout={() => setConfirmingLogout(true)}
        role={userRole}
        avatar={
          userRole === "student"
            ? studentStore.identity.avatar
            : userRole === "teacher"
              ? teacherStore.profile?.avatar ?? ""
              : ""
        }
        identity={
          userRole === "student" && studentStore.identity.name
            ? { name: studentStore.identity.name }
            : userRole === "teacher" && teacherStore.profile
            ? { name: teacherStore.profile.name }
            : undefined
        }
        onOpenNotification={openNotificationDestination}
        notifications={notifications}
        setNotifications={setNotifications}
        onArchiveNotification={archiveNotification}
        schoolMail={schoolMail}
        unreadSchoolMail={unreadSchoolMail}
        onOpenSchoolMail={openSchoolMail}
        onMarkAllSchoolMailRead={markAllSchoolMailRead}
      />
      <Sidebar
        activePage={activePage}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigate={goToPage}
        role={userRole}
        badges={menuBadges}
      />
      <main className="portal-main-shell min-h-screen min-w-0 bg-[#f5f0e9] pt-14 md:pt-16 lg:pl-64 lg:pt-20">
        <div className="mx-auto w-full min-w-0 max-w-[1800px] px-3 py-4 sm:px-5 sm:py-5 lg:px-8 lg:py-7 2xl:px-10">
          {userRole === "student" && studentStore.status.error && (
            <FeedbackBanner type="error" className="mb-5">
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {studentStore.status.error}
                <button type="button" onClick={studentStore.reload} className="font-semibold underline">
                  Try again
                </button>
              </span>
            </FeedbackBanner>
          )}
          {userRole === "teacher" && teacherStore.status.error && (
            <FeedbackBanner type="error" className="mb-5">
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {teacherStore.status.error}
                <button type="button" onClick={teacherStore.retry} className="font-semibold underline">
                  Try again
                </button>
              </span>
            </FeedbackBanner>
          )}
          {!isKnownPage ? (
            <NotFoundPage onReturn={() => goToPage("Dashboard")} />
          ) : userRole === "teacher" && teacherStore.status.loading ? (
            <FeedbackBanner type="info">Loading your classes...</FeedbackBanner>
          ) : userRole === "student" && studentStore.status.loading ? (
            <FeedbackBanner type="info">Loading your subjects...</FeedbackBanner>
          ) : userRole === "teacher" &&
            teacherClassPages.has(activePage) &&
            !teacherSubjects.length ? (
            <div className="rounded-2xl border border-stone-200 bg-white shadow-sm">
              <EmptyState
                icon={School}
                title="No classes assigned yet"
                description="An administrator assigns classes in Classes & Subjects. Your classes will appear here once you are set as a class teacher."
              />
            </div>
          ) : legalPageNames.has(activePage) ? (
            <LegalInformationPage
              documentKey={activePage}
              onBack={() => window.history.back()}
            />
          ) : activePage === "Notifications" ? (
            <NotificationsPage
              onOpenNotification={openNotificationDestination}
              notifications={notifications}
              setNotifications={setNotifications}
              archivedNotifications={archivedNotifications}
              archiveNotification={archiveNotification}
              restoreNotification={restoreNotification}
              deleteNotification={deleteNotification}
            />
          ) : activePage === "School Mail" ? (
            <SchoolMailPage onRead={refreshActivity} openMessageId={openSchoolMailId} />
          ) : userRole === "admin" ? (
            <AdminShell
              activePage={activePage}
              onNavigate={goToPage}
            />
          ) : activePage === "Dashboard" ? (
            userRole === "teacher" ? (
              <TeacherDashboard onNavigate={goToPage} onOpenClass={openTeacherClass} onOpenCalendar={openCalendar} />
            ) : (
              <Dashboard
                onNavigate={goToPage}
                onOpenCalendar={openCalendar}
              />
            )
          ) : activePage === "Messages" ? (
            <MessagesPage
              role={userRole}
              onActivity={refreshActivity}
            />
          ) : userRole === "teacher" && activePage === "Classes" ? (
            <TeacherClasses
              onOpenClass={openTeacherClass}
              initialSubjectId={selectedTeacherClass?.subject.id}
              initialSectionId={selectedTeacherClass?.section.id}
            />
          ) : userRole === "teacher" &&
            activePage === "Class Workspace" &&
            selectedTeacherClass &&
            findSection(selectedTeacherClass.subject.id, selectedTeacherClass.section.id) ? (
            <TeacherClassWorkspace
              key={`${selectedTeacherClass.subject.id}:${selectedTeacherClass.section.id}:${workspaceOpenings}`}
              subjectId={selectedTeacherClass.subject.id}
              sectionId={selectedTeacherClass.section.id}
              initialTab={selectedTeacherClassTab}
              initialAssignmentId={selectedTeacherAssignmentId}
              initialStudentId={selectedTeacherStudentId}
              onReturnToGradebook={() => goToPage("Gradebook")}
              onBack={() => goToPage("Classes")}
            />
          ) : userRole === "teacher" && activePage === "Modules" ? (
            <TeacherModules onOpenClass={openTeacherClass} />
          ) : userRole === "teacher" && activePage === "My Schedule" ? (
            <MySchedule role="teacher" />
          ) : userRole === "teacher" && activePage === "Calendar" ? (
            <TeacherCalendar
              key={selectedDate ? `${selectedDate.year}-${selectedDate.monthIndex}-${selectedDate.day}` : "today"}
              onOpenClass={openTeacherClass}
              initialSelectedDate={selectedDate}
            />
          ) : userRole === "teacher" && activePage === "Assignments" ? (
            <TeacherAssignments onOpenClass={openTeacherClass} />
          ) : userRole === "teacher" && activePage === "Students" ? (
            <TeacherStudents onOpenClass={openTeacherClass} />
          ) : userRole === "teacher" && activePage === "Gradebook" ? (
            <TeacherGradebook
              onOpenSubmission={(subject, section, assignmentId, studentId) =>
                openTeacherClass(subject, section, "Assignments", assignmentId, studentId, "Gradebook")}
            />
          ) : userRole === "teacher" && activePage === "Mastery" ? (
            <TeacherMastery onOpenClass={openTeacherClass} />
          ) : userRole === "teacher" && activePage === "Peer Learning" ? (
            <PeerLearningPage role="teacher" />
          ) : userRole === "teacher" && activePage === "Profile" ? (
            <TeacherProfile onOpenClass={openTeacherClass} />
          ) : userRole === "teacher" && activePage === "Help & Support" ? (
            <TeacherHelpSupport onNavigate={goToPage} />
          ) : userRole === "teacher" ? (
            <NotFoundPage onReturn={() => goToPage("Dashboard")} />
          ) : activePage === "My Schedule" ? (
            <MySchedule role="student" />
          ) : activePage === "Calendar" ? (
            <CalendarPage
              initialSelectedDate={selectedDate}
              onNavigate={goToPage}
              onBack={() => goToPage("Dashboard")}
            />
          ) : activePage === "Modules" ? (
            <CourseWorkspace
              key={`${selectedSubject?.code ?? "first"}:${workspaceOpenings}`}
              subjectCode={selectedSubject?.code}
              initialTab={selectedCourseTab}
              onNavigate={goToPage}
            />
          ) : activePage === "Peer Learning" ? (
            <PeerLearningPage />
          ) : activePage === "Profile" ? (
            <StudentProfile
              onNavigate={goToPage}
            />
          ) : activePage === "Help & Support" ? (
            <HelpSupportPage onNavigate={goToPage} />
          ) : (
            <NotFoundPage onReturn={() => goToPage("Dashboard")} />
          )}
        </div>
      </main>
      <ConfirmDialog
        open={Boolean(pendingNavigation)}
        title="Discard unsaved changes?"
        message="Unsaved changes will be lost."
        confirmLabel="Discard changes"
        cancelLabel="Stay on page"
        processingLabel="Leaving..."
        variant="warning"
        onCancel={() => setPendingNavigation(null)}
        onConfirm={confirmDiscardAndNavigate}
      />
      <ConfirmDialog
        open={confirmingLogout}
        title="Log out?"
        message="Are you sure you want to log out of TraiSki?"
        confirmLabel="Log out"
        cancelLabel="Stay logged in"
        variant="warning"
        onCancel={() => setConfirmingLogout(false)}
        onConfirm={() => {
          setConfirmingLogout(false);
          logOut();
        }}
      />
      <ConfirmDialog
        open={idle.warning}
        title="Are you still there?"
        message="You have not used TraiSki for a while. For your account's safety, you will be logged out in 1 minute."
        confirmLabel="Log out now"
        cancelLabel="Stay logged in"
        processingLabel="Logging out..."
        variant="warning"
        onCancel={idle.stay}
        onConfirm={signOutWhenIdle}
      />
    </div>
    </StudentDataContext.Provider>
    </TeacherDataContext.Provider>
    </UnsavedChangesContext.Provider>
  );
}

export default App;