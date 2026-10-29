import pool from "../config/database.js";
import { describeDevice, requestIp } from "./device.js";

// Records an action for the admin "Reports & Logs" page, with the IP address
// and device it came from. Logging must never break the request that
// triggered it, so failures are only reported. actorId: for actions before
// the session exists (logging in).
export async function logActivity(req, action, target, category, actorId = null) {
    try {
        await pool.query(
            `INSERT INTO activity_logs (actor_id, action, target, category, ip_address, device)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [actorId ?? req.user?.user_id ?? null, action, target ?? null, category, requestIp(req), describeDevice(req.headers?.["user-agent"])]
        );
    } catch (error) {
        console.error("Activity log error:", error.message);
    }
}
