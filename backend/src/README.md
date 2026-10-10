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

5. Add the demo logins (admin, teacher123, student123 — password 12345):
   npm run seed:demo

6. Optional — add the example school data (teachers, students, classes):
   npm run seed:examples

7. Run the development server:
   npm run dev