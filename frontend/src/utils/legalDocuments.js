import { Scale, ShieldCheck, UsersRound } from "lucide-react";

// The text of the Privacy Notice, Terms of Use and Community Guidelines:
// shown on their own pages (pages/shared/LegalInformationPage.jsx) and in the
// first-login agreement (components/PrivacyConsentPage.jsx).

// Who answers privacy and conduct questions (to be confirmed by the school:
// the officer's name, office, telephone number and official email).
const privacyContact = "SRTVHS Data Protection Officer, Office of the School Principal, San Rafael Technological and Vocational High School";
const contactChannels = "In person at the Office of the School Principal during school hours, or through a Help & Support request in TraiSki, which the school's TraiSki administrator passes to the right office.";
export const noticeVersion = "2026-10-27";
export const noticeDate = "October 27, 2026";

// How long records are kept; the server sends the school's settings
// (GET /auth/privacy). These are the defaults.
export const defaultRetention = { loginActivityDays: 90, auditLogDays: 365, schoolMailDays: 365, messageExtraSchoolYears: 1 };
const period = (count, unit) => (unit === "day" && count % 365 === 0 ? `${count / 365} ${count === 365 ? "year" : "years"}` : `${count} ${unit}${count === 1 ? "" : "s"}`);
export const retentionBullets = (r) => [
  `Login records (date, time, device and IP address of each login): ${period(r.loginActivityDays, "day")}`,
  `Activity (audit) records: ${period(r.auditLogDays, "day")}`,
  `School Mail messages: ${period(r.schoolMailDays, "day")}`,
  `Messages between users: the school year they were sent in, plus ${period(r.messageExtraSchoolYears, "year")}`,
  "Grades, submissions and class records: kept as official school records under DepEd and school recordkeeping rules",
  "Accounts: deactivated, not deleted, when a student or teacher leaves, so school records stay complete",
];

