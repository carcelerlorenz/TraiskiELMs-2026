import { studentIdentity, teacherIdentity } from "./userData";

export const adminUsers = [
  { id: studentIdentity.id, name: studentIdentity.name, email: studentIdentity.email, role: "Student", className: studentIdentity.section, assignment: "6 enrolled subjects", status: "Active", lastActive: "Just now" },
  { id: "STU-11018", name: "Andrea Santos", email: "andrea.santos@srtvhs.edu.ph", role: "Student", className: "STEM 11-A", assignment: "6 enrolled subjects", status: "Active", lastActive: "8 minutes ago" },
  { id: "STU-11024", name: "Miguel Reyes", email: "miguel.reyes@srtvhs.edu.ph", role: "Student", className: "STEM 11-A", assignment: "6 enrolled subjects", status: "Active", lastActive: "42 minutes ago" },
  { id: "STU-11031", name: "Bea Villanueva", email: "bea.villanueva@srtvhs.edu.ph", role: "Student", className: "STEM 11-B", assignment: "6 enrolled subjects", status: "Inactive", lastActive: "4 days ago" },
  { id: "STU-12017", name: "Joshua Cruz", email: "joshua.cruz@srtvhs.edu.ph", role: "Student", className: "STEM 12-A", assignment: "6 enrolled subjects", status: "Active", lastActive: "Yesterday" },
  { id: "STU-12028", name: "Nicole Ramos", email: "nicole.ramos@srtvhs.edu.ph", role: "Student", className: "STEM 12-B", assignment: "6 enrolled subjects", status: "Active", lastActive: "2 hours ago" },
  { id: teacherIdentity.id, name: teacherIdentity.name, email: teacherIdentity.email, role: "Teacher", className: teacherIdentity.section, assignment: teacherIdentity.subject, status: "Active", lastActive: "Just now" },
  { id: "TCH-0022", name: "Maria Reyes", email: "maria.reyes@srtvhs.edu.ph", role: "Teacher", className: "STEM 11-B Adviser", assignment: "General Mathematics", status: "Active", lastActive: "25 minutes ago" },
  { id: "TCH-0031", name: "Daniel Santos", email: "daniel.santos@srtvhs.edu.ph", role: "Teacher", className: "STEM 11-A", assignment: "Earth and Life Science", status: "Active", lastActive: "Yesterday" },
  { id: "TCH-0055", name: "Liza Mendoza", email: "liza.mendoza@srtvhs.edu.ph", role: "Teacher", className: "STEM 12-B Adviser", assignment: "Personal Development", status: "Inactive", lastActive: "12 days ago" },
];

export const adminSubjects = [
  { id: "SUB-ORAL", code: "ORALCOM", name: "Oral Communication", gradeLevel: "Grade 11 STEM", status: "Active" },
  { id: "SUB-MATH", code: "GENMATH", name: "General Mathematics", gradeLevel: "Grade 11 STEM", status: "Active" },
  { id: "SUB-ELS", code: "ELS", name: "Earth and Life Science", gradeLevel: "Grade 11 STEM", status: "Active" },
  { id: "SUB-PERDEV", code: "PERDEV", name: "Personal Development", gradeLevel: "Grade 11 STEM", status: "Active" },
  { id: "SUB-PRECAL", code: "PRECAL", name: "Pre-Calculus", gradeLevel: "Grade 11 STEM", status: "Active" },
  { id: "SUB-BIO", code: "GENBIO", name: "General Biology 1", gradeLevel: "Grade 11 STEM", status: "Active" },
];

