# TraiSki - Backend

Backend API and database services for the TraiSki platform.

## Tech Stack
* Node.js & Express
* MySQL

## Getting Started

1. Install dependencies:
   npm install

2. Configure environment variables:
   Copy `.env.example` to `.env` and fill in your MySQL credentials and port.

3. Create an empty database in MySQL (the name you set as `DB_NAME`, e.g. `traiski_db`):
   CREATE DATABASE traiski_db;

4. Create the tables:
   npm run migrate

5. Add the demo logins (admin, teacher123, student123, and teacher456 and
   student456 for testing messages between two of the same role — password 12345):
   npm run seed:demo

6. Optional — add the example school data (teachers, students, classes):
   npm run seed:examples

7. Run the development server:
   npm run dev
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
