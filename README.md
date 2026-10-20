# TraiSki LMS

The learning management system for San Rafael Technological and Vocational
High School (SRTVHS): student, teacher and admin portals.

- `backend/`: Express API and MySQL (port 4000)
- `frontend/`: React + Vite site (port 5173)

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
   `student123` (password `12345` outside production). A second pair,
   `teacher456` and `student456`, shares their classes, for testing
   teacher-to-teacher and student-to-student messages.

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

After the password, TraiSki texts a 6-digit code to the user's phone. Without
an SMS service key it runs in demo mode and shows the code on the sign-in
page. Set `SIGN_IN_CODES=off` in `backend/.env` to sign in with the password
only. See `backend/.env.example` for the SMS settings.

## Useful commands (in `backend/`)

| Command | What it does |
|---|---|
| `npm run setup` | Every database step, in order (safe to repeat) |
| `npm run migrate` | Only the table changes |
| `npm run backup` | Saves a `.sql` copy to `backend/backups` (set `MYSQLDUMP_PATH` in `.env` if `mysqldump` is not found) |
| `npm test` | Runs the automated checks (no database needed) |