export const legalDocuments = {
  "Privacy Notice": {
    icon: ShieldCheck,
    eyebrow: "Privacy and data protection",
    title: "Privacy Notice",
    description:
      "This notice explains the types of information used in TraiSki, why the information is needed, and the choices and rights available to portal users.",
    sections: [
      {
        title: "Introduction",
        paragraphs: [
          "TraiSki is the learning management portal of San Rafael Technological and Vocational High School (SRTVHS) for students, teachers, and authorized administrators. This notice describes how information is handled when the portal is used for classes, learning activities, communication, and school support, in line with the Data Privacy Act of 2012 (Republic Act No. 10173).",
          `Version ${noticeVersion}, effective ${noticeDate}. Every user agrees to this notice and the Terms of Use at their first login; the date and version are recorded.`,
        ],
      },
      {
        title: "Information We Collect",
        paragraphs: [
          "The information recorded in TraiSki depends on a user's role and the school activities completed through the portal. It may include:",
        ],
        bullets: [
          "Name, school email, username, account role, and account status",
          "Grade level, strand, section, enrolled classes, assigned subjects, and teacher assignments",
          "Grades, assessment results, assignments, submissions, attendance-related class records, and learning progress",
          "Messages, Peer Learning posts and replies, announcements, notifications, and help requests",
          "Profile photo and other information a user chooses or is authorized to provide",
          "Basic activity and system records needed for account security, troubleshooting, and administrative review, including the IP address and type of device (for example, \"Phone · Chrome on Android\") used to log in or make a change. Login records are seen only by the school's designated system administrator for security.",
        ],
      },
      {
        title: "Why We Process Information",
        paragraphs: [
          "Information may be processed to deliver educational services, manage school accounts and classes, assess learning, support communication, protect the school community, meet applicable school responsibilities, and maintain reliable system operations.",
          "The appropriate basis for processing may depend on the type of information and the school's responsibilities. This notice does not assume that consent is the basis for every school or academic record.",
        ],
      },
      {
        title: "How Information Is Used",
        bullets: [
          "Create and manage authorized student, teacher, and administrator accounts",
          "Provide modules, assignments, grades, feedback, announcements, and learning progress information",
          "Support class communication, Peer Learning discussions, and help requests",
          "Investigate reported content, account concerns, suspected misuse, or technical problems",
          "Prepare school-level summaries and activity records for authorized academic and administrative purposes",
          "Improve the reliability, accessibility, and security of the portal",
        ],
      },
      {
        title: "Who May Access Information",
        paragraphs: [
          "Access is limited by school role and need. Students see their own records and class content. Teachers see the name, LRN and schoolwork of students in their own classes. Authorized school administrators manage accounts, classes, help requests, reports, and moderated content, and are the only ones who see students' contact, guardian and address details.",
          "TraiSki runs on a server managed by the school; information is not sold or shared with advertisers. When text messages or email are turned on, only the mobile number or school email needed for a message is passed to the sending service. Information may also be disclosed when the school is required or permitted to do so under applicable law, regulation, or a valid official process.",
        ],
      },
      {
        title: "Data Protection and Security",
        paragraphs: [
          "TraiSki should use reasonable organizational and technical safeguards appropriate to the information it handles, such as role-based access, account controls, activity records, and secure system administration. Users also help protect information by keeping passwords private, logging out of shared devices, and reporting suspicious activity.",
          "No online system can promise absolute security. Suspected privacy or security incidents should be reported promptly through the school's designated channel.",
        ],
      },
      {
        title: "Data Retention",
        paragraphs: [
          "Information is kept only as long as it is needed for academic, administrative, security, recordkeeping, or legal purposes. TraiSki deletes records automatically when their period ends:",
        ],
        // Filled in from the school's settings when the page opens.
        retention: true,
      },
      {
        title: "User and Data Subject Rights",
        paragraphs: [
          "Subject to applicable rules and lawful limitations, individuals may ask about the processing of their personal information, request access or correction, raise an objection, request deletion or blocking where appropriate, and exercise other rights recognized under the Philippine Data Privacy Act of 2012 (Republic Act No. 10173).",
          "Some school records may need to be retained or may only be corrected through an authorized academic or administrative process. A request does not automatically require the school to remove an official record.",
        ],
      },
      {
        title: "Student and Minor Accounts",
        paragraphs: [
          "Student information, especially information involving minors, is handled with added care and used only for educational, welfare, safety, and administrative purposes. Parents and guardians are informed about TraiSki and how it uses student information as part of school enrollment.",
        ],
      },
      {
        title: "Changes to This Privacy Notice",
        paragraphs: [
          "This notice may be revised when TraiSki features, school procedures, or applicable requirements change. A revised notice should show its updated date and be communicated through an appropriate portal or school channel when the changes are material.",
        ],
      },
      {
        title: "Data Privacy Concerns",
        paragraphs: [
          `Privacy contact: ${privacyContact}.`,
          `How to reach them: ${contactChannels}`,
        ],
      },
    ],
  },
  "Terms of Use": {
    icon: Scale,
    eyebrow: "Portal rules",
    title: "Terms of Use",
    description:
      "These terms describe responsible use of TraiSki as a school learning, communication, and administration platform.",
    sections: [
      {
        title: "Purpose of TraiSki",
        paragraphs: [
          "TraiSki supports school-approved learning activities, class administration, assessment, communication, Peer Learning, announcements, and user support. It is not intended for unrelated commercial, harmful, or unlawful activity.",
        ],
      },
      {
        title: "Authorized Users",
        paragraphs: [
          "The portal is for students, teachers, administrators, and other individuals specifically authorized by the school. Access and available features depend on the role assigned to an account.",
        ],
      },
      {
        title: "User Account Responsibilities",
        bullets: [
          "Use only the account assigned to you and provide accurate information when authorized to do so",
          "Keep your password and verification details private",
          "Do not allow another person to use your account or use another person's account",
          "Log out after using a shared device and promptly report suspected unauthorized access",
          "Follow school instructions when requesting corrections to official account or academic information",
        ],
      },
      {
        title: "Acceptable Use",
        paragraphs: [
          "Use TraiSki respectfully and for legitimate school purposes. Files, messages, comments, submissions, and other activities should relate to learning, teaching, school administration, student support, or another authorized school function.",
        ],
      },
      {
        title: "Prohibited Activities",
        bullets: [
          "Attempting unauthorized access to accounts, classes, files, administrative tools, or system records",
          "Trying to alter, manipulate, or misrepresent grades, submissions, attendance-related records, or other academic information",
          "Uploading malicious code, unsafe files, or content intended to disrupt the portal",
          "Harassment, bullying, threats, discriminatory attacks, spam, impersonation, or intentionally misleading content",
          "Posting inappropriate or explicit material or exposing another person's private information without authority",
          "Misusing student, teacher, or administrator information for unrelated or harmful purposes",
          "Attempting to bypass security, moderation, access restrictions, or school-imposed account controls",
        ],
      },
      {
        title: "Academic Integrity",
        paragraphs: [
          "Users must follow school rules for original work, collaboration, citations, examinations, and use of outside tools or assistance. Do not submit another person's work as your own, share restricted answers, or help another user misrepresent academic work.",
        ],
      },
      {
        title: "Messages and Peer Learning",
        paragraphs: [
          "Messages and Peer Learning should remain respectful, school-appropriate, and connected to legitimate educational or support needs. Users should follow the Community Guidelines and use reporting tools when content appears unsafe or inappropriate.",
        ],
      },
      {
        title: "User-Generated Content",
        paragraphs: [
          "Users remain responsible for the content they submit. By posting or submitting content through TraiSki, users allow authorized school personnel to store, display, review, and use that content as reasonably needed to operate the portal and conduct school activities.",
          "Do not upload material that you do not have permission to use or share.",
        ],
      },
      {
        title: "Account Suspension or Deactivation",
        paragraphs: [
          "The school may restrict, suspend, or deactivate an account when reasonably necessary for account security, school administration, investigation of reported misuse, violation of these terms, or a change in enrollment, employment, or authorization. Applicable school procedures should be followed when reviewing an action.",
        ],
      },
      {
        title: "Learning Materials and Intellectual Property",
        paragraphs: [
          "Modules, assessments, images, documents, and other learning materials may belong to the school, teachers, students, publishers, or other rights holders. Access through TraiSki does not automatically give permission to copy, publish, sell, or distribute those materials outside their authorized educational use.",
        ],
      },
      {
        title: "System Availability",
        paragraphs: [
          "The school may perform maintenance, correct errors, or temporarily limit features. While reasonable efforts should be made to keep TraiSki available, uninterrupted access cannot be guaranteed. Users should report urgent submission or access problems through the designated support process.",
        ],
      },
      {
        title: "Privacy",
        paragraphs: [
          "Use of personal information in TraiSki is described in the Privacy Notice. Users should review that notice and avoid sharing unnecessary personal information in messages, posts, or uploaded files.",
        ],
      },
      {
        title: "Changes and Contact",
        paragraphs: [
          "These terms may be updated to reflect changes in portal features, school rules, or applicable requirements. The updated date should be shown when revisions are published.",
          `Questions about these terms: ${privacyContact}. ${contactChannels}`,
        ],
      },
    ],
  },
  "Community Guidelines": {
    icon: UsersRound,
    eyebrow: "Peer Learning and messaging",
    title: "Community Guidelines",
    description:
      "These student-friendly rules help keep Peer Learning, comments, and messages safe, useful, and focused on learning.",
    sections: [
      {
        title: "Respect Other Users",
        paragraphs: [
          "Speak to classmates, teachers, and staff with respect. Disagreement is allowed, but personal attacks, threats, intimidation, and deliberately humiliating comments are not.",
        ],
      },
      {
        title: "Keep It School and Learning Appropriate",
        paragraphs: [
          "Use Peer Learning and Messages for lessons, class questions, study support, school activities, and appropriate student concerns. Choose clear titles, provide useful context, and post in the correct subject when possible.",
        ],
      },
      {
        title: "Content That Is Not Allowed",
        bullets: [
          "Harassment, bullying, threats, or encouragement of harm",
          "Hate speech or attacks based on identity, background, disability, religion, sex, or another personal characteristic",
          "Spam, repeated promotions, unrelated advertisements, or disruptive posting",
          "Impersonating another student, teacher, staff member, or administrator",
          "Sexually explicit, graphic, or otherwise inappropriate content",
          "Malicious links, unsafe downloads, or instructions intended to damage or misuse the portal",
        ],
      },
      {
        title: "Protect Private Information",
        paragraphs: [
          "Do not post another person's passwords, contact details, grades, private messages, student records, photos, or other personal information without proper authority. Avoid sharing your own sensitive information in a public discussion.",
        ],
      },
      {
        title: "Academic Integrity",
        paragraphs: [
          "Peer Learning can be used to explain ideas, compare approaches, and help classmates understand a lesson. Do not share restricted test answers, submit another person's work, or use discussions to bypass an individual assignment requirement.",
        ],
      },
      {
        title: "Reporting Inappropriate Content",
        paragraphs: [
          "Use the available Report option when a post or comment may violate these guidelines. Include an accurate reason and enough context for a reviewer. Do not misuse reporting tools to target another user or silence a respectful disagreement.",
          "For an urgent safety concern, contact the appropriate school personnel through the school's designated process rather than relying only on an in-app report.",
        ],
      },
      {
        title: "Administrator Review and Moderation",
        paragraphs: [
          "Reported content may be reviewed by authorized administrators. Teachers may also moderate discussions within the authority given to their role. Content may be hidden, archived, or otherwise moderated when reasonably appropriate for safety, school rules, or the learning environment.",
        ],
      },
      {
        title: "Possible Moderation Actions",
        bullets: [
          "Provide a reminder or warning about the relevant rule",
          "Hide or archive a post or comment while it is reviewed",
          "Resolve a report with no action when the content does not violate a rule",
          "Limit posting or commenting features when necessary",
          "Refer serious or repeated concerns to the appropriate authorized school office",
          "Suspend or deactivate an account in line with applicable school procedures",
        ],
        paragraphs: [
          "Moderation decisions should consider the content, context, seriousness, repeated behavior, and applicable school procedure.",
        ],
      },
      {
        title: "Questions About These Guidelines",
        paragraphs: [
          `Community or conduct concerns: the Office of the School Principal, San Rafael Technological and Vocational High School. ${contactChannels}`,
        ],
      },
    ],
  },
};
