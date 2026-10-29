# TraiSki - Backend

The REST API and database for the TraiSki LMS, built with Node.js, Express 5
and MySQL 8. The React frontend calls it under `/api`.

## Getting started

Run these in `backend/` (the main README has the full first-time steps):

1. Create an empty MySQL database, e.g. `CREATE DATABASE traiski_db;`
2. Copy `.env.example` to `.env` and fill in the MySQL login, the database
   name and a long random `JWT_SECRET`.
3. `npm install`
4. `npm run setup`: creates the tables, demo logins, example data, lessons,
   rubrics and handouts. Safe to run as often as you like.
5. `npm run dev`: starts the API on port 4000.

Demo logins: `npm run setup` creates `admin`, `teacher123`, `student123`,
`teacher456` and `student456` with the password in `SEED_EXAMPLE_PASSWORD`
(default `Srtvhs@2026`, refused when `NODE_ENV=production`). Admin passwords
must have 12 characters and no easy word, so `admin` is asked to choose a new
password at its first login. Passwords of the defense demo accounts are kept
in `DEMO_ACCOUNTS.local.md` at the project root, which git ignores
(`*.local.md`); never put real passwords in a README.

## How the code is organized

| Folder | Job |
|---|---|
| `index.js` | Starts the server after checking the settings and the database |
| `app.js` | Security headers, request limits, and every route |
| `routes/` | Which URL goes to which controller function, and who may call it |
| `middleware/` | Checks before the logic: signed in, right role, request limits, text length |
| `controllers/` | The logic: check the input, query MySQL, answer in JSON |
| `utils/` | Shared helpers: notifications, uploads, activity logs, SMS, blocked words |
| `config/database.js` | The MySQL connection pool |
| `scripts/` | Setup, migrations, demo data and backups |
| `../migrations/` | Numbered SQL files that create and change the tables |
| `../test/` | Automated tests (`npm test`, no database needed) |

## Database security (live server)

The server refuses to start with `NODE_ENV=production` if `DB_USER` is `root`
or `DB_PASSWORD` is empty. Give TraiSki its own MySQL user that can only read
and change data in its own database (run as root once, with a strong password):

```sql
CREATE USER 'traiski_app'@'localhost' IDENTIFIED BY 'a-long-random-password';
GRANT SELECT, INSERT, UPDATE, DELETE ON traiski_db.* TO 'traiski_app'@'localhost';

-- Migrations change tables, so run `npm run migrate` with a separate user:
CREATE USER 'traiski_migrate'@'localhost' IDENTIFIED BY 'another-long-random-password';
GRANT ALL PRIVILEGES ON traiski_db.* TO 'traiski_migrate'@'localhost';
```

Then set `DB_USER=traiski_app` and its password in `.env`. Also:

- Keep `.env`, `backups/` and `uploads/` private (they are not in git). The
  backups contain every account's password hash.
- If the database is on another machine, connect over TLS and allow only the
  app server's address in the firewall.
