import pool from "../config/database.js";

// Records an action for the admin "Reports & Logs" page. Logging must never
// break the request that triggered it, so failures are only reported.
export async function logActivity(req, action, target, category) {
    try {
        await pool.query(
            `INSERT INTO activity_logs (actor_id, action, target, category)
             VALUES (?, ?, ?, ?)`,
            [req.user?.user_id ?? null, action, target ?? null, category]
        );
    } catch (error) {
        console.error("Activity log error:", error.message);
    }
}
