import { useCallback, useEffect, useRef, useState } from "react";
import { School } from "lucide-react";
import API, { privacyRequiredEvent, sessionEndedEvent, setSignOutNotice } from "./utils/api";
import CalendarPage from "./pages/student/CalendarPage";
import CourseWorkspace from "./pages/student/CourseWorkspace";
import Dashboard from "./pages/student/Dashboard";
import Header from "./components/Header";
import HelpSupportPage from "./pages/student/HelpSupportPage";
import LoginPage from "./components/LoginPage";
import ChangePasswordPage from "./components/ChangePasswordPage";
import LinkAuthenticatorPage from "./components/LinkAuthenticatorPage";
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
import { portalPath, slug, stateFromPath } from "./utils/portalHistory";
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
      mustChangePassword: Boolean(user.mustChangePassword),
      mustAcceptPrivacy: Boolean(user.mustAcceptPrivacy),
    };
  } catch {
    return null;
  }
}

// The portal page this tab showed before a refresh (kept in its history entry).
function readSavedPortalView(signIn) {
  if (!signIn || signIn.mustChangePassword) return null;
  // A refresh keeps the history entry; a copied link or a new tab only has the address.
  const view = window.history.state?.traiski
    ? window.history.state
    : stateFromPath(window.location.pathname, signIn.role, [...(rolePages[signIn.role] ?? []), ...legalPageNames]);
  if (!view?.traiski || view.view !== "portal" || view.role !== signIn.role) return null;
  if (!rolePages[signIn.role]?.has(view.page) && !legalPageNames.has(view.page)) return null;
  return view;
}

// The saved user waiting to agree to the Privacy Notice, as the consent page needs it.
function savedConsentAccount() {
  try {
    const user = JSON.parse(localStorage.getItem("user") ?? "null");
    if (!user?.role) return null;
    return {
      account: user.username || user.email,
      role: user.role.toLowerCase(),
      mustLinkAuthenticator: Boolean(user.mustLinkAuthenticator),
      authenticatorGrace: user.authenticatorGrace ?? null,
      authenticatorAlternatives: user.authenticatorAlternatives ?? null,
    };
  } catch {
    return null;
  }
}

