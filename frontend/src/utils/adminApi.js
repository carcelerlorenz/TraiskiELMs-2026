import API from "./api";
import { formatDateTime } from "./dateTime";
import { localMobile, toMobile } from "./phone";
import { fullName, schoolDomain } from "./accountHelpers";
import { messages } from "./messages.js";
import { adminDisplayName, isAdminRole } from "./accountForm.js";

// Admin portal <-> backend. Database rows come back in snake_case; the admin
// pages render the camelCase shapes below, so all mapping lives here.

const capitalize = (value = "") =>
  value ? value[0].toUpperCase() + value.slice(1).toLowerCase() : value;

export function formatTimestamp(value) {
  if (!value) return "Never";
  return formatDateTime(value);
}

// Turns an axios error into a message the admin can act on.
export function apiErrorMessage(error, fallback = messages.connection) {
  if (!error?.response) {
    return messages.connection;
  }
  if (error.response.status === 401 || error.response.status === 403) {
    return error.response.data?.message || messages.sessionExpired;
  }
  return error.response.data?.message || fallback;
}

// "Juan Dela Cruz" -> Juan / Dela Cruz: a surname may start with a particle.
const surnameParticles = new Set(["de", "del", "dela", "della", "delos", "las", "los", "san", "santa", "sta", "sto", "santo", "di", "da", "van", "von"]);
export function splitName(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  let start = parts.length - 1;
  for (let index = 1; index < parts.length - 1; index += 1) {
    if (surnameParticles.has(parts[index].toLowerCase().replace(".", ""))) {
      start = index;
      break;
    }
  }
  return {
    first_name: parts.slice(0, start).join(" "),
    last_name: parts.slice(start).join(" "),
  };
}

export const userKey = (userId) => (userId ? `USR-${userId}` : "");
const userIdFromKey = (key) => (key ? Number(String(key).replace("USR-", "")) : null);

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Where an account is placed comes from the class lists (Classes & Subjects):
// a student's sections and subjects, a teacher's classes and subjects plus
// their advisory section.
function placement(row, role) {
  // Administrators: their position, and Super Admin or Admin.
  if (role === "Admin") {
    return {
      className: row.position || "No position set",
      assignment: row.is_owner ? "Super Admin" : "Administrator",
    };
  }
  if (role === "Teacher") {
    const classes = Number(row.taught_class_count ?? 0);
    return {
      className: [row.class_name, classes ? count(classes, "class", "classes") : "No classes yet"].filter(Boolean).join(" • "),
      assignment: row.taught_subjects || "No subjects assigned",
    };
  }
  const subjects = Number(row.enrolled_subject_count ?? 0);
  return {
    className: row.enrolled_sections || "Not enrolled",
    assignment: subjects ? `${count(subjects, "subject", "subjects")} enrolled` : "No enrolled subjects",
  };
}

export function toUser(row) {
  const role = capitalize(row.role);
  return {
    ...placement(row, role),
    advisory: role === "Teacher" ? row.class_name ?? "" : "",
    lrn: role === "Student" ? row.lrn ?? "" : "",
    employeeId: role === "Teacher" ? row.employee_id ?? "" : "",
    // An administrator's position ("ICT Coordinator"), optional.
    position: role === "Admin" ? row.position ?? "" : "",
    id: userKey(row.user_id),
    dbId: row.user_id,
    // Shown in the user list with the middle initial and the suffix:
    // "Juan S. Dela Cruz Jr."; parts saved as N/A are left out.
    name: fullName({
      firstName: row.first_name,
      middleName: row.middle_name,
      lastName: row.last_name,
      suffix: row.suffix,
    }, { initial: true }),
    fullName: fullName({
      firstName: row.first_name,
      middleName: row.middle_name,
      lastName: row.last_name,
      suffix: row.suffix,
    }),
    firstName: row.first_name ?? "",
    middleName: row.middle_name ?? "",
    lastName: row.last_name ?? "",
    suffix: row.suffix ?? "",
    birthdate: row.birthdate ? String(row.birthdate).slice(0, 10) : "",
    sex: row.sex ?? "",
    gmail: row.recovery_email ?? "",
    email: row.email ?? "",
    username: row.username ?? "",
    role,
    // An inactive account is an archived one (Records > Archived Accounts).
    status: row.status === "inactive" ? "Archived" : "Active",
    contactNumber: row.contact_number ?? "",
    address: row.address ?? "",
    guardianName: row.guardian_name ?? "",
    guardianContact: row.guardian_contact ?? "",
    mustChangePassword: Boolean(row.must_change_password),
    lockedUntil: row.locked_until ?? null,
    isOwner: Boolean(row.is_owner),
    authenticatorLinked: Boolean(row.totp_enabled_at),
    passwordUpdatedAt: formatTimestamp(row.password_updated_at),
    // Only the Super Admin receives login data (null: not shown).
    lastActive: !("last_login_at" in row)
      ? null
      : row.last_login_at
        ? [formatTimestamp(row.last_login_at), row.last_login_device, row.last_login_ip].filter(Boolean).join(" · ")
        : "Not logged in yet",
  };
}

