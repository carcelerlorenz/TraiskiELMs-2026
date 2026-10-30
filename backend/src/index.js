import dotenv from "dotenv";
import { refreshGradingPeriods } from "./utils/gradingPeriods.js";
import app from "./app.js";
import pool from "./config/database.js";
import { smsDemoMode } from "./utils/sms.js";
import { startRetentionJob } from "./utils/privacy.js";
import { startKeepAwake } from "./utils/keepAwake.js";

dotenv.config();

const PORT = process.env.PORT || 4000;

// Every sign-in token is signed with JWT_SECRET: a short or missing secret
// would let someone forge tokens, so refuse to start without a strong one.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error("JWT_SECRET in .env is missing or too short (use at least 32 random characters). The server was not started.");
    process.exit(1);
}

// The database login: on the live server it must not be MySQL's all-powerful
// root account, and it must have a password. (Locally this is only a warning.)
const weakDatabaseLogin = process.env.DB_USER === "root" || !process.env.DB_PASSWORD;
if (weakDatabaseLogin && process.env.NODE_ENV === "production") {
    console.error("DB_USER is root or DB_PASSWORD is empty. Create a separate MySQL user with a strong password for TraiSki (see README). The server was not started.");
    process.exit(1);
}
if (weakDatabaseLogin) {
    console.warn("Warning: the database login is root or has no password. Fine for development; use a separate MySQL user with a password on a live server.");
}

// A promise nobody awaited failed: log it instead of letting it go unnoticed.
process.on("unhandledRejection", (reason) => {
    console.error("Unhandled promise rejection:", reason);
});

// The process is in an unknown state: log and exit so the process manager
// (nodemon, pm2, the hosting platform) starts a clean one.
process.on("uncaughtException", (error) => {
    console.error("Uncaught exception, restarting:", error);
    process.exit(1);
});

async function startServer() {

    try {

        const connection = await pool.getConnection();

        console.log("MySQL connected successfully!");

        connection.release();

        // The admin's grading periods (utils/gradingPeriods.js).
        await refreshGradingPeriods();

        const server = app.listen(PORT, () => {
            console.log(`TraiSki server running on port ${PORT}`);
            startKeepAwake();
            if (smsDemoMode) {
                console.warn("SMS is in demo mode (no SEMAPHORE_API_KEY or PHILSMS_API_TOKEN): codes are not texted. They show on the page only for a browser on this computer, never in production. Do not put TraiSki online like this.");
            }
        });

        // Stalled clients cannot hold connections open: headers must arrive
        // within 20 s; a whole request (a 10 MB upload on slow mobile data
        // included) within 5 minutes.
        server.headersTimeout = 20_000;
        server.requestTimeout = 300_000;

        // Deletes records past their retention period (utils/privacy.js).
        startRetentionJob();

    } catch (error) {

        console.error(
            "Database connection failed:",
            error.message
        );
        process.exitCode = 1;

    }

}

startServer();
