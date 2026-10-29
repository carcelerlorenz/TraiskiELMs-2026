# TraiSki LMS

The learning management system for San Rafael Technological and Vocational
High School (SRTVHS): student, teacher, admin and Super Admin portals, so
classes can continue online when classes are suspended (for example on very
hot days).

- `backend/`: Express API and MySQL (port 4000)
- `frontend/`: React + Vite site (port 5173)
- `tests/e2e/`: browser tests (Playwright)

## Features

**Student portal**
- Subjects, modules and lessons by grading period, with handouts and materials
- Quizzes with timers (kept on the server), attempt limits and instant scores
- Assignments: files or written answers, drafts, deadlines and late work
- Progress, My Mastery per competency, calendar of deadlines, notifications
- Messages with classmates and teachers; Peer Learning questions and answers
  (posts wait for approval)
- School Mail (see below); choosing a preferred login code method

**Teacher portal**
- Classes with modules, lessons, handouts and materials, by grading period
- Assignments and quizzes: give, take back, archive, late-work and quiz settings,
  each tagged with a learning competency
- Grading with feedback (a grade changed by another teacher at the same time is
  caught), gradebook, a to-do of work to grade
- Mastery per competency and per student, class record export (Excel),
  printable attendance sheet
- Class announcements, messages, approving the best Peer Learning answers

**Schedule**
- The school uses 3 terms (1st, 2nd and 3rd Term; the admin sets their dates in
  Grading Periods). Sections are EDISON (Grade 11 STEM) and ARISTOTLE (Grade 12
  STEM). Students and teachers have a My Schedule page (Monday to Friday) and
  see their classes on the Calendar, repeating weekly within the 2nd Term. The
  Term 2 schedule was loaded from the school's file (kept out of git);
  the Admin and Super Admin change it in Classes & Subjects > Schedule (add,
  edit, delete slots; overlaps of section, teacher or room are refused).

**Admin portal**
- Accounts: create (one by one or from Excel), edit, archive, reset passwords,
  unlock, reset a student's or teacher's authenticator app. Names take letters
  only; the role is confirmed when the account is created and can't be changed.
  Students need an LRN and teachers an Employee ID: their first temporary
  password is the last name + LRN / Employee ID ("Delacruz136512090001"),
  changed at first login and expiring after 7 days unused.
- Subjects, classes and enrollment; school-wide announcements; dashboard slides
- Content monitoring, Peer Learning moderation and a blocked-words list
- Dashboard with Submissions by subject; Reports (enrollment, usage, Teaching
  activity); Help and support requests
- Records: Audit Logs (without IP addresses or devices), Archived Classes &
  Subjects and Archived Accounts. Nothing is deleted: ⋮ → Archive in Classes &
  Subjects archives a section, class or subject (hidden from teachers and
  students, records kept), Archive in User Management archives an account, and Restore
  brings it back as it was.
  Only the Super Admin can delete an archived account permanently (typing its
  username to confirm); an account with grades, submissions, posts or messages
  is anonymized as "Deleted user" so class records stay correct.
- An optional authenticator app for their own account (menu → Authenticator app)

**Super Admin (System Owner)**
- Everything an admin can do, plus administrator accounts and System Settings
  (the login code setting). System Settings is locked: it opens with the
  password and an authenticator code, stays open 5 minutes while in use, and
  locks again on leaving the page or logging out.
- Login Activity (Reports): every login try for every account (success or
  failure and why, method, device, IP address), repeated failures highlighted,
  filters, CSV export, and Active sessions with a Log out button per session
- Invisible to everyone else: never listed, and shown as "System" where its
  actions appear

## Sign-in and security

- **Passwords**: bcrypt hashes. At least 8 characters with a capital letter, a
  small letter, a number and a symbol, and no easy word; 12 for admins and the
  Super Admin. First login with a temporary password asks for a new one.
- **Privacy Notice**: everyone agrees to the Privacy Notice and Terms of Use at
  their first login; the date and version are recorded. Changing the version in
  `backend/src/utils/privacy.js` asks everyone again.
- **Authenticator app** (students and teachers): after the password, a 6-digit
  code from Google Authenticator or Microsoft Authenticator. At first login the
  account links an app with a QR code and gets 8 backup codes (each works
  once). Linking it is required on every `OTP_CHANNEL` except `off`: there
  is no "Set up later" and no text code in place of the app. Next the person
  adds their own Gmail and confirms it with a code sent to it; login codes
  can then go there ("Send to your registered email"). The first login is
  New password, Link authenticator, Add Gmail, Done, with nothing skippable.
- **Restore PIN** (admins): restoring an archived account, section, class or
  subject asks for the admin's own 6-digit PIN, like Messenger's PIN for
  encrypted chats. It is made at the first restore with the account password
  and kept only as a hash; 5 wrong PINs lock restoring for 15 minutes, and a
  forgotten PIN is replaced with the password (migration 064).