function userPayload(user) {
  // The account form edits first and last name and the part of the school
  // email before the @; older callers pass the full name and email.
  // Administrators have no name: the position, or the username, stands for it.
  const names = isAdminRole(user.role)
    ? { first_name: adminDisplayName(user), middle_name: "", last_name: "", suffix: "" }
    : user.firstName !== undefined
    ? {
      first_name: user.firstName.trim(),
      // N/A is sent as "": the server keeps it as NULL.
      middle_name: (user.middleName ?? "").trim(),
      last_name: user.lastName.trim(),
      suffix: (user.suffix ?? "").trim(),
    }
    : splitName(user.name);
  return {
    ...names,
    email: user.emailName !== undefined ? `${user.emailName.trim()}@${schoolDomain}` : user.email.trim(),
    username: user.username.trim(),
    // A Super Admin is an admin account that is also a System Owner.
    role: user.role === "Super Admin" ? "admin" : user.role.toLowerCase(),
    super_admin: user.role === "Super Admin",
    status: user.status === "Archived" ? "inactive" : "active",
    class_name: user.role === "Teacher" ? user.advisory?.trim() ?? "" : "",
    // The form warned that the chosen section's adviser is replaced.
    replace_adviser: user.role === "Teacher" && Boolean(user.replaceAdviser),
    lrn: user.role === "Student" ? (user.lrn ?? "").replace(/\s+/g, "") : "",
    // Employee IDs are no longer asked for.
    employee_id: "",
    position: isAdminRole(user.role) ? (user.position ?? "").trim() : "",
    // Administrators have no birthdate or sex on file.
    birthdate: isAdminRole(user.role) ? "" : user.birthdate ?? "",
    sex: isAdminRole(user.role) ? "" : (user.sex ?? "").toLowerCase(),
    recovery_email: (user.gmail ?? "").trim().toLowerCase(),
    contact_number: toMobile(localMobile(user.contactNumber)),
    address: user.address,
    guardian_name: user.guardianName,
    guardian_contact: toMobile(localMobile(user.guardianContact)),
  };
}

export function toSubject(row) {
  return {
    id: row.subject_id,
    code: row.subject_code,
    name: row.subject_name,
    gradeLevel: row.grade_level ?? "",
    description: row.description ?? "",
    status: capitalize(row.status ?? "active"),
  };
}

export function toClass(row) {
  return {
    id: row.class_id,
    name: row.name,
    subjectId: row.subject_id,
    teacherId: userKey(row.teacher_id),
    coTeachers: row.co_teacher_names ?? "",
    schedule: row.schedule ?? "",
    studentIds: (row.student_ids ?? []).map(userKey),
    status: capitalize(row.status ?? "active"),
  };
}

export function toContent(row) {
  return {
    id: `${row.source}-${row.content_id}`,
    source: row.source,
    contentId: row.content_id,
    type: row.type,
    title: row.title,
    subject: row.subject_name,
    className: row.class_names || "No sections yet",
    author: row.author_name ?? "Unknown",
    progress: row.progress,
    status: capitalize(row.status),
    updated: formatTimestamp(row.updated_at),
  };
}

export function toAnnouncement(row) {
  return {
    id: row.announcement_id,
    title: row.title,
    message: row.content,
    audience: row.audience,
    classId: row.class_id,
    author: row.author_name ?? "System Administrator",
    postedAt: formatTimestamp(row.created_at),
    status: capitalize(row.status ?? "published"),
  };
}

