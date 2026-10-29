# TraiSki LMS: Capstone Defense Preparation

Prepared October 27, 2026 for the Capstone 2 defense on October 31, 2026.
Reviewed: branch `pre-defense-audit` at commit `d35b891`.

> **Status update (October 27, 2026, later the same day).** Fixed after this
> review: top issue #2 (demo accounts; credentials in `DEMO_ACCOUNTS.local.md`,
> link the authenticator on your phone), #5 (Privacy Notice placeholders
> replaced, retention schedule with automatic cleanup, first-login consent with
> date and version), #6 (placeholder names replaced; sections still STEM until
> the school confirms its strands), #7 (README rewritten), #8 (Gradebook and
> Mastery labels, tooltips and student coverage) and #10 (18 browser tests in
> `tests/e2e`; backend tests now 33). Still open: #1 grading periods and DepEd
> weights, #3 Admin/Super Admin without 2FA, #4 students without a smartphone,
> #9 login alerts inside School Mail. Answers below that mention placeholders,
> missing consent, "30 tests" or uncommitted browser tests are out of date.

How this was checked: code reading of the backend and frontend; the live
database (72 accounts, 44 tables, 48 migrations); `npm test` (30 of 30
pass); `eslint` (clean); `vite build` (passes); and a browser crawl of every
page in the Student, Teacher, Admin and Super Admin portals, light and dark
mode. The crawl visited 75 pages and found no console errors, crashes,
failed API calls, "undefined"/"NaN"/"Invalid Date" text or sideways scrolling.
The weaknesses below are mostly about **fit to DepEd, documentation, privacy
paperwork and demo readiness**, not broken features.

---

## 1. Panel verdict

**Readiness: 6 / 10 today. About 8 / 10 if the top 5 are fixed or answered well.**

- Technical panelist: impressed by the security work (authenticator with
  backup codes, lockout, single session, audit logs, Login Activity, file
  signature checks, grading conflict detection). Will attack: Admin and Super
  Admin without 2FA, the hidden login, missing automated end-to-end tests,
  dead tables, and the grading math living in the browser.
- UI/UX and documentation panelist: the interface is consistent and works in
  dark mode and on phones. Will attack: placeholder names in demo data,
  an outdated README, unfinished privacy notice, and inconsistent naming.
- School panelist: the biggest risk. The grading periods are now the 1st,
  2nd and 3rd Term (done, set by the admin), but raw-point averages are
  still not **DepEd Senior High School** grading (Written Work /
  Performance Tasks / Quarterly Assessment, transmutation). All demo sections are STEM in a
  technical-vocational school.

### Top 10 issues to fix (or prepare an answer for) before the defense

| # | Severity | Issue | Fix before Oct 31? |
|---|---|---|---|
| 1 | Critical | Grading uses raw points, not DepEd SHS (WW/PT/QA weights, transmutation). Periods: done, now 1st, 2nd and 3rd Term, set by the admin on the Grading Periods page. | Prepare a strong "periods are configurable, DepEd weighting is future work" answer. |
| 2 | Critical (demo) | Demo accounts will show "Link an authenticator app" at login; only 4 of 69 students/teachers have an app linked; `admin` and `teacher123` don't use the documented demo password. | Link authenticators on demo accounts the night before, or set Login code to Off in System Settings for the demo. |
| 3 | High | Admin and Super Admin log in with password only, while students must use an authenticator: the highest-privilege accounts have the weakest login. | Turn on `ADMIN_REQUIRE_OTP=true` / `SUPERADMIN_REQUIRE_OTP=true` for the live system, or justify clearly. |
| 4 | High | Students without a smartphone cannot log in after the 7-day / 5-login grace: authenticator is mandatory and SMS/email codes are not configured. | Explain backup codes + admin reset; consider `OTP_CHANNEL=off` for students or SMS once approved. |
| 5 | High | Privacy notice has placeholders (retention schedule, privacy contact, office), no explicit consent step for minors, and no retention limit for audit logs, messages and School Mail. | Fill the placeholders with the school's DPO/office; state retention periods. |
| 6 | High | Placeholder demo data: "Student Demo", "Test Teacher", "Test Student", "Auth Test", "Teacher Demo", "Admin Demo"; dashboard greets "Good morning, Student!". | Rename demo accounts to realistic Filipino names. |
| 7 | High | README is outdated: claims SMS sign-in codes and "one device per student"; team table still `[member]`/`[role]`; School Mail, Login Activity, authenticator and Super Admin not documented. | Update README; there is no `docs/` manuscript in the repo to compare. |
| 8 | Medium | Gradebook "Class average 61%" vs Mastery "Class mastery 53%" for the same class and period, computed differently; "14 of 28 students counted". | Prepare the explanation (Q&A §11) or align the formulas. |
| 9 | Medium | Login alerts go to School Mail inside the same account; an attacker who logs in sees and can read the alert. No real email or SMS delivery yet. | Say it plainly; real delivery is one setting (`MAIL_DRIVER`) once the school has mail. |
| 10 | Medium | No automated end-to-end or frontend tests in the repo (30 backend unit tests only); browser tests done during development were not committed. | Commit the Playwright scripts or prepare test-case tables for the manuscript. |