- **Use another method**: authenticator app, backup code, a code by text or by
  email, but only the methods that can really deliver a code are shown (see
  `OTP_METHODS` below). Text codes need an approved SMS service; email codes
  need a real mail service. Neither is set up yet, so today the methods are
  the authenticator app and backup codes.
- **Admins and the Super Admin** log in with the password only by default
  (`ADMIN_REQUIRE_OTP=false`, `SUPERADMIN_REQUIRE_OTP=false`); set them to `true`
  to require codes. They still have the 12-character rule, the lock, a new-device
  alert and Login Activity.
- **One session per account** (`SINGLE_SESSION=true`): logging in somewhere else
  ends the older session ("Session ended. Logged in on another device.").
  Idle sessions sign out by themselves.
- **Lock**: 5 wrong passwords lock the account for 5 minutes (15 for the Super
  Admin's own login); an admin can unlock it.
- **Logs**: the activity log records who did what, when, from which IP address
  and device. Only the Super Admin sees IP addresses, devices and logins.
- **Inappropriate language**: a built-in English and Filipino list plus words the
  admin adds; it catches look-alike spellings (f*ck, sh1t), repeated letters and
  near misspellings, with a safe-word list against false alarms. Blocked tries
  are logged. It cannot understand context and does not check images.
- **Uploads**: only PDF, Word, Excel, PowerPoint, text, images and ZIP, up to
  10 MB; the file's first bytes must match its type; files are stored outside
  the website and served only to people allowed to see them. An antivirus scan
  runs when `ANTIVIRUS_COMMAND` is set.
- **Requests**: limits per user and per IP; writes need the app's own header;
  the sign-in token is in an httpOnly cookie.

## School Mail

Every account has a school email (`username@srtvhs.edu.ph`), but the school's
domain has no mail server yet, so TraiSki's messages to it (welcome, password
changed, new login, account locked, authenticator changes) arrive in
**School Mail**, an inbox inside TraiSki, with filters (unread, category,
date, search). When the school email can receive mail, set `MAIL_DRIVER` to
`gmail`, `brevo` or `smtp` (with that service's settings) and the same messages
go out as real email.

## Super Admin (System Owner)

- The Super Admin logs in only through the hidden "System owner login" pop-up
  on the login page. On the normal form, that account's right password gets no
  message (the password is just cleared) and still counts toward the lock. On a computer: click the 3 wall lights in the photo in order
  (left pillar, upper right, lower right), twice, within 6 seconds. On a phone or
  small window: click the flame in the logo 5 times within 3 seconds.
- "Can't access your account?" never works for the Super Admin. A lost password
  is reset on the server, by someone with the database login:

  ```
  cd backend
  npm run seed:owner -- --reset
  ```

  It prints a new temporary password once, ends every session of the account
  and clears its lock. Log in through the pop-up and choose a new password.
- Keep these steps out of anything students and teachers can read.

## Settings (`backend/.env`)

Copy `backend/.env.example` to `backend/.env`; every setting is explained there.
The main ones:

| Setting | What it does |
|---|---|
| `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT` | MySQL connection |
| `JWT_SECRET` | Long random secret that signs sign-in tokens (32+ characters) |
| `OTP_CHANNEL` | Second login step: `authenticator` (default), `sms`, `demo` (code shown on screen, never in production) or `off`. The Super Admin can change it in System Settings. |
| `OTP_METHODS` | Methods allowed under "Use another method", e.g. `authenticator,sms,email` |
| `ADMIN_REQUIRE_OTP`, `SUPERADMIN_REQUIRE_OTP` | `true` to require login codes for admins / the Super Admin |
| `SINGLE_SESSION` | One session per account (`true` by default) |
| `MAIL_DRIVER` | `internal` (School Mail, default), `gmail`, `brevo` or `smtp` |
| `SEMAPHORE_API_KEY`, `PHILSMS_API_TOKEN` | SMS service keys (text codes); empty means no texts |
| `LOGIN_ACTIVITY_DAYS` | Days login records are kept (at least 90) |
| `AUDIT_LOG_DAYS`, `SCHOOL_MAIL_DAYS` | Days audit log entries and School Mail are kept (365) |
| `MESSAGE_EXTRA_SCHOOL_YEARS`, `SCHOOL_YEAR_START_MONTH` | Messages are kept for their school year plus this many years (1); the school year starts in this month (6 = June) |
| `NODE_ENV` | `production` on the real server (refuses unsafe settings) |

A cleanup job deletes records past these periods when the server starts and
every 6 hours. The Privacy Notice shows the same periods.

## Team

| Name | Role |
|---|---|
| Lorenz Carceler | _[role: to be filled in]_ |
| _[member name: to be filled in]_ | _[role: to be filled in]_ |
| _[member name: to be filled in]_ | _[role: to be filled in]_ |

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS |
| Backend | Node.js, Express 5 |
| Database | MySQL 8 (numbered migrations) |
| Security | bcrypt, JSON Web Tokens (httpOnly cookie), authenticator codes (TOTP) |
| Images | sharp (resizes and compresses photos) |
| Testing | Node.js test runner (backend), Playwright (browser tests) |

## First time on a computer

You need Node.js 20 or newer and MySQL 8.

1. Create an empty MySQL database (for example `traiski_db`).
2. In `backend/`, copy `.env.example` to `.env` and fill in the MySQL login,
   the database name and a long random `JWT_SECRET`.
3. Install and set up:

   ```
   cd backend
   npm install
   npm run setup
   cd ../frontend
   npm install
   ```

4. Start both, each in its own terminal:

   ```
   cd backend && npm run dev
   cd frontend && npm run dev
   ```

5. Open http://localhost:5173. `npm run setup` creates demo logins (`admin`,
   `teacher123`, `student123`, `teacher456`, `student456`) with the password in
   `SEED_EXAMPLE_PASSWORD` (see `backend/src/README.md`). The Super Admin is
   created with `npm run seed:owner`. Passwords for the defense demo accounts
   are kept in `DEMO_ACCOUNTS.local.md`, which git ignores; never put real
   passwords in a README.