const concernStatus = { open: "Open", in_progress: "In progress", resolved: "Resolved" };
const concernStatusValue = { Open: "open", "In progress": "in_progress", Resolved: "resolved" };

export function toConcern(row) {
  return {
    id: `SUP-${row.concern_id}`,
    dbId: row.concern_id,
    requester: row.requester_name,
    role: capitalize(row.requester_role),
    category: row.category,
    subject: row.subject,
    details: row.details ?? "",
    priority: capitalize(row.priority),
    status: concernStatus[row.status] ?? "Open",
    created: formatTimestamp(row.created_at),
  };
}

function toReport(row) {
  return {
    id: row.report_id,
    reporter: row.reporter_name ?? "Unknown",
    reason: row.reason ?? "",
    details: row.reason ?? "",
    created: formatTimestamp(row.created_at),
    status: row.status === "resolved" ? "Resolved" : "Open",
  };
}

// "Reported" is not stored; it means visible with at least one open report.
function moderationStatus(status, reports) {
  if (status === "pending") return "Waiting for approval";
  if (status === "rejected") return "Declined";
  if (status === "archived") return "Archived";
  if (status === "hidden") return "Hidden";
  return reports.some((report) => report.status !== "Resolved") ? "Reported" : "Visible";
}

export function toPeerPost(row) {
  const reportEntries = row.reports.map(toReport);
  return {
    id: row.discussion_id,
    author: row.author_name ?? "Unknown",
    subject: row.subject_name,
    title: row.title,
    body: row.content,
    status: moderationStatus(row.status, reportEntries),
    reports: reportEntries.filter((report) => report.status !== "Resolved").length,
    reportEntries,
    reviewNote: row.review_note ?? null,
    created: formatTimestamp(row.created_at),
    comments: row.replies.map((reply) => {
      const replyReports = reply.reports.map(toReport);
      return {
        id: reply.reply_id,
        author: reply.author_name ?? "Unknown",
        body: reply.content,
        status: moderationStatus(reply.status, replyReports),
        reportEntries: replyReports,
        approvedBy: reply.approved_by_name ?? null,
      };
    }),
  };
}

export function toBlockedWord(row) {
  return {
    id: row.word_id,
    word: row.word,
    language: row.language,
    addedBy: row.added_by ?? "",
  };
}

export function toLog(row) {
  return {
    id: row.log_id,
    action: row.action,
    target: row.target ?? "",
    actor: row.actor_name,
    timestamp: formatTimestamp(row.created_at),
    category: row.category,
    // "Phone · Chrome on Android · 180.190.175.158" (older entries have none)
    origin: [row.device, row.ip_address].filter(Boolean).join(" · "),
  };
}

const rows = (response) => response.data?.data ?? [];

// The Teaching activity report (Reports & Logs), loaded only on that page.
export const teachingActivityRequest = () =>
  API.get("/admin/teaching-activity").then((r) =>
    rows(r).map((row) => ({
      classId: row.class_id,
      teacherName: row.teacher_name ?? "",
      subject: row.subject_name,
      section: row.section,
      students: row.students,
      modulesTotal: row.modules_total,
      modulesPublished: row.modules_published,
      modulePeriods: row.module_periods ?? [],
      assignmentsGiven: row.assignments_given,
      assignmentsNotGiven: row.assignments_not_given,
      waiting: row.waiting,
      waitingOverWeek: row.waiting_over_week,
      gradingDays: row.grading_days,
      progress: row.progress,
    })),
  );

// Loaders, one per admin resource.
export const adminLoaders = {
  // Every account the server lets this admin see: students, teachers and
  // administrators (the Super Admin accounts only for a Super Admin).
  users: () => API.get("/users").then((r) => rows(r).map(toUser)),
  subjects: () => API.get("/subjects").then((r) => rows(r).map(toSubject)),
  classes: () => API.get("/classes").then((r) => rows(r).map(toClass)),
  content: () => API.get("/admin/content").then((r) => rows(r).map(toContent)),
  announcements: () => API.get("/announcements").then((r) => rows(r).map(toAnnouncement)),
  concerns: () => API.get("/support-concerns").then((r) => rows(r).map(toConcern)),
  peerPosts: () => API.get("/admin/discussions").then((r) => rows(r).map(toPeerPost)),
  blockedWords: () => API.get("/admin/blocked-words").then((r) => rows(r).map(toBlockedWord)),
  logs: () => API.get("/admin/logs").then((r) => rows(r).map(toLog)),
};

