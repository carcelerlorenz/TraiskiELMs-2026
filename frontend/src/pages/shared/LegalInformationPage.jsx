import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpenCheck,
  Scale,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import schoolLogo from "../../../PHOTO/optimized/logo.webp";
import API from "../../utils/api";

// Who answers privacy and conduct questions (to be confirmed by the school:
// the officer's name, office, telephone number and official email).
const privacyContact = "SRTVHS Data Protection Officer, Office of the School Principal, San Rafael Technological and Vocational High School";
const contactChannels = "In person at the Office of the School Principal during school hours, or through a Help & Support request in TraiSki, which the school's TraiSki administrator passes to the right office.";
const noticeVersion = "2026-10-27";
const noticeDate = "October 27, 2026";

// How long records are kept; the server sends the school's settings
// (GET /auth/privacy). These are the defaults.
const defaultRetention = { loginActivityDays: 90, auditLogDays: 365, schoolMailDays: 365, messageExtraSchoolYears: 1 };
const period = (count, unit) => (unit === "day" && count % 365 === 0 ? `${count / 365} ${count === 365 ? "year" : "years"}` : `${count} ${unit}${count === 1 ? "" : "s"}`);
const retentionBullets = (r) => [
  `Login records (date, time, device and IP address of each login): ${period(r.loginActivityDays, "day")}`,
  `Activity (audit) records: ${period(r.auditLogDays, "day")}`,
  `School Mail messages: ${period(r.schoolMailDays, "day")}`,
  `Messages between users: the school year they were sent in, plus ${period(r.messageExtraSchoolYears, "year")}`,
  "Grades, submissions and class records: kept as official school records under DepEd and school recordkeeping rules",
  "Accounts: deactivated, not deleted, when a student or teacher leaves, so school records stay complete",
];

const legalDocuments = {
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

function LegalInformationPage({ documentKey, onBack, publicAccess = false }) {
  const document = legalDocuments[documentKey] ?? legalDocuments["Privacy Notice"];
  const Icon = document.icon;
  const [retention, setRetention] = useState(defaultRetention);

  useEffect(() => {
    API.get("/auth/privacy")
      .then((response) => setRetention({ ...defaultRetention, ...response.data.data.retention }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [documentKey]);

  return (
    <div
      className={
        publicAccess
          ? "min-h-screen bg-[#f5f0e9] px-3 py-4 text-stone-800 sm:px-6 sm:py-8"
          : "text-stone-800"
      }
    >
      <div className="mx-auto w-full max-w-5xl space-y-5">
        {publicAccess && (
          <header className="flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={schoolLogo}
                alt="SRTVHS logo"
                className="h-12 w-12 shrink-0 object-contain"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold uppercase tracking-[0.16em] text-school-red">
                  TraiSki Learning Management System
                </p>
                <p className="truncate text-sm font-semibold text-stone-700">
                  San Rafael Technological and Vocational High School
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="flex shrink-0 items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm font-semibold text-stone-600 hover:bg-amber-50 hover:text-school-red"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back to login</span>
            </button>
          </header>
        )}

        <section className="relative overflow-hidden rounded-2xl bg-school-red text-white shadow-lg">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-school-gold/20" />
          <div className="relative px-5 py-6 sm:px-8 sm:py-8">
            {!publicAccess && (
              <button
                type="button"
                onClick={onBack}
                className="mb-5 flex items-center gap-2 text-sm font-semibold text-red-100 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" /> Back to Help & Support
              </button>
            )}
            <div className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15 text-amber-100">
                <Icon className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-100">
                  {document.eyebrow}
                </p>
                <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
                  {document.title}
                </h1>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-red-100">
                  {document.description}
                </p>
                <p className="mt-3 text-xs font-medium text-red-100/90">
                  Last updated: {noticeDate}
                </p>
              </div>
            </div>
          </div>
          <div className="h-1.5 bg-school-gold" />
        </section>

        <main className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="border-b border-amber-200 bg-amber-50 px-5 py-4 sm:px-8">
            <div className="flex gap-3 text-sm leading-6 text-stone-700">
              <BookOpenCheck className="mt-0.5 h-5 w-5 shrink-0 text-school-red" />
              <p>
                These guidelines support responsible use of the TraiSki
                Learning Management System. The school administration may
                update official information when policies or services change.
              </p>
            </div>
          </div>
          <div className="divide-y divide-stone-100 px-5 sm:px-8">
            {document.sections.map((section, index) => (
              <section
                key={section.title}
                id={`section-${index + 1}`}
                className="scroll-mt-24 py-6 sm:py-7"
              >
                <h2 className="text-lg font-semibold text-stone-900 sm:text-xl">
                  {index + 1}. {section.title}
                </h2>
                {section.paragraphs?.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="mt-3 max-w-4xl text-sm leading-7 text-stone-600 sm:text-[0.975rem]"
                  >
                    {paragraph}
                  </p>
                ))}
                {(section.bullets || section.retention) && (
                  <ul className="mt-3 max-w-4xl space-y-2.5 pl-5 text-sm leading-6 text-stone-600 sm:text-[0.975rem]">
                    {(section.retention ? retentionBullets(retention) : section.bullets).map((bullet) => (
                      <li key={bullet} className="list-disc pl-1 marker:text-school-red">
                        {bullet}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

export default LegalInformationPage;
