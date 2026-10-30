// Where the user is in the portal (page, a subject's tab, an open lesson or
// assignment, a class's tab, a conversation...) is kept in the browser's
// history entry, and the address bar mirrors it. Back and Forward, a refresh
// and a copied link then return to the same place.
//
// History entry fields (besides traiski / view / page / role):
//   student subject: subjectCode, courseTab, lessonId, assignmentId
//   teacher class:   teacherSubjectId, teacherSectionId, teacherClassTab,
//                    teacherAssignmentId, teacherStudentId, teacherReviewFrom,
//                    teacherLessonId
//   messages:        conversationId
//   child: true when the entry was opened from the one before it (a lesson
//          from its module list...), so the page's own Back link can simply
//          go one step back.

export const slug = (text) =>
  String(text ?? "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const studentCourseTabs = ["Modules", "Assignments", "My Mastery", "Classmates", "Teacher"];
export const teacherClassTabs = ["Overview", "Students", "Assignments", "Grades", "Modules", "Announcements"];

// What an address that leads nowhere opens (App.jsx shows the 404 page);
// the entry keeps the address as typed in `path`.
export const notFoundPage = "Page Not Found";

// The address for a history entry, e.g. /subjects/ELS/assignments/assignment/40.
export function portalPath(state) {
  if (state?.traiski && state.view === "portal" && state.page === notFoundPage) return state.path || "/";
  if (!state?.traiski || state.view !== "portal" || !state.page || state.page === "Dashboard") return "/";
  if (state.page === "Modules" && state.subjectCode) {
    let path = `/subjects/${encodeURIComponent(state.subjectCode)}/${slug(state.courseTab ?? "Modules")}`;
    if (state.lessonId) path += `/lesson/${state.lessonId}`;
    if (state.assignmentId) path += `/assignment/${state.assignmentId}`;
    return path;
  }
  if (state.page === "Class Workspace" && state.teacherSectionId) {
    let path = `/classes/${state.teacherSubjectId}/${state.teacherSectionId}/${slug(state.teacherClassTab ?? "Overview")}`;
    if (state.teacherLessonId) path += `/lesson/${state.teacherLessonId}`;
    // On the Modules tab the id is a module to scroll to (from the Modules page).
    if (state.teacherAssignmentId) path += `/${state.teacherClassTab === "Modules" ? "module" : "assignment"}/${state.teacherAssignmentId}`;
    if (state.teacherStudentId) path += `/student/${state.teacherStudentId}`;
    return path;
  }
  if (state.page === "Messages" && state.conversationId) return `/messages/${state.conversationId}`;
  return `/${slug(state.page)}`;
}

// The history entry an address stands for (a copied link, or a new tab).
// `pages`: the pages this role may open. An address that is not one of them
// (a typo, an old link, another role's page) opens notFoundPage.
export function stateFromPath(pathname, role, pages) {
  const parts = String(pathname ?? "/").split("/").filter(Boolean).map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });
  const state = { traiski: true, view: "portal", role, page: "Dashboard" };
  const notFound = { ...state, page: notFoundPage, path: String(pathname ?? "/") };
  if (!parts.length) return state;
  const number = (value) => (/^\d+$/.test(value ?? "") ? Number(value) : null);
  // "lesson/12/assignment/40" -> { lesson: 12, assignment: 40 }, or null when
  // a name is not one of `names` or a value is not a number.
  const pairs = (rest, names) => {
    if (rest.length % 2) return null;
    const found = {};
    for (let index = 0; index < rest.length; index += 2) {
      if (!names.includes(rest[index]) || number(rest[index + 1]) === null) return null;
      found[rest[index]] = number(rest[index + 1]);
    }
    return found;
  };

  if (parts[0] === "subjects" && role === "student" && parts[1]) {
    const courseTab = parts[2] === undefined ? "Modules" : studentCourseTabs.find((tab) => slug(tab) === parts[2]);
    const extra = pairs(parts.slice(3), ["lesson", "assignment"]);
    if (!courseTab || !extra) return notFound;
    return {
      ...state,
      page: "Modules",
      subjectCode: parts[1],
      courseTab,
      lessonId: extra.lesson ?? null,
      assignmentId: extra.assignment ?? null,
    };
  }
  if (parts[0] === "classes" && role === "teacher" && number(parts[1]) && number(parts[2])) {
    const teacherClassTab = parts[3] === undefined ? "Overview" : teacherClassTabs.find((tab) => slug(tab) === parts[3]);
    const extra = pairs(parts.slice(4), ["lesson", "assignment", "module", "student"]);
    if (!teacherClassTab || !extra) return notFound;
    return {
      ...state,
      page: "Class Workspace",
      teacherSubjectId: number(parts[1]),
      teacherSectionId: number(parts[2]),
      teacherClassTab,
      teacherLessonId: extra.lesson ?? null,
      teacherAssignmentId: extra.assignment ?? extra.module ?? null,
      teacherStudentId: extra.student ?? null,
    };
  }
  if (parts[0] === "messages" && pages.includes("Messages")) {
    if (parts.length > 2 || (parts[1] !== undefined && number(parts[1]) === null)) return notFound;
    return { ...state, page: "Messages", conversationId: number(parts[1]) };
  }
  const page = parts.length === 1 ? pages.find((item) => slug(item) === parts[0]) : null;
  return page ? { ...state, page } : notFound;
}

// Records a move inside the current page. mode: "push" (a new step, such as
// another tab), "child" (opening something from a list; the page's Back link
// returns with one step back) or "replace" (the same step, e.g. the next lesson).
export function recordView(patch, mode = "push") {
  const current = window.history.state ?? {};
  const next = {
    ...current,
    ...patch,
    child: mode === "child" ? true : mode === "replace" ? Boolean(current.child) : false,
  };
  const method = mode === "replace" ? "replaceState" : "pushState";
  window.history[method](next, "", portalPath(next));
}

// A page's own Back link: one step back when the view was opened from its
// parent, otherwise (a refresh or a copied link) straight to the parent.
export function viewBack(goToParent) {
  if (window.history.state?.child) window.history.back();
  else goToParent();
}

// The current history entry when it belongs to `page` (and the given fields
// match, e.g. the same subject), else null.
export function currentView(page, match = {}) {
  const state = window.history.state;
  if (!state?.traiski || state.page !== page) return null;
  return Object.entries(match).every(([key, value]) => state[key] === value) ? state : null;
}
