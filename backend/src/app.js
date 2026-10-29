import express from "express";
import cors from "cors";
import userRoutes from "./routes/user.routes.js";
import subjectRoutes from "./routes/subject.routes.js";
import authRoutes from "./routes/auth.routes.js";
import schoolMailRoutes from "./routes/schoolMail.routes.js";
import announcementRoutes from './routes/announcement.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import messageRoutes from './routes/message.routes.js';
import discussionRoutes from './routes/discussion.routes.js';
import classRoutes from './routes/class.routes.js';
import supportRoutes from './routes/support.routes.js';
import adminRoutes from './routes/admin.routes.js';
import teacherRoutes from './routes/teacher.routes.js';
import studentRoutes from './routes/student.routes.js';
import slideRoutes from './routes/slide.routes.js';
import calendarNoteRoutes from './routes/calendarNote.routes.js';
import { authenticateToken } from "./middleware/auth.middleware.js";
import { getGradingPeriods } from "./controllers/gradingPeriod.controller.js";
import { getMySchedule } from "./controllers/schedule.controller.js";
import {
    announcementLimit,
    apiLimit,
    clientKey,
    loginLimit,
    messageLimit,
    newConversationLimit,
    peerPostLimit,
    supportLimit,
    recoveryLimit,
    uploadLimit,
    writeLimit
} from "./middleware/rateLimit.js";
import { limitTextFields } from "./middleware/limitTextFields.js";
import { recordRequest } from "./utils/usageMonitor.js";
import { messages } from "./utils/messages.js";

const app = express();

app.disable("x-powered-by");

// Basic browser protections for every response.
app.use((req, res, next) => {
    res.set({
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "no-referrer",
    });
    if (req.secure) res.set("Strict-Transport-Security", "max-age=15552000");
    next();
});
// Behind a proxy or load balancer (Render, Railway, Nginx, Cloudflare...), set
// TRUST_PROXY (e.g. 1) so limits see each visitor's real IP address.
if (process.env.TRUST_PROXY) {
    const hops = Number(process.env.TRUST_PROXY);
    app.set("trust proxy", Number.isInteger(hops) ? hops : process.env.TRUST_PROXY === "true");
}

// CORS_ORIGIN: comma-separated list of sites allowed to call the API (e.g. the
// deployed frontend URL). Unset = any site, as before.
// The sign-in cookie is only accepted from these sites. Without CORS_ORIGIN,
// development allows the local Vite app; a production build served on the
// same site as the API needs no entry.
const allowedOrigins = process.env.CORS_ORIGIN?.split(",").map((origin) => origin.trim()).filter(Boolean);
const devOrigins = ["http://localhost:5173", "http://127.0.0.1:5173"];
const corsOrigins = allowedOrigins?.length ? allowedOrigins : process.env.NODE_ENV === "production" ? [] : devOrigins;
app.use(cors({ origin: corsOrigins, credentials: true }));
if (!allowedOrigins?.length && process.env.NODE_ENV === "production") {
    console.warn("CORS_ORIGIN is not set: only a frontend on the same site as this API can log in. Set it to your frontend's URL in .env if it is on another site.");
}

// Usage tracking for alerts (see utils/usageMonitor.js).
app.use((req, res, next) => {
    res.on("finish", () => recordRequest(clientKey(req), res.statusCode));
    next();
});

// Limits are checked before a request body is read, so an abusive caller
// cannot make the server download large bodies.
const uploadPath = /^\/api\/(?:student\/assignments\/\d+\/submission|teacher\/modules\/\d+\/(?:handout|materials|cover))$/;
app.use("/api", apiLimit, writeLimit);
app.use((req, res, next) => ((req.method === "PUT" || req.method === "POST") && uploadPath.test(req.path) ? uploadLimit(req, res, next) : next()));

// Assignment files (up to 10 MB) arrive as base64; profile photos as data URLs.
const uploadBody = express.json({ limit: "15mb" });
const profileBody = express.json({ limit: "5mb" });
const jsonBody = express.json({ limit: "1mb" });
app.use((req, res, next) => {
    // Pictures: your own photo (/auth/me), an ID photo the admin sets
    // (/users/:id/photo), or a dashboard slide's picture (/slides).
    const photoPath = req.path === "/api/auth/me" || /^\/api\/users\/\d+\/photo$/.test(req.path) || /^\/api\/slides(?:\/\d+)?$/.test(req.path);
    const parser = uploadPath.test(req.path) ? uploadBody : photoPath ? profileBody : jsonBody;
    parser(req, res, next);
});
app.use(limitTextFields);

// Per-action limits (they need the parsed body or apply to one route only).
app.post("/api/auth/login", loginLimit);
app.post("/api/auth/owner-login", loginLimit);
app.post("/api/auth/recover/start", recoveryLimit);
app.post("/api/auth/recover/text", recoveryLimit);
app.post("/api/auth/recover/gmail", recoveryLimit);
app.post("/api/auth/recover/verify", recoveryLimit);
app.post("/api/messages/conversations/:id/messages", messageLimit);
app.post("/api/messages/conversations/direct", newConversationLimit);
app.post("/api/messages/conversations/group", newConversationLimit);
app.post("/api/discussions", peerPostLimit);
app.post("/api/discussions/reports", peerPostLimit);
app.post("/api/discussions/:id/replies", peerPostLimit);
app.post("/api/support-concerns", supportLimit);
app.post("/api/announcements", announcementLimit);

app.get("/", (req, res) => {
    res.json({
        message: "TraiSki API is running"
    });
});

app.use("/api/users", userRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/school-mail", schoolMailRoutes);

app.use('/api/announcements', announcementRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/discussions', discussionRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/support-concerns', supportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/slides', slideRoutes);
app.use('/api/calendar-notes', calendarNoteRoutes);
app.get("/api/grading-periods", authenticateToken, getGradingPeriods);
app.get("/api/schedule", authenticateToken, getMySchedule);

// Unknown API paths answer in JSON like every other endpoint.
app.use("/api", (req, res) => {
    res.status(404).json({ success: false, message: "Not found." });
});

// Last-resort error handler: malformed or oversized requests get a clear
// answer, and nothing about the server's internals is sent back.
// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
    if (res.headersSent) return;
    if (error.type === "entity.too.large") {
        return res.status(413).json({ success: false, message: "Request too large." });
    }
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({ success: false, message: "Invalid request." });
    }
    console.error("Unhandled request error:", error);
    res.status(500).json({ success: false, message: messages.connection });
});

export default app;