export const adminClasses = [
  { id: "CLS-11A-ORAL", name: "STEM 11-A", subjectId: "SUB-ORAL", teacherId: teacherIdentity.id, schedule: "Mon & Wed • 9:30 AM", studentIds: [studentIdentity.id, "STU-11018", "STU-11024"], status: "Active" },
  { id: "CLS-11B-ORAL", name: "STEM 11-B", subjectId: "SUB-ORAL", teacherId: teacherIdentity.id, schedule: "Tue & Thu • 10:00 AM", studentIds: ["STU-11031"], status: "Active" },
  { id: "CLS-11A-MATH", name: "STEM 11-A", subjectId: "SUB-MATH", teacherId: "TCH-0022", schedule: "Tue & Thu • 11:00 AM", studentIds: [studentIdentity.id, "STU-11018", "STU-11024"], status: "Active" },
  { id: "CLS-11A-ELS", name: "STEM 11-A", subjectId: "SUB-ELS", teacherId: "TCH-0031", schedule: "Wed & Fri • 1:00 PM", studentIds: [studentIdentity.id, "STU-11018"], status: "Active" },
  { id: "CLS-12B-PERDEV", name: "STEM 12-B", subjectId: "SUB-PERDEV", teacherId: "TCH-0055", schedule: "Friday • 2:30 PM", studentIds: ["STU-12028"], status: "Inactive" },
];

export const adminContent = [
  { id: "CNT-001", type: "Module", title: "Course Orientation and Foundations", subject: "Oral Communication", className: "STEM 11-A", author: "Adrian Cruz", progress: 91, status: "Visible", updated: "Today, 8:15 AM" },
  { id: "CNT-002", type: "Assignment", title: "Speech Outline", subject: "Oral Communication", className: "STEM 11-A", author: "Adrian Cruz", progress: 88, status: "Visible", updated: "Today, 7:40 AM" },
  { id: "CNT-003", type: "Module", title: "Functions and Their Graphs", subject: "General Mathematics", className: "STEM 11-A", author: "Maria Reyes", progress: 76, status: "Visible", updated: "Yesterday" },
  { id: "CNT-004", type: "Assignment", title: "Functions Problem Set", subject: "General Mathematics", className: "STEM 11-A", author: "Maria Reyes", progress: 72, status: "Hidden", updated: "Yesterday" },
  { id: "CNT-005", type: "Module", title: "Cell Structure Reference Copy", subject: "General Biology 1", className: "STEM 12-B", author: "Daniel Santos", progress: 0, status: "Archived", updated: "Sep 14" },
  { id: "CNT-006", type: "Assignment", title: "Laboratory Activity 1", subject: "Earth and Life Science", className: "STEM 11-A", author: "Daniel Santos", progress: 64, status: "Visible", updated: "Sep 16" },
];

export const adminAnnouncements = [
  { id: "ANN-001", title: "STEM General Assembly", message: "The STEM assembly will be held on Friday at 9:00 AM.", audience: "All users", author: "System Administrator", postedAt: "Today, 8:00 AM", status: "Published" },
  { id: "ANN-002", title: "Faculty Portal Maintenance", message: "Teacher tools will undergo a short maintenance window after class hours.", audience: "Teachers", author: "System Administrator", postedAt: "Yesterday, 4:30 PM", status: "Published" },
  { id: "ANN-003", title: "STEM 11-A Submission Reminder", message: "Complete all missing first-quarter activities before the review week.", audience: "STEM 11-A", author: "System Administrator", postedAt: "Sep 15, 10:20 AM", status: "Published" },
];

export const adminSupportConcerns = [
  { id: "SUP-1042", requester: "Juan Dela Cruz", role: "Student", category: "Account access", subject: "Unable to open uploaded module", priority: "High", status: "Open", created: "Today, 8:21 AM", details: "The PDF viewer remains blank after the module is opened." },
  { id: "SUP-1041", requester: "Adrian Cruz", role: "Teacher", category: "Assignments and grades", subject: "Submitted grade did not reflect", priority: "Normal", status: "In Progress", created: "Yesterday, 3:45 PM", details: "One graded submission still appears in the ungraded counter." },
  { id: "SUP-1038", requester: "Nicole Ramos", role: "Student", category: "Technical issue", subject: "Mobile sidebar overlap", priority: "Normal", status: "Resolved", created: "Sep 15, 11:02 AM", details: "Navigation covered part of the course list on a smaller phone." },
  { id: "SUP-1035", requester: "Maria Reyes", role: "Teacher", category: "Classes and sections", subject: "Missing STEM 11-B roster entry", priority: "High", status: "Open", created: "Sep 14, 9:18 AM", details: "A newly enrolled student is not yet listed in the section roster." },
];

