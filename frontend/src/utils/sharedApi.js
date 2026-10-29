import API from "./api";
import { apiErrorMessage } from "./adminApi";

// Requests shared by the student and teacher portals: notifications,
// messages, peer learning, and submitted-file downloads.

export const notificationRequests = {
  list: () => API.get("/notifications").then((response) => response.data.data),
  setRead: (id, isRead) => API.patch(`/notifications/${id}/read`, { is_read: isRead }),
  markAllRead: () => API.patch("/notifications/read-all"),
  // The trash icon: moved to the Archive, not removed. `archived: false` puts
  // it back.
  setArchived: (id, archived) => API.patch(`/notifications/${id}/archive`, { archived }),
  // "Delete permanently", offered in the Archive only.
  remove: (id) => API.delete(`/notifications/${id}`),
};

// School Mail: the signed-in person's own inbox (read-only, apart from read / unread).
export const schoolMailRequests = {
  list: () => API.get("/school-mail").then((response) => response.data.data),
  unread: () => API.get("/school-mail/unread").then((response) => response.data.data.unread),
  open: (id) => API.get(`/school-mail/${id}`).then((response) => response.data.data),
  setRead: (id, read) => API.patch(`/school-mail/${id}/read`, { read }).then((response) => response.data.data),
  markAllRead: () => API.patch("/school-mail/read-all").then((response) => response.data.data),
};

export const messageRequests = {
  contacts: () => API.get("/messages/contacts").then((response) => response.data.data),
  conversations: () => API.get("/messages/conversations").then((response) => response.data.data),
  messages: (conversationId) =>
    API.get(`/messages/conversations/${conversationId}/messages`).then((response) => response.data.data),
  startDirect: (userId) =>
    API.post("/messages/conversations/direct", { user_id: userId }).then((response) => response.data.data.conversation_id),
  createGroup: (name, memberIds) =>
    API.post("/messages/conversations/group", { name, member_ids: memberIds }).then((response) => response.data.data.conversation_id),
  send: (conversationId, body) =>
    API.post(`/messages/conversations/${conversationId}/messages`, { body }).then((response) => response.data.data),
  updateSettings: (conversationId, settings) => API.patch(`/messages/conversations/${conversationId}/settings`, settings),
  remove: (conversationId) => API.delete(`/messages/conversations/${conversationId}`),
  // The sender only: erases the text; everyone sees "This message was deleted".
  deleteMessage: (messageId) => API.delete(`/messages/messages/${messageId}`),
};

// Personal calendar notes (only the signed-in user's own).
export const calendarNoteRequests = {
  list: () => API.get("/calendar-notes").then((response) => response.data.data),
  create: (note) => API.post("/calendar-notes", note).then((response) => response.data.data),
  update: (noteId, note) => API.put(`/calendar-notes/${noteId}`, note).then((response) => response.data.data),
  remove: (noteId) => API.delete(`/calendar-notes/${noteId}`),
};

export const discussionRequests = {
  list: () => API.get("/discussions").then((response) => response.data.data),
  // New posts (any subject) since the user last opened Peer Learning.
  activity: () => API.get("/discussions/activity").then((response) => response.data.data),
  markSeen: () => API.post("/discussions/seen"),
  create: (discussion) => API.post("/discussions", discussion),
  reply: (discussionId, content) => API.post(`/discussions/${discussionId}/replies`, { content }),
  toggleLike: (discussionId) => API.post(`/discussions/${discussionId}/like`),
  setHelpful: (replyId, helpful) => API.patch(`/discussions/replies/${replyId}/helpful`, { helpful }),
  // Teachers only: confirm an answer is correct (or take that back).
  approveAnswer: (replyId, approved) => API.patch(`/discussions/replies/${replyId}/approve`, { approved }),
  removeDiscussion: (discussionId) => API.delete(`/discussions/${discussionId}`),
  removeReply: (replyId) => API.delete(`/discussions/replies/${replyId}`),
  report: (report) => API.post("/discussions/reports", report),
  resolveReports: (discussionId) => API.patch(`/discussions/${discussionId}/reports/resolve`),
};

// Downloads a submitted file with the signed-in user's token and saves it.
// A file request's error: the server's message arrives as a Blob (the request
// asked for a file), so it is read before it can be shown.
async function fileErrorMessage(error, fallback) {
  const data = error.response?.data;
  if (data instanceof Blob) {
    try {
      const message = JSON.parse(await data.text())?.message;
      if (message) return message;
    } catch {
      // Not JSON: fall back to the general message below.
    }
  }
  return apiErrorMessage(error, fallback);
}

// A submitted file's address; attemptNo picks an earlier attempt's file.
const submissionFilePath = (submissionId, attemptNo) =>
  attemptNo ? `/student/submissions/${submissionId}/attempts/${attemptNo}/file` : `/student/submissions/${submissionId}/file`;