## After every `git pull`

```
cd backend
npm install
npm run setup
cd ../frontend
npm install
```

`npm run setup` runs every database step in the right order: new tables
(migrations), demo logins, example data, lessons, rubrics and handout PDFs.
Each step only adds what is missing, so it is safe to run as often as you like.

## Database changes (migrations)

Table changes are numbered SQL files in `backend/migrations` (`001_...` to
`048_...`). `npm run migrate` applies the ones this database has not had yet,
once each, and records them in `schema_migrations`, so every computer ends up
with the same tables. Make a backup first (`npm run backup`). A new change is a
new numbered file; never edit one that others have already applied.

## Tests

- **Backend** (no database needed): `cd backend && npm test`
- **Browser tests** (`tests/e2e/`, Playwright): they log in and click through
  the real pages, so the backend and frontend must be running on a
  **development** database (never the live one). They create temporary accounts
  named `zz.audit.*` and remove them, with their logs, when done.

  ```
  cd tests/e2e
  npm install
  npm run install-browser   # once: downloads Chromium for Playwright
  npm test                  # every test, with a summary at the end
  node run-all.mjs consent  # only the tests whose file name contains "consent"
  ```

  Screenshots from the tests are saved in `tests/e2e/screenshots/` (ignored by
  git).

## Copying data from another computer

The database and the uploaded files are separate:

- the database: a `.sql` dump (`npm run backup`, or MySQL Workbench →
  Server → Data Export);
- the files (handouts, PowerPoints, submissions, photos): the `backend/uploads`
  folder.

Import the dump, unzip the uploads into `backend/uploads`, then run
`npm run setup`. Share dumps and uploads privately: they contain accounts,
messages and password hashes. Never commit them, or any `.env` file, to GitHub.

## Putting TraiSki on a real server

- Set `NODE_ENV=production` (demo codes are then never shown, and unsafe
  settings stop the server from starting).
- Give the database its own MySQL user with a strong password instead of
  `root` with no password, and put that user in `DB_USER` / `DB_PASSWORD`
  (see `backend/src/README.md`).
- Set `CORS_ORIGIN` to the website's address and use HTTPS.
- Consider `ADMIN_REQUIRE_OTP=true` and `SUPERADMIN_REQUIRE_OTP=true`.
- For text codes, add an approved SMS sender (`SEMAPHORE_API_KEY` and
  `SEMAPHORE_SENDER_NAME`); for real email, set `MAIL_DRIVER`.
- Keep `backend/.env`, `backend/backups` and `backend/uploads` private; they
  are never uploaded to GitHub.
- Every page has its own address (for example `/subjects/ELS/assignments`), so
  the web host must send any address it does not know to `index.html` (the
  usual "single-page app" or "SPA fallback" setting). Otherwise a refresh or a
  copied link shows "Not found".

## Useful commands (in `backend/`)

| Command | What it does |
|---|---|
| `npm run setup` | Every database step, in order (safe to repeat) |
| `npm run migrate` | Only the table changes |
| `npm run backup` | Saves a `.sql` copy to `backend/backups`, keeping the newest 14 (set `MYSQLDUMP_PATH` in `.env` if `mysqldump` is not found) |
| `npm run seed:owner` | Creates the Super Admin once; `-- --reset` gives it a new temporary password |
| `npm test` | Runs the backend checks (no database needed) |