// Writes. Each returns the axios promise; the store reloads what changed.
export const adminRequests = {
  // One account with its ID photo (the list leaves photos out to stay small).
  getUser: (userId) => API.get(`/users/${userId}`).then((response) => response.data.data),
  setUserPhoto: (userId, photo) => API.put(`/users/${userId}/photo`, { photo }),
  // New accounts start with a temporary password the person changes at first
  // sign-in. Students: the server makes it (last name + LRN) and sends it
  // back once; teachers and admins: the random one sent here.
  createUser: (user) =>
    API.post("/users", { ...userPayload(user), password: user.password, must_change_password: true }).then((response) => response.data),
  updateUser: (user) => API.put(`/users/${user.dbId}`, userPayload(user)),
  // Which of username / email / contact another account already uses (while typing).
  // params: { username, email, contact, gmail, exclude }
  checkAccount: (params) => API.get("/users/check", { params }).then((response) => response.data.data),
  setUserStatus: (user, status) =>
    API.put(`/users/${user.dbId}`, { ...userPayload({ ...user, status }), profile: false }),
  // preview: check every row without saving anything.
  importUsers: (rows, preview) => API.post("/users/import", { rows, preview }),
  // Batch registration: up to 50 students from the account form, made when
  // the Super Admin approves. A refused batch answers with problems by row.
  batches: () => API.get("/users/batches").then((response) => response.data.data),
  requestBatch: (drafts, note) =>
    API.post("/users/batches", { rows: drafts.map((draft) => userPayload({ ...draft, role: "Student", status: "Active" })), note }).then((response) => response.data),
  approveBatch: (id) => API.post(`/users/batches/${id}/approve`).then((response) => response.data),
  rejectBatch: (id, note) => API.post(`/users/batches/${id}/reject`, { note }).then((response) => response.data),
  // Takes a decided batch off the list (the record is kept).
  closeBatch: (id) => API.post(`/users/batches/${id}/close`).then((response) => response.data),
  // The sections a teacher's advisory is chosen from, with their advisers.
  advisorySections: () => API.get("/users/advisory-sections").then((response) => response.data.data),
  enrollSection: (section, studentIds) =>
    API.post("/classes/sections/enroll", { section, student_ids: studentIds.map(userIdFromKey) }),
  removeFromSection: (section, studentIds) =>
    API.post("/classes/sections/remove", { section, student_ids: studentIds.map(userIdFromKey) }),
  unlockUser: (user) => API.post(`/users/${user.dbId}/unlock`),
  deleteUser: (user) => API.delete(`/users/${user.dbId}`),
  // Records: archived (never deleted) accounts and subjects.
  archivedAccounts: () => API.get("/admin/archives/accounts").then((response) => response.data.data),
  // Restoring asks for the admin's 6-digit restore PIN.
  restoreAccount: (userId, pin) => API.post(`/admin/archives/accounts/${userId}/restore`, { restore_pin: pin }).then((response) => response.data),
  // Super Admin only: what a permanent delete will do ("delete" or "anonymize"), then the delete itself.
  accountDeletionCheck: (userId) => API.get(`/admin/archives/accounts/${userId}/delete`).then((response) => response.data.data),
  deleteAccount: (userId, username) => API.delete(`/admin/archives/accounts/${userId}`, { data: { username } }).then((response) => response.data),
  archivedSubjects: () => API.get("/admin/archives/subjects").then((response) => response.data.data),
  restoreSubject: (subjectId, pin) => API.post(`/admin/archives/subjects/${subjectId}/restore`, { restore_pin: pin }).then((response) => response.data),
  // Classes & Subjects ⋮ → Archive, and Records > Archived Classes & Subjects.
  // type: "Section" (id = its name), "Class" or "Subject".
  archivedItems: () => API.get("/admin/archives/items").then((response) => response.data.data),
  archiveItem: (type, id) => API.post("/admin/archives/archive", { type, id }).then((response) => response.data),
  restoreItem: (type, id, pin) => API.post("/admin/archives/restore", { type, id, restore_pin: pin }).then((response) => response.data),
  restorePinStatus: () => API.get("/admin/restore-pin").then((response) => response.data.data),
  setRestorePin: (pin, password) => API.post("/admin/restore-pin", { pin, password }).then((response) => response.data),
  // Classes & Subjects > Schedule (id: an existing slot, or empty for a new one).
  schedule: (section) => API.get("/admin/schedule", { params: { section } }).then((response) => response.data.data),
  saveSlot: (id, slot) => (id ? API.put(`/admin/schedule/${id}`, slot) : API.post("/admin/schedule", slot)).then((response) => response.data),
  deleteSlot: (id) => API.delete(`/admin/schedule/${id}`).then((response) => response.data),
  // Dashboard > Cloud storage: how full the server's storage is.
  storage: () => API.get("/admin/storage").then((response) => response.data.data),
  // Freeing storage: an admin asks to remove old backups, the Super Admin decides.
  storageCleanup: () => API.get("/admin/storage/cleanup").then((response) => response.data.data),
  requestStorageCleanup: (keepNewest, reason) => API.post("/admin/storage/cleanup", { keep_newest: keepNewest, reason }).then((response) => response.data),
  approveStorageCleanup: (id) => API.post(`/admin/storage/cleanup/${id}/approve`).then((response) => response.data),
  rejectStorageCleanup: (id, note) => API.post(`/admin/storage/cleanup/${id}/reject`, { note }).then((response) => response.data),
  // People and classes > Grading Periods.
  gradingPeriods: () => API.get("/admin/grading-periods").then((response) => response.data.data),
  saveGradingPeriods: (periods) => API.put("/admin/grading-periods", { periods }).then((response) => response.data),
  removeAuthenticator: (user) => API.post(`/users/${user.dbId}/authenticator/remove`),
  // fromName: the server builds the password from the person's own name and
  // sends nothing of its own; otherwise the typed one is used.
  resetPassword: (user, password, forceChange, fromName = false) =>
    API.post(`/users/${user.dbId}/reset-password`, {
      ...(fromName ? { from_name: true } : { new_password: password }),
      must_change_password: forceChange,
    }),

  saveSubject: (subject) => {
    const payload = {
      subject_code: subject.code.trim(),
      subject_name: subject.name.trim(),
      grade_level: subject.gradeLevel,
      description: subject.description,
      status: subject.status.toLowerCase(),
    };
    return subject.id
      ? API.put(`/subjects/${subject.id}`, payload)
      : API.post("/subjects", payload);
  },

  createSection: (name, group, classes) => API.post("/classes/sections", { name, grade_level: group, classes }),

  saveClass: (classRecord) => {
    const payload = {
      name: classRecord.name.trim(),
      subject_id: Number(classRecord.subjectId),
      teacher_id: userIdFromKey(classRecord.teacherId),
      schedule: classRecord.schedule,
      status: classRecord.status.toLowerCase(),
      student_ids: classRecord.studentIds.map(userIdFromKey),
    };
    return classRecord.id
      ? API.put(`/classes/${classRecord.id}`, payload)
      : API.post("/classes", payload);
  },

  setContentStatus: (item, status) =>
    API.patch(`/admin/content/${item.source}/${item.contentId}/status`, {
      status: status.toLowerCase(),
    }),

  postAnnouncement: (announcement) =>
    API.post("/announcements", {
      title: announcement.title,
      content: announcement.message,
      audience: announcement.audience,
      class_id: announcement.classId ? Number(announcement.classId) : null,
    }),

  updateConcern: (concern, status) =>
    API.patch(`/support-concerns/${concern.dbId}/status`, {
      status: concernStatusValue[status],
    }),

  moderatePost: (postId, status) =>
    API.patch(`/admin/discussions/${postId}/status`, { status: status.toLowerCase() }),

  // decision: "approve" | "decline" (with a reason)
  reviewPost: (postId, decision, note = "") =>
    API.patch(`/admin/discussions/${postId}/review`, { decision, note }),
  moderateComment: (commentId, status) =>
    API.patch(`/admin/discussion-replies/${commentId}/status`, { status: status.toLowerCase() }),

  addBlockedWord: (word, language) => API.post("/admin/blocked-words", { word, language }),
  removeBlockedWord: (wordId) => API.delete(`/admin/blocked-words/${wordId}`),
};
