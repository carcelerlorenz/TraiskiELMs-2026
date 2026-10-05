import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// The school's time zone. Dates are saved and read in this zone, and MySQL's
// NOW() uses it too, so due dates never shift when the server or database
// runs somewhere else (cloud hosts usually run in UTC).
export const dbTimezone = process.env.DB_TIMEZONE || "+08:00";

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    timezone: dbTimezone,
    // At most this many database connections; extra requests wait their turn
    // (no queue cap: a burst of users should be slower, not get errors; the
    // per-user rate limits keep any one caller from flooding the queue).
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
    queueLimit: 0,
    connectTimeout: 10_000
});

// Runs before anything else on each new connection.
pool.pool.on("connection", (connection) => {
    connection.query("SET time_zone = ?", [dbTimezone]);
});

export default pool;