export const adminPeerPosts = [
  { id: "POST-201", author: "Andrea Santos", subject: "General Mathematics", title: "How do I identify the domain of this function?", body: "I tried using the denominator restrictions but I am unsure about the square root part.", status: "Visible", reports: 0, reportEntries: [], created: "Today, 8:32 AM", comments: [{ id: "COM-1", author: "Miguel Reyes", body: "Start by checking values that make the radicand negative.", status: "Visible", reportEntries: [] }] },
  { id: "POST-202", author: "Miguel Reyes", subject: "Oral Communication", title: "Free answers for tomorrow's graded speech quiz", body: "Message me and I will send the answer key.", status: "Reported", reports: 3, reportEntries: [{ id: "RPT-301", reporter: "Andrea Santos", reason: "Sharing answers to graded work", details: "The post offers an answer key for an upcoming graded quiz.", created: "Today, 7:56 AM", status: "Open" }, { id: "RPT-302", reporter: "Bea Villanueva", reason: "Academic dishonesty", details: "This may encourage students to cheat.", created: "Today, 8:01 AM", status: "Open" }, { id: "RPT-303", reporter: "Juan Dela Cruz", reason: "Inappropriate content", details: "The discussion is not appropriate for Peer Learning.", created: "Today, 8:08 AM", status: "Open" }], created: "Today, 7:50 AM", comments: [{ id: "COM-2", author: "Juan Dela Cruz", body: "This should not be shared here.", status: "Visible", reportEntries: [] }] },
  { id: "POST-203", author: "Bea Villanueva", subject: "Earth and Life Science", title: "Laboratory safety reviewer", body: "Here is a summary based on our class notes and the posted module.", status: "Visible", reports: 0, reportEntries: [], created: "Yesterday", comments: [{ id: "COM-3", author: "Nicole Ramos", body: "The linked file looks unrelated and suspicious.", status: "Reported", reportEntries: [{ id: "RPT-304", reporter: "Daniel Santos", reason: "Suspicious or harmful link", details: "The comment appears to refer students to an unrelated external file.", created: "Yesterday, 4:22 PM", status: "Open" }] }] },
  { id: "POST-204", author: "Joshua Cruz", subject: "General Mathematics", title: "Repeated promotional link", body: "Visit this unrelated page for prizes.", status: "Hidden", reports: 2, reportEntries: [{ id: "RPT-305", reporter: "Maria Reyes", reason: "Spam or unrelated content", details: "Promotional content unrelated to the lesson.", created: "Sep 15, 1:10 PM", status: "Open" }, { id: "RPT-306", reporter: "Nicole Ramos", reason: "Suspicious or harmful link", details: "The link may be unsafe.", created: "Sep 15, 1:14 PM", status: "Open" }], created: "Sep 15", comments: [] },
];

export const adminActivityLogs = [
  { id: "LOG-001", action: "Announcement posted", target: "STEM General Assembly", actor: "System Administrator", timestamp: "Today, 8:00 AM", category: "Announcement" },
  { id: "LOG-002", action: "Support concern updated", target: "SUP-1041 • In Progress", actor: "System Administrator", timestamp: "Yesterday, 4:05 PM", category: "Support" },
  { id: "LOG-003", action: "Content hidden", target: "Functions Problem Set", actor: "System Administrator", timestamp: "Yesterday, 2:14 PM", category: "Content" },
  { id: "LOG-004", action: "Account deactivated", target: "Bea Villanueva", actor: "System Administrator", timestamp: "Sep 16, 10:30 AM", category: "User" },
  { id: "LOG-005", action: "Class created", target: "STEM 12-B • Personal Development", actor: "System Administrator", timestamp: "Sep 15, 9:15 AM", category: "Class" },
];