---

## 2. Full issues list

Severity: Critical (could fail the defense) · High (panel will push hard) · Medium · Low.

### A. School fit (DepEd Senior High School)

| Severity | Where | Problem | Why a panelist cares | Suggested fix |
|---|---|---|---|---|
| Done | `grading_periods` table (migrations 050, 051); Grading Periods page; Gradebook, Mastery, Modules | Grading periods are "1st Term, 2nd Term, 3rd Term", stored in the database. The admin and Super Admin set name, order, active and dates. | Matches SRTVHS. Gradebook, Mastery and Modules open on the current term by the admin's dates. | None. Old Final items moved to the 3rd Term; nothing was deleted. |
| Critical | `frontend/src/utils/grading.js:20-32` | Average = points earned ÷ points possible across all activities. | DepEd Order No. 8, s. 2015 grades by component: Written Work, Performance Tasks, Quarterly Assessment, weighted by subject group (e.g., core 25/50/25, TVL 20/60/20), then a transmutation table; passing is 75. | Add a component per activity (WW/PT/QA) and weights per subject; show the transmuted quarterly grade. If not possible: call it a "raw score average" and list DepEd computation as future work. |
| High | `frontend/src/utils/mastery.js:9-13` | Mastery bands 85 / 75 / 60 ("Mastered, Proficient, Developing, Needs Improvement"). | DepEd descriptors are Outstanding 90–100, Very Satisfactory 85–89, Satisfactory 80–84, Fairly Satisfactory 75–79, Did Not Meet Expectations below 75. | Use DepEd descriptors, or explain mastery is a separate formative indicator, not the report-card grade. |
| High | Database: all 23 classes | Every section is STEM (STEM 11-A … STEM 12-Aristotle). | SRTVHS is a technical-vocational school (the login photo even shows a Caregiving NC II banner). No TVL strand, specialization or NC II context. | Add at least one TVL section and subject (e.g., Caregiving) to the demo data. |
| Medium | `frontend/src/utils/dateTime.js:112-121` | School year and semester are computed from the date (June start; First Semester June–October). | DepEd changes the calendar yearly; a hardcoded rule shows the wrong semester when it shifts. No stored school year, so old classes mix with new. | Store school year and semester dates in settings; archive classes per school year. |
| Medium | Subjects table | Both "PEH – Physical Education and Health" and "HOPE – Health Optimizing Physical Education"; codes "ICT101/ICT102" are college-style. | PEH is the Junior High term; HOPE is the SHS subject. | Remove PEH; use DepEd subject titles. |
| Low | Classes | Section names mix styles: "STEM 11-A" and "STEM 12-Aristotle". | Looks unplanned. | Pick one naming style. |
| Low | Competencies | Competency is free text per activity. | DepEd uses MELC/curriculum-guide competency codes. | Optional competency code field. |

### B. Demo readiness and data

| Severity | Where | Problem | Why | Fix |
|---|---|---|---|---|
| Critical | Login, all demo accounts | Login code setting is "authenticator" (default); 65 of 69 students/teachers have no app → setup screen at login. | A demo that stops at a setup screen looks unfinished. | Link authenticators on the demo accounts on your phone, or set Login code to Off for the demo and say so. |
| High | `backend/src/README.md` | Says demo logins `admin`, `teacher123` use `Srtvhs@2026`; in the database only `student123`, `student456`, `teacher456` do. Admin passwords also need 12 characters without "srtvhs". | Wrong documented credentials during the defense. | Update the README; set a 12+ character admin demo password. |
| High | users table | Placeholder names: Student Demo, Test Teacher, Test Student (×2), Auth Test, Teacher Demo, Admin Demo. | Panel sees "Good morning, Student!" and "Test Teacher" on screen. | Realistic names. |
| Medium | ELS STEM 11-A (Gradebook) | 28 enrolled, only 14 counted; the 1st Term has only 2 activities. | Thin data makes features look untested. | Seed a full quarter for one class. |
| Low | Database | Unused tables `messages` (0 rows), `quizzes` (0), `schedules` (1); no code reads them. | ER diagram shows dead tables. | Drop them in a migration after the defense, or explain as legacy. |