export async function downloadSubmissionFile(submissionId, fileName, attemptNo = null) {
  try {
    const response = await API.get(submissionFilePath(submissionId, attemptNo), { responseType: "blob", timeout: 5 * 60_000 });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName || "submission";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    throw new Error(await fileErrorMessage(error, "Download failed."), { cause: error });
  }
}

// A submitted file to show in TraiSki's viewer (only PDFs, pictures and text
// files are sent for viewing).
export async function fetchSubmissionPreview(submissionId, attemptNo = null) {
  try {
    const response = await API.get(submissionFilePath(submissionId, attemptNo), { params: { view: 1 }, responseType: "blob", timeout: 5 * 60_000 });
    return response.data;
  } catch (error) {
    throw new Error(await fileErrorMessage(error, "Failed to open the file."), { cause: error });
  }
}

const fileExtension = (fileName) => (/\.([a-z0-9]+)$/i.exec(fileName ?? "")?.[1] ?? "").toLowerCase();

// How a file can be previewed: "pdf", "image", "text", "docx", "xlsx",
// "office" (older Word/Excel and PowerPoint: download only) or "other".
export function filePreviewKind(fileName) {
  const extension = fileExtension(fileName);
  if (extension === "pdf") return "pdf";
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(extension)) return "image";
  if (extension === "txt") return "text";
  if (extension === "docx") return "docx";
  if (extension === "xlsx") return "xlsx";
  if (["doc", "ppt", "pptx", "xls"].includes(extension)) return "office";
  return "other";
}

// Times a student may submit one assignment (the server enforces it too).
export const submissionAttemptLimit = 2;

// What students hand in for an assignment (the teacher's choice).
export const submissionTypeLabels = {
  text: "Written answer",
  file: "File upload",
  text_file: "Written answer or file",
};

// Which parts of a submission to show: a part the assignment requires always
// shows (with "No ... submitted" when empty); an optional part ("written
// answer or file") shows only when the student handed it in.
export function submissionParts(type, hasText, hasFile) {
  if (type === "text") return { showsText: true, showsFile: hasFile };
  if (type === "file") return { showsText: hasText, showsFile: true };
  const nothing = !hasText && !hasFile;
  return { showsText: hasText || nothing, showsFile: hasFile || nothing };
}

export function countWords(text) {
  const trimmed = String(text ?? "").trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

const fileTypeLabels = {
  pdf: "PDF", doc: "Word", docx: "Word", ppt: "PowerPoint", pptx: "PowerPoint", xls: "Excel", xlsx: "Excel",
  txt: "Text", png: "PNG image", jpg: "JPG image", jpeg: "JPG image", gif: "GIF image", webp: "WebP image", zip: "ZIP",
};
export const fileTypeLabel = (fileName) => fileTypeLabels[fileExtension(fileName)] ?? "File";

export function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// A protected file (a module's handout or material) for TraiSki's viewer.
export async function fetchFileBlob(path) {
  try {
    const response = await API.get(path, { responseType: "blob", timeout: 5 * 60_000 });
    return response.data;
  } catch (error) {
    throw new Error(await fileErrorMessage(error, "Failed to open the file."), { cause: error });
  }
}

// Saves a protected file under its own name.
export async function downloadFile(path, fileName) {
  const blob = await fetchFileBlob(path).catch((error) => {
    throw new Error(error.message.replace("opened", "downloaded"), { cause: error });
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName || "file";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const moduleHandoutPath = (moduleId) => `/student/modules/${moduleId}/handout`;
export const moduleMaterialPath = (materialId) => `/student/materials/${materialId}/file`;

// Opens a teacher's material (PowerPoint, extra handout) like a handout.
export function openModuleMaterial(materialId, fileName) {
  return openModuleFile(`/student/materials/${materialId}/file`, fileName);
}

export function openModuleHandout(moduleId, fileName) {
  return openModuleFile(`/student/modules/${moduleId}/handout`, fileName);
}

// Opens a module file: PDFs in a new tab (the browser's viewer), other files
// are saved like a download.
async function openModuleFile(path, fileName) {
  // Opened before the request so the browser treats it as the click's pop-up.
  const isPdf = /\.pdf$/i.test(fileName ?? "");
  const viewer = isPdf ? window.open("", "_blank") : null;
  try {
    const response = await API.get(path, { responseType: "blob", timeout: 5 * 60_000 });
    const url = URL.createObjectURL(response.data);
    if (viewer) {
      viewer.location.href = url;
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return;
    }
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName || "handout";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    viewer?.close();
    throw new Error(await fileErrorMessage(error, "Failed to open the file."), { cause: error });
  }
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Invalid file."));
    reader.readAsDataURL(file);
  });
}

// The server's limit for one uploaded file.
export const maxUploadBytes = 10 * 1024 * 1024;

export { apiErrorMessage };