function App() {
  const [savedSignIn] = useState(readSavedSignIn);
  const [savedView] = useState(() => readSavedPortalView(savedSignIn));
  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(savedSignIn && !savedSignIn.mustChangePassword && !savedSignIn.mustLinkAuthenticator && !savedSignIn.mustAcceptPrivacy),
  );
  const [userRole, setUserRole] = useState(savedSignIn?.role ?? "student");
  const [activePage, setActivePage] = useState(
    savedView?.page === "Class Workspace" ? "Classes" : savedView?.page ?? "Dashboard",
  );
  const [publicLegalPage, setPublicLegalPage] = useState(null);
  // An account that must link an authenticator app before the portal opens
  // (OTP_CHANNEL=authenticator); the server allows nothing else until then.
  const [pendingLinkAccount, setPendingLinkAccount] = useState(() =>
    savedSignIn?.mustLinkAuthenticator && !savedSignIn.mustChangePassword
      ? { account: savedSignIn.username, role: savedSignIn.role, authenticatorGrace: savedSignIn.authenticatorGrace ?? null, authenticatorAlternatives: savedSignIn.authenticatorAlternatives ?? null }
      : null,
  );
  const [pendingPasswordAccount, setPendingPasswordAccount] = useState(
    savedSignIn?.mustChangePassword ? savedSignIn : null,
  );
  // An account that must agree to the Privacy Notice and Terms of Use first
  // (after a required password change, before linking an authenticator app).
  const [pendingConsentAccount, setPendingConsentAccount] = useState(() =>
    savedSignIn?.mustAcceptPrivacy && !savedSignIn.mustChangePassword ? savedConsentAccount() : null,
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(
    savedView?.page === "Calendar" ? savedView.selectedDate ?? null : null,
  );
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedCourseTab, setSelectedCourseTab] = useState(
    savedView?.page === "Modules" ? savedView.courseTab ?? "Modules" : "Modules",
  );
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
  const { notifications, setNotifications, unreadMessages, unreadSchoolMail, peerHasNew, markPeerSeen, refreshActivity } =
    usePortalActivity(sessionKey, { withMessages: userRole !== "admin" });
  // Menu badges: unread School Mail for everyone; unread chats and new Peer
  // Learning activity for students and teachers.
  const menuBadges = userRole === "admin"
    ? { "School Mail": unreadSchoolMail }
    : { Messages: unreadMessages, "Peer Learning": peerHasNew, "School Mail": unreadSchoolMail };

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

  // Signs this tab out without touching the browser's history (the saved
  // sign-in was rejected, or another tab logged out).
  const endSession = useCallback(() => {
    clearSavedSignIn();
    setPendingRestore(null);
    setPendingPasswordAccount(null);
    setPendingLinkAccount(null);
    setPendingConsentAccount(null);
    setSidebarOpen(false);
    setIsAuthenticated(false);
    window.history.replaceState(
      { traiski: true, view: "login", page: null, role: null },
      "",
      "/",
    );
  }, []);

  // A saved sign-in may have expired (tokens last a day): check it once.
  useEffect(() => {
    if (!savedSignIn) return;
    API.get("/auth/me").catch((error) => {
      const status = error.response?.status;
      if (status === 401 || status === 403) endSession();
    });
  }, [savedSignIn, endSession]);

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
      const account = savedConsentAccount();
      if (!account) return;
      setPendingConsentAccount((current) => current ?? account);
      setIsAuthenticated(false);
    };
    window.addEventListener("storage", followOtherTab);
    window.addEventListener(sessionEndedEvent, endSession);
    window.addEventListener(privacyRequiredEvent, askConsent);
    return () => {
      window.removeEventListener("storage", followOtherTab);
      window.removeEventListener(sessionEndedEvent, endSession);
      window.removeEventListener(privacyRequiredEvent, askConsent);
    };
  }, [endSession]);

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

  const showPortalLoading = (message = "Getting things ready") => {
    if (loadingTimerRef.current) window.clearTimeout(loadingTimerRef.current);
    setLoadingMessage(message);
    loadingTimerRef.current = window.setTimeout(() => {
      setLoadingMessage(null);
      loadingTimerRef.current = null;
    }, 550);
  };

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
    saveSignIn(user, remember);
    return {
      id: user.user_id ?? user.id,
      account: user.username || user.email || identifier,
      role: user.role ? user.role.toLowerCase() : "student",
      mustChangePassword: user.mustChangePassword || false,
      mustLinkAuthenticator: user.mustLinkAuthenticator || false,
      mustAcceptPrivacy: user.mustAcceptPrivacy || false,
      authenticatorGrace: user.authenticatorGrace ?? null,
      authenticatorAlternatives: user.authenticatorAlternatives ?? null,
    };
  };

  // Signs in through the backend; every account lives in the database.
  // ownerOnly: the hidden "System owner login" pop-up. The server accepts the
  // Super Admin only there, and only the Super Admin there; anything else
  // gets the wrong-password answer.
  const handleAuthenticate = async (identifier, password, remember = false, { ownerOnly = false } = {}) => {
    try {
      const response = await API.post(ownerOnly ? "/auth/owner-login" : "/auth/login", {
        username: identifier.trim(),
        password: password,
        remember,
      });

      // A right password leads to the second step: a code texted to the
      // user's phone (components/SignInCodeStep.jsx).
      if (response.data?.data?.two_step) {
        return { ok: false, twoStep: response.data.data, message: response.data.message };
      }

      // Backend responds with { success, message, data: { user } } and sets
      // the sign-in cookie.
      const { user } = response.data?.data ?? {};

      if (!user) {
        return {
          ok: false,
          field: "none",
          message: messages.connection,
        };
      }

      return { ok: true, account: completeSignIn(user, identifier, remember) };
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

  const saveRequiredPassword = async (newPassword) => {
    if (!pendingPasswordAccount) return;
    try {
      // Changing the password ends older sign-ins; the server sets a new
      // cookie for this one.
      await API.post("/auth/change-password", {
        new_password: newPassword,
        remember: localStorage.getItem(rememberKey) === "1",
      });
      const user = JSON.parse(localStorage.getItem("user") ?? "{}");
      localStorage.setItem("user", JSON.stringify({ ...user, mustChangePassword: false }));
    } catch (error) {
      throw new Error(
        error.response?.data?.message ||
          messages.connection,
        { cause: error },
      );
    }
  };

  const enterPortal = (role) => {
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
  };

  const handleSuccessfulLogin = (account) => {
    setSignIn((current) => ({
      accountId: account.id,
      count: (current?.count ?? 0) + 1,
    }));
    if (account.mustChangePassword) {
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
    if (account.mustAcceptPrivacy) {
      setPendingConsentAccount(account);
      return;
    }
    if (account.mustLinkAuthenticator) {
      setPendingLinkAccount(account);
      return;
    }

    enterPortal(account.role);
  };

  // Agreed to the Privacy Notice and Terms of Use: link an authenticator app
  // next when required, else the portal opens.
  const finishConsent = () => {
    const account = pendingConsentAccount;
    try {
      const user = JSON.parse(localStorage.getItem("user") ?? "{}");
      localStorage.setItem("user", JSON.stringify({ ...user, mustAcceptPrivacy: false }));
    } catch {
      // the next step still opens
    }
    setPendingConsentAccount(null);
    if (account?.mustLinkAuthenticator) {
      setPendingLinkAccount({
        account: account.account,
        role: account.role,
        authenticatorGrace: account.authenticatorGrace ?? null,
        authenticatorAlternatives: account.authenticatorAlternatives ?? null,
      });
      return;
    }
    enterPortal(account?.role ?? userRole);
  };

  // The authenticator app is linked: the portal opens.
  const finishLinking = () => {
    const role = pendingLinkAccount?.role;
    try {
      const user = JSON.parse(localStorage.getItem("user") ?? "{}");
      localStorage.setItem("user", JSON.stringify({ ...user, mustLinkAuthenticator: false }));
    } catch {
      // the portal still opens
    }
    setPendingLinkAccount(null);
    enterPortal(role);
  };

  const goToPage = (page, subject, courseTab = "Modules") => requestNavigation(() => {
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
          onContinue={() => {
            // After the new password: agree to the Privacy Notice first when required.
            if (pendingPasswordAccount.mustAcceptPrivacy) {
              setPendingConsentAccount({
                ...pendingPasswordAccount,
                account: pendingPasswordAccount.account ?? pendingPasswordAccount.username,
              });
              setPendingPasswordAccount(null);
              return;
            }
            // Then an account without an authenticator app links one.
            if (pendingPasswordAccount.mustLinkAuthenticator) {
              setPendingLinkAccount({
                account: pendingPasswordAccount.account ?? pendingPasswordAccount.username,
                role: pendingPasswordAccount.role,
                authenticatorGrace: pendingPasswordAccount.authenticatorGrace ?? null,
                authenticatorAlternatives: pendingPasswordAccount.authenticatorAlternatives ?? null,
              });
              setPendingPasswordAccount(null);
              return;
            }
            enterPortal(pendingPasswordAccount.role);
          }}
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
        menuHasNew={unreadMessages > 0 || peerHasNew || unreadSchoolMail > 0}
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
            />
          ) : activePage === "School Mail" ? (
            <SchoolMailPage onRead={refreshActivity} />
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