### C. Security

| Severity | Where | Problem | Why | Fix |
|---|---|---|---|---|
| High | `backend/src/utils/adminLogin.js` | Admin and Super Admin are exempt from login codes by default. | The accounts that can reset everyone's password have no second factor; students do. | Set `ADMIN_REQUIRE_OTP=true` and `SUPERADMIN_REQUIRE_OTP=true` in production (it's already supported). |
| Medium | Hidden owner login (3 lights / flame) | Security through obscurity. | Panel classic. | Answer: it's not the security; the server still requires the right account on `/auth/owner-login`, 12-char password, 15-minute lock, audit log, alert. The shortcut only reduces exposure. |
| Medium | School Mail login alerts | Alert is in the same account that may be compromised. | An attacker reads/clears it. | Real email via `MAIL_DRIVER`; Super Admin's Login Activity is the independent record. |
| Medium | `backend/src/middleware/rateLimit.js` | 5 wrong passwords lock the account for 5 minutes regardless of who typed them. | Anyone can lock a classmate out (lockout denial of service). | Accept (short lock) or add per-IP + per-account combination; admins can unlock. |
| Medium | `backend/src/app.js:39-47` | No Content-Security-Policy header. | Defense in depth against XSS. React escapes output and there is no `dangerouslySetInnerHTML`, so risk is low. | Add a CSP. |
| Medium | Grades computed in the browser (`utils/grading.js`) | Server stores scores; averages are calculated on the page. | Report-card numbers should come from one trusted source. | Compute averages on the server for export. |
| Low | Rate limits in memory (`rateLimit.js`) except login (database) | Several server instances would not share limits. | Scaling question. | Fine for one server; Redis later. |
| Low | `backend/src/utils/files.js` | Antivirus scan only runs when `ANTIVIRUS_COMMAND` is set. | Uploaded files from students. | Configure ClamAV on the server. Type allowlist + signature check + 10 MB limit + permission-checked downloads already exist. |
| Low | JWT lifetime 1 day (`auth.controller.js:41`) | Long-ish session. | Mitigated by idle sign-out, single session, server-side revocation. | OK. |
| Info (strength) | `teacher.controller.js` `saveGrade` | Two teachers grading the same work: the second save is refused with "X graded this on … while you had it open." | Shows real concurrency handling. | Use it in the demo/Q&A. |
| Info (strength) | Uploads | Extension allowlist, magic-byte check, served with fixed content type, `nosniff`, permission checks. | | |
| Info (strength) | SQL | All queries parameterized; no request values concatenated into SQL found. | | |

### D. Data privacy (RA 10173)

| Severity | Where | Problem | Why | Fix |
|---|---|---|---|---|
| High | `frontend/src/pages/shared/LegalInformationPage.jsx:11,78,103-104,204,281` | "[To be provided by the school administration]" for retention schedule, privacy contact, office and contact details. | RA 10173 requires a named Data Protection Officer/contact and stated retention. | Fill in with SRTVHS's DPO and office; state retention. |
| High | Login page | No explicit consent; "By logging in, you agree…". Many SHS students are minors. | Panel will ask about parental consent. | Legal basis: the school's mandate (education) rather than consent; a consent/acknowledgment form at enrollment (paper) covers it. Add a first-login acknowledgment checkbox. |
| Medium | Retention | Only login records (90 days) and backups (newest 14) are deleted. Audit logs, chat messages, School Mail, notifications are kept forever. | Storage limitation principle. | Define retention per type; purge job. |
| Medium | Backups | Dumps contain every account's personal data and password hashes. | Breach risk. | Encrypt backups; restrict who can run them (already outside git). |
| Info (strength) | Access | Teachers see only name and LRN of their students (`teacher.controller.js:121`); contact, guardian and address only for admins; IP/device/login data only for the Super Admin. | Data minimization. | |

### E. UI/UX and wording

