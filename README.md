# TraiSki LMS

The learning management system for San Rafael Technological and Vocational
High School (SRTVHS): student, teacher and admin portals.

- `backend/`: Express API and MySQL (port 4000)
- `frontend/`: React + Vite site (port 5173)

## Features

**Student portal**
- Subjects, modules and lessons to read, with handouts and materials
- Quizzes with timers, attempt limits and instant scores
- Assignment submissions (files or written answers), with deadlines and late work
- Progress in each subject, calendar of deadlines, notifications
- Messages with classmates and teachers; Peer Learning questions and answers

**Teacher portal**
- Classes with modules, lessons, handouts and materials, by grading period
- Assignments and quizzes: give, take back, archive, late-work and quiz settings
- Grading with feedback, gradebook, a to-do of work to grade, mastery levels
- Class record export (Excel) and printable attendance sheet
- Class announcements, messages, approval of the best Peer Learning answers

**Admin portal**
- Accounts: create, edit, deactivate, reset passwords
- Subjects, classes and enrollment
- School-wide announcements, content monitoring, Peer Learning moderation and
  a blocked-words list
- Profile photo approval, help and support concerns, activity logs and reports

**Security**
- Passwords hashed with bcrypt; 6-digit sign-in codes by SMS
- Sign-in kept in an httpOnly cookie; every request checked for the user's role
- Wrong-password lockout, request limits, one device per student, idle sign-out
- Uploaded files checked to be the real file type and served only to allowed users

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS |
| Backend | Node.js, Express 5 |
| Database | MySQL 8 |
| Security | bcrypt, JSON Web Tokens |
| Testing | Node.js built-in test runner (`npm test` in `backend/`) |

## Team

| Name | Role |
|---|---|
| Lorenz Carceler | _[role]_ |
| _[member]_ | _[role]_ |
| _[member]_ | _[role]_ |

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

5. Open http://localhost:5173. Demo logins: `admin`, `teacher123`,
   `student123` (password `Srtvhs@2026` outside production). A second pair,
   `teacher456` and `student456`, shares their classes, for testing
   teacher-to-teacher and student-to-student messages. Grade 12 STEM
   (section Aristotle, from the school's schedule): adviser
   `r.silva@srtvhs.edu.ph` and students such as
   `carlos.dimaculangan@srtvhs.edu.ph`, same password.

## After every `git pull`

```
cd backend
npm install
npm run setup
cd ../frontend
npm install
```

`npm run setup` runs every database step in the right order: new tables,
demo logins, example data, lessons, rubrics and handout PDFs. Each step only
adds what is missing, so it is safe to run as often as you like. It also
remakes handout PDFs whose files are missing.

## Copying data from another computer

The database and the uploaded files are separate:

- the database: a `.sql` dump (`npm run backup`, or MySQL Workbench →
  Server → Data Export);
- the files (handouts, PowerPoints, submissions, photos): the `backend/uploads`
  folder.

Import the dump, unzip the uploads into `backend/uploads`, then run
`npm run setup`. Share dumps and uploads privately: they contain accounts and
messages. Never commit them, or any `.env` file, to GitHub.

## Sign-in codes

After the password, TraiSki texts a 6-digit code to the user's phone (through
Semaphore). Without an SMS service key it runs in demo mode: the code shows on
the page, but only in a browser on the same computer and never with
`NODE_ENV=production`. Set `SMS_DEMO_CODES=always` to show it on other
computers too (for a class demo), or `SIGN_IN_CODES=off` to sign in with the
password only. See `backend/.env.example` for the SMS settings.

## Super Admin (System Owner)

- The Super Admin logs in only through the hidden "System owner login"
  pop-up on the login page; the normal form answers "Incorrect username or
  password." for that account. On a computer: click the 3 wall lights in the
  photo in order (left pillar, upper right, lower right), twice, within 6
  seconds. On a phone or small window: click the flame in the logo 5 times
  within 3 seconds.
- "Can't access your account?" never works for the Super Admin. A lost
  password is reset on the server, by someone with the database login:

  ```
  cd backend
  npm run seed:owner -- --reset
  ```

  It prints a new temporary password once, ends every session of the account
  and clears its lock. Log in through the pop-up and choose a new password.
- Keep these steps out of anything students and teachers can read.

## Putting TraiSki on a real server

- Turn on SMS (`SEMAPHORE_API_KEY` and `SEMAPHORE_SENDER_NAME`) and set
  `NODE_ENV=production`, so codes are never shown on the page.
- Give the database its own MySQL user with a strong password instead of
  `root` with no password, and put that user in `DB_USER` / `DB_PASSWORD`.
- Set `CORS_ORIGIN` to the website's address and use HTTPS.
- Keep `backend/.env` private; it is never uploaded to GitHub.
- Every page has its own address (for example `/subjects/ELS/assignments`), so
  the web host must send any address it does not know to `index.html` (the
  usual "single-page app" or "SPA fallback" setting). Otherwise a refresh or a
  copied link shows "Not found".

## Useful commands (in `backend/`)

| Command | What it does |
|---|---|
| `npm run setup` | Every database step, in order (safe to repeat) |
| `npm run migrate` | Only the table changes |
| `npm run backup` | Saves a `.sql` copy to `backend/backups` (set `MYSQLDUMP_PATH` in `.env` if `mysqldump` is not found) |
| `npm test` | Runs the automated checks (no database needed) |