| Severity | Where | Problem | Fix |
|---|---|---|---|
| Medium | Gradebook vs Mastery | "Class average 61%" and "Class mastery 53%" for the same class and period, different formulas. | Label them ("Average of student averages" vs "Average of competencies") or align. |
| Medium | Single session for all roles | A teacher with laptop and phone is logged out of one. | Allow 2 sessions for teachers, or explain. |
| Low | Frontend bundle | Main JavaScript is 1,053 KB (276 KB gzipped). | Slow first load on mobile data. Split pages (lazy loading). |
| Low | Student dashboard | "Enrolled 6 · Completed 4" in First Semester of Grade 11. | Panel may ask what "completed" means. |
| Low | Calendar/term naming | "Grading period" in teacher pages; "term" in code. | Use one term. |

### F. Documentation vs system

| Severity | Where | Problem | Fix |
|---|---|---|---|
| High | `README.md` Security section (lines ~30-33) | Says "6-digit sign-in codes by SMS" and "one device per student". Now: authenticator app by default, SMS not active, one session for every role. | Rewrite. |
| High | `README.md` "Sign-in codes" section | Describes `SIGN_IN_CODES` and Semaphore demo mode as the main flow. | Describe `OTP_CHANNEL`, authenticator, backup codes, Set up later. |
| High | `README.md` Team table | `[member]`, `[role]` placeholders. | Fill in. |
| Medium | README | Not documented: School Mail, Login Activity, Active sessions, authenticator, Use another method, Super Admin, profanity filter details, CSV export, School Mail filters. | Add to Features. |
| Info | Repo | No manuscript/`docs/` folder to compare objectives and scope against. Claims checked against README only (all README features exist: class record Excel export, attendance sheet, profile photo, mastery). | Make sure Chapter 1 objectives match what's built. |

---

## 3. Defense Q&A

Answers describe how TraiSki actually works (checked in the code).

### 1. Project background

1. **What problem does TraiSki solve?**
   SRTVHS has hot classrooms and El Niño class suspensions; learning stops when students can't come to school. TraiSki keeps modules, quizzes, assignments, grading and communication in one school-owned system so classes continue online. The school starts using it in November 2026.
   *If they follow up:* "Why not just Messenger groups?" Files and grades get lost in chats; there's no gradebook, deadline, or privacy control.
2. **What are your objectives?**
   (1) Student, Teacher and Admin portals for lessons, assessments and grading; (2) a gradebook and mastery view per competency; (3) secure accounts (authenticator, lockout, single session, audit logs); (4) school communication (announcements, messages, peer learning, School Mail).
3. **Why this school?**
   A real client with a real need (online classes during heat suspensions), access to teachers for requirements and testing.
4. **Why not Google Classroom?**
   Accounts are tied to Google Workspace for Education, which the school would administer; data sits with Google; no DepEd-style class record, mastery per competency, or school-controlled audit log. TraiSki is owned and controlled by the school.
5. **Why not Moodle?**
   Moodle is powerful but heavy to host and configure, and its interface is complex for SHS students and teachers. TraiSki is built around SRTVHS's exact flow (sections, modules by grading period, class record export).
   *If they follow up:* "So you reinvented Moodle?" We built a focused system for one school's needs, and learned the full stack doing it.
6. **Who are the users?** Students, teachers, administrators (registrar/ICT), and one Super Admin (System Owner) who manages admin accounts and security settings.

### 2. Scope and limitations

7. **What is in scope?** Accounts and roles, subjects/classes/enrollment, modules and lessons, quizzes and assignments, grading, gradebook, mastery, announcements, messages, peer learning with moderation, School Mail, audit and login activity.
8. **What is out of scope?** Video uploads and streaming (future work; 10 MB documents/images/ZIP only), payment, enrollment/registration with DepEd LIS, report cards (SF9/SF10), real email and SMS delivery until the school has them.
9. **Biggest limitation?** Grades are raw-score averages per grading period, not yet DepEd's weighted components and transmutation. (Say it before they do.)
10. **Does it need internet?** Yes. It's a web app; students on mobile data can use it on a phone (responsive layout).
11. **Is there a mobile app?** No native app; the web app works on phones. An app could reuse the same API later.

### 3. Features per role

12. **Student:** subjects and modules by grading period, lessons and handouts, timed quizzes with attempt limits, assignment submission (file or text, drafts, late work), progress, mastery per competency, calendar, messages, peer learning, School Mail, preferred login code method.
13. **Teacher:** classes, modules and lessons, give/take back/archive assignments and quizzes, grading with feedback, gradebook, to-do of work to grade, mastery by competency and per student, class record export to Excel, printable attendance sheet, announcements, approving best peer answers.
14. **Admin:** create/edit/archive accounts, bulk import from Excel, reset passwords (temporary password, change required), unlock accounts, reset a student's authenticator, subjects/classes/enrollment, announcements, dashboard slides, content monitoring, peer moderation and blocked words, help & support, reports and audit log.
15. **Super Admin:** everything an admin can do, plus admin accounts, System Settings (login code channel), and Login Activity: every login with device, IP, result and method, Active sessions with a Log out button, CSV export.
16. **Why have both Admin and Super Admin?** Separation of duties: admins run the school year; only the owner can create or change admin accounts and security settings, so a compromised admin can't take over the system.

### 4. System flow

17. **Walk us through account creation to first login.** Admin creates the account (or imports Excel) with a temporary password (12 characters from the form; Excel imports give students 10). The student gets a School Mail welcome. At first login: password → forced password change → link an authenticator app (QR code) → 8 backup codes → portal.
18. **What if the student can't link an app right away?** They can't get in without it: linking the app, then adding and confirming their Gmail, is required at the first login, with no "Set up later" and no text code in its place. This stops someone who knows only a temporary password and types any mobile number from getting in. A student without a phone gets help from the adviser, who can link the app with them; a lost phone later is covered by backup codes, "Send to your registered email", or the admin removing the app so it can be linked again.
19. **Assignment to gradebook?** Teacher gives an assignment (points, due date, competency) → student submits (file or text) → teacher grades with feedback → student is notified → the gradebook and mastery update.
20. **How is mastery connected?** Each activity is tagged with a competency; mastery is the student's points ÷ possible points on that competency's activities.

### 5. Technology stack

21. **Why React?** Component-based UI shared across four portals; large community; React 19.
22. **Why Vite and Tailwind?** Fast builds and dev server; Tailwind keeps one consistent design system and makes dark mode and mobile layouts manageable.
23. **Why Node.js and Express 5?** Same language (JavaScript) front and back; Express is simple and mature; Express 5 handles async errors.
24. **Why MySQL?** Relational data (users, classes, enrollments, submissions) with foreign keys and transactions; free; widely available on Philippine hosting.
25. **What is sharp for?** Resizing and compressing uploaded photos and images on the server so pages load fast and files stay small.
26. **Other libraries?** bcrypt (password hashing), jsonwebtoken (sessions), nodemailer (real email when enabled), qrcode (authenticator QR), read-excel-file (bulk import), docx-preview (view Word submissions in the browser).

### 6. Database design

27. **Main tables?** `users` + `user_profiles`, `subjects`, `classes` (a subject taught to a section by a teacher), `class_enrollments`, `modules` / `module_lessons`, `assignments`, `submissions`, `lesson_progress`, `announcements`, `conversations` / `chat_messages`, `discussions`, `notifications`, `school_mail`, `activity_logs`, `login_events`, `user_sessions`. 44 tables.
28. **Key relationships?** A class belongs to one subject and one teacher (with co-teachers); students join classes through `class_enrollments` (many-to-many); assignments belong to a subject/class; submissions are unique per (assignment, student).
29. **Is it normalized?** Mostly 3NF: profiles separate from login data, enrollments as a junction table, codes hashed in their own tables.
    *If they follow up:* "Section name repeats in `classes`." True: there's no `sections` table yet; a section is the class name. It's a known improvement.
30. **How do you change the database?** Numbered SQL migrations (001–047), applied once each by `npm run migrate` and recorded in `schema_migrations`. Every teammate's database ends up identical.
31. **What are `messages`, `quizzes`, `schedules`?** Early tables no longer used (chat moved to `chat_messages`, quizzes into lessons). Planned for removal. (Don't pretend they're used.)

### 7. Security

32. **How are passwords stored?** bcrypt hashes, never plain text. Rules: 8+ characters with upper, lower, number, symbol and no easy words; 12+ for Admin and Super Admin.
33. **How does login work?** Password → (students and teachers) 6-digit code from an authenticator app (TOTP, 30-second codes, each code works once) → session in an httpOnly cookie (scripts can't read it).
34. **Why an authenticator app instead of SMS?** Free, works offline, no SMS cost or carrier approval; SMS can still be enabled (`OTP_CHANNEL=sms`) when approved.
35. **Why are Admin and Super Admin exempt from codes?** It was a client decision for this phase so administrators aren't locked out during setup. Compensating controls: 12-character passwords, lockout, single session, new-device School Mail alert, every login and failure in Login Activity. It's one setting to require codes (`ADMIN_REQUIRE_OTP`, `SUPERADMIN_REQUIRE_OTP`).
    *If they follow up:* "Isn't that backwards?" Yes. For the live system we recommend turning it on; the code supports it already.
36. **Isn't the hidden owner login security through obscurity?** The shortcut is not the protection. The server only accepts the Super Admin on `/auth/owner-login` and refuses it on the normal login with the same generic message; 12-character password, 15-minute lock, audit log and alerts. Hiding the form just avoids advertising it.
37. **What is single session?** One active login per account; logging in elsewhere ends the older session ("Session ended. Logged in on another device."). Prevents shared accounts and stolen sessions.
38. **Lockout?** 5 wrong passwords → locked 5 minutes (Super Admin 15 via the pop-up); the account gets a School Mail notice; admins can unlock.
39. **What do audit logs record?** Who did what, when, from which IP and device: accounts created, passwords reset, content moderation, settings changed. Admins see entries without IP/device; only the Super Admin sees login data.
40. **What is Login Activity?** Super Admin only: every login try (success/failed, reason, method, device, IP), unknown usernames, repeated failures highlighted, Active sessions with Log out, CSV export, kept 90 days.
41. **Profanity filter: how and limits?** Built-in English/Filipino list plus admin-added words; catches look-alikes (f*ck, sh1t), repeated letters, spacing, and near-misspellings for Filipino words; safe-word list avoids false positives. Limits: can't understand context or sarcasm, other dialects not covered, images not checked; peer posts by students also go through admin approval.
42. **File upload security?** Only allowed types (PDF, Office, images, TXT, ZIP), the file's first bytes must match its type, 10 MB max, stored outside the web folder, served only to users allowed to see it, with a fixed content type. Optional antivirus scan.
43. **SQL injection and XSS?** Every query uses parameters (`?`), never string concatenation. React escapes all text; no raw HTML rendering.

### 8. Data privacy and ethics (RA 10173)

44. **What personal data do you collect?** Name, school email/username, LRN, mobile number, guardian name and number, home address, ID photo; schoolwork; messages; login IP address and device.
45. **Why each?** LRN identifies the learner for school records; guardian contact for emergencies; mobile for login codes when SMS is on; IP/device for security investigation.
46. **Who can see it?** Teachers: name and LRN of their own students only. Admins: contact, guardian, address. Only the Super Admin: IP, device, login history. Students: their own data.
47. **How long is it kept?** Login records 90 days (`LOGIN_ACTIVITY_DAYS`); backups: newest 14. Other records follow the school's retention schedule (to be set by the school).
    *If they follow up:* "So audit logs are kept forever?" Currently yes; a retention period per record type is a planned setting.
48. **Consent? Students are minors.** The legal basis is the school's educational mandate; the privacy notice is shown at login, and guardian consent is part of school enrollment forms. A first-login acknowledgment can be added.
49. **Who is the Data Protection Officer?** The school designates one; the privacy notice has the field ready. (Fill it in before the defense if you can.)

### 9. School Mail

50. **Why isn't it real email?** `srtvhs.edu.ph` has no mail server (no MX records), so messages to school addresses can't be delivered. School Mail is an in-app inbox for each school email so notices still reach students.
51. **How would it connect to real email?** One setting: `MAIL_DRIVER=gmail`, `brevo` or `smtp` with credentials; the same messages are then sent as real email. The code for Gmail, Brevo and SMTP is already there.

### 10. SMS and OTP

52. **What if SMS isn't approved?** Nothing breaks: the default login code is the authenticator app; SMS options are hidden unless an SMS service is configured. Demo mode shows the code on screen for testing only, never in production.
53. **What if a student loses their phone?** Backup codes (8, each works once), or an admin resets the authenticator and the student links a new app at next login.

### 11. Grading and mastery

54. **How is the average computed?** Points earned ÷ points possible for the grading period. Graded work counts its score; missing work (deadline passed, nothing submitted) counts as 0; ungraded or not-yet-due work isn't counted yet.
    *Example (real demo data, ELS STEM 11-A, 1st Term):* Andrea Santos got 35/40 and 90/100 → 125/140 = 89%. Daniel Bautista got 33/40 with the report still ungraded → 33/40 = 82.5% → 83%.
55. **Is that DepEd's formula?** No. DepEd weights Written Work, Performance Tasks and Quarterly Assessment and transmutes the result. Our gradebook is a raw-score average, and the Excel class record exports those scores (it doesn't apply DepEd weights). DepEd component weighting is our top future enhancement.
56. **How is mastery computed?** Same rule, but per competency: points earned ÷ possible on activities tagged with that competency. 85%+ Mastered, 75–84 Proficient, 60–74 Developing, below 60 Needs Improvement.
57. **Why is class mastery 53% but class average 61%?** Class mastery averages the competencies equally (Minerals and Rocks 20%, Earth's Subsystems 86% → 53%). Class average averages each student's overall percent, where the 40-point and 100-point activities weigh by points.
58. **Why does a missing assignment count as zero but an ungraded one doesn't?** Missing means the student didn't submit by the deadline; ungraded means the teacher hasn't checked it yet, so it shouldn't hurt the student.

### 12. Testing

59. **What tests exist?** 30 automated backend tests (`npm test`): security (password rules, tokens, upload signatures), content and SMS. During development we also ran browser (Playwright) scenario tests for login, authenticator, Login Activity, School Mail and role access (these were not committed to the repo).
    *If they follow up:* "Where's your test evidence?" Show test-case tables in the manuscript; commit the scenario scripts.
60. **How did you test with users?** (Answer with your actual UAT: teachers/students who tried it, number of respondents, results. Don't invent numbers.)
61. **How do you know roles can't see each other's data?** Every API route checks the session's role on the server; we tested by calling the API directly as an Admin (refused for Login Activity, no IPs in logs).

### 13. Deployment, cost, scalability

62. **Where will it be hosted?** A Node.js host (or the school's server) plus MySQL; HTTPS required; `NODE_ENV=production` refuses to start with the root DB user or empty password.
63. **Cost?** Software is free/open source. Hosting: a small VPS (around ₱500–1,500/month); SMS only if enabled (per message); authenticator is free.
64. **What if 2,000 students use it?** One Node server handles hundreds of concurrent requests; MySQL indexes on the main lookups; request limits per user. For more: a bigger server or two app servers behind a load balancer (then shared rate limits via Redis and shared file storage). Files are capped at 10 MB.
65. **Backups and maintenance?** `npm run backup` creates a SQL dump (keeps the newest 14); migrations update the database; logs for troubleshooting.

### 14. Evaluation

66. **How will you evaluate the system?** ISO/IEC 25010 characteristics (functional suitability, performance efficiency, usability, reliability, security, maintainability) with a Likert questionnaire for students, teachers and ICT staff, plus user acceptance testing on the main flows.
67. **What does "security" mean in your evaluation?** Confidentiality (role access, Login Activity owner-only), integrity (grading conflict check, audit logs), authenticity (authenticator), accountability (logs).

### 15. Hard and trick questions

68. **"Show me where the login lockout is in the code."** `backend/src/middleware/rateLimit.js` (`loginLimit`, 5 tries, table `login_failures`) and `backend/src/controllers/auth.controller.js` (`loginWith`).
69. **"What happens if two teachers grade the same submission at the same time?"** The second save is refused: "Maria Reyes graded this on … while you had it open. The page now shows their grade." (`saveGrade` in `teacher.controller.js`).
70. **"What if the server goes down during a quiz?"** The start time is stored on the server, so the timer keeps running; answers not yet submitted are lost; there's a 60-second grace at the end. (Check before the defense how a teacher can reopen the quiz or allow another attempt, so you can answer the follow-up.)
71. **"Can a student see another student's grades?"** No. Every student endpoint filters by the logged-in student's id from the session, not from the request.
72. **"Can a student change the role in the browser to become admin?"** No. The role is inside the signed token, and the server checks the database on every request; a changed role ends the session.
73. **"Where are files stored?"** In `backend/uploads` (or `UPLOADS_DIR`), outside the web folder, served only through permission-checked routes.
74. **"Why do admins not see IP addresses?"** Login data is personal data; only the Super Admin needs it for security, so the API never sends it to admins.
75. **"What happens if someone types the Super Admin's username on the normal login page?"** "Incorrect username or password.", the same as a wrong password, and it counts toward the lock.
76. **"How does the authenticator code work without internet?"** TOTP: the phone and server share a secret; both compute the same 6-digit code from the current 30-second time window.
77. **"What if the phone's clock is wrong?"** One window before or after is accepted (±30 seconds); beyond that the code fails.
78. **"Are your grading periods college terms?"** No. They are the 1st, 2nd and 3rd Term, as SRTVHS uses. They are stored in the database, and the admin sets their start and end dates on the Grading Periods page; the current term opens first in Modules, Gradebook and Mastery.

---

## 4. Demo script and checklist

### 10-minute demo script

| Time | Account | Do | Say |
|---|---|---|---|
| 0:00 | (none) | Show the login page, light mode. | "TraiSki is SRTVHS's learning system for online classes during heat suspensions." |
| 0:30 | Admin | Log in. User Management → Add account (show live checks, name field refusing numbers, temporary password). | "Admins create accounts; the student must change the password and link an authenticator at first login." |
| 1:30 | Admin | Classes & Subjects → a section's enrollment. Reports & Logs (no IPs shown). | "Admins manage classes; audit logs show who did what." |
| 2:30 | Teacher | Log in (authenticator code from your phone). Classes → a class → give an assignment with a competency. | "Teachers organize modules by grading period and tag competencies." |
| 4:00 | Student | Log in (authenticator). Subjects → open the assignment → submit a PDF. Show a timed quiz. | "Students submit files or text; quizzes are timed on the server." |
| 5:30 | Teacher | Grade the submission with feedback. Gradebook → explain the average. Mastery → weakest competency. Export to Excel. | "The gradebook updates immediately; mastery shows which competency needs reteaching." |
| 7:00 | Student | Notification of the grade; My Mastery; School Mail filters. | |
| 8:00 | Super Admin | 3-light shortcut → owner login. Reports & Logs → Login Activity: failed logins, Active sessions → Log out a session (show the student's screen: "Session ended by administrator."). | "Only the owner sees login data; any session can be ended." |
| 9:30 | (any) | Dark mode and phone view (browser device toolbar). | "It works on phones and in dark mode." |

### Checklist (night before and 30 minutes before)

- [ ] Backend (`npm run dev` in `backend/`) and frontend (`npm run dev` in `frontend/`) running; open `http://localhost:5173`.
- [ ] MySQL running; `npm run migrate` says up to date.
- [ ] Demo accounts with **realistic names**, one per role, passwords written down privately:
  - Student (e.g., student123), Teacher (teacher456), Admin (12+ character password), Super Admin (owner, via the 3 lights).
- [ ] **Authenticator linked** on the demo student and teacher (on the presenter's phone), backup codes printed; OR Login code set to **Off** in System Settings, and you know why you're doing it.
- [ ] Phone clock set automatically (codes depend on time).
- [ ] One class with a full grading period of data (5+ activities, most students graded).
- [ ] One pending submission ready to grade; one quiz with a short timer.
- [ ] A PDF ready on the desktop for submission.
- [ ] Login Activity has a few failed logins (type a wrong password twice before the defense).
- [ ] SMS: not needed (authenticator). If asked, explain `OTP_CHANNEL`.
- [ ] Internet only needed if hosted; local demo works offline. Have a hotspot ready.
- [ ] Browser zoom 100–110%, other tabs closed, notifications off, dark mode off at start.
- [ ] Fresh database dump made (`npm run backup`) so you can restore if the demo data breaks.
- [ ] Know where 3 things are in the code: lockout (`rateLimit.js`), grading rule (`frontend/src/utils/grading.js`), authenticator (`backend/src/utils/totp.js`).

---

## 5. Avoid-saying list

| Don't say | Say instead |
|---|---|
| "It's 100% secure." | "We applied layered controls: hashed passwords, authenticator, lockout, single session, audit logs, file checks." |
| "Nobody can find the Super Admin login." | "The server only accepts the owner on its own login route; the hidden form just avoids advertising it." |
| "We follow DepEd grading." (it doesn't yet) | "The gradebook is a raw-score average; DepEd component weighting is our next enhancement." |
| "Admins don't need 2FA." | "It's off for this phase by client request, with compensating controls; one setting turns it on." |
| "The students get an email." | "They get it in School Mail, the in-app inbox for their school email; real email is one setting once the school has a mail server." |
| "SMS works." | "Login codes use an authenticator app; SMS is ready to enable once a sender name is approved." |
| "We tested everything." | "We ran 30 automated backend tests and scenario tests for every role; here are our test cases." |
| "That's just demo data." (about "Test Teacher") | Rename the accounts so you never have to say it. |
| "I don't know, my groupmate did that." | "That part is in [file]; it works like this…" Know your teammates' parts. |
| "The AI made it." | Explain the design decisions and show you understand the code. |
| "It can handle unlimited users." | "One server handles a school of this size; for more, add servers and a load balancer." |
| "Privacy isn't an issue because it's a school." | "We collect only what's needed, limit who sees it by role, and keep login records 90 days, per RA 10173." |
