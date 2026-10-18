import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { clearBlockedWords } from "../utils/profanity.js";
import { notifyUsers } from "../utils/notify.js";

const contentTables = {
    assignments: { table: "assignments", key: "assignment_id", label: "Assignment" },
    modules: { table: "modules", key: "module_id", label: "Module" },
    materials: { table: "materials", key: "material_id", label: "Material" }
};
const contentStatus = ["visible", "hidden", "archived"];


// CONTENT MONITORING: every assignment and learning material, with its subject,
// author, the sections taking that subject, and (for assignments) submission progress.
export async function getContent(req, res) {
    try {
        const [rows] = await pool.query(
            `SELECT
                'assignments' AS source,
                a.assignment_id AS content_id,
                a.title,
                s.subject_name,
                COALESCE(
                    (SELECT c.name FROM classes c WHERE c.class_id = a.class_id),
                    (SELECT GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ', ')
                       FROM classes c WHERE c.subject_id = a.subject_id)
                ) AS class_names,
                CONCAT(u.first_name, ' ', u.last_name) AS author_name,
                a.status,
                a.updated_at,
                ROUND(100 * (SELECT COUNT(DISTINCT sub.student_id) FROM submissions sub
                              WHERE sub.assignment_id = a.assignment_id AND sub.status <> 'draft')
                    / NULLIF((SELECT COUNT(DISTINCT e.student_id) FROM class_enrollments e
                              JOIN classes c ON c.class_id = e.class_id
                              WHERE (a.class_id IS NOT NULL AND c.class_id = a.class_id)
                                 OR (a.class_id IS NULL AND c.subject_id = a.subject_id)), 0)) AS progress
             FROM assignments a
             JOIN subjects s ON s.subject_id = a.subject_id
             LEFT JOIN users u ON u.user_id = a.created_by
             WHERE a.assigned_at IS NOT NULL
             UNION ALL
             SELECT
                'modules',
                m.module_id,
                m.title,
                s.subject_name,
                c.name,
                CONCAT(u.first_name, ' ', u.last_name),
                m.status,
                m.updated_at,
                NULL
             FROM modules m
             JOIN classes c ON c.class_id = m.class_id
             JOIN subjects s ON s.subject_id = c.subject_id
             LEFT JOIN users u ON u.user_id = m.created_by
             UNION ALL
             SELECT
                'materials',
                m.material_id,
                m.title,
                s.subject_name,
                (SELECT GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ', ')
                   FROM classes c WHERE c.subject_id = m.subject_id),
                CONCAT(u.first_name, ' ', u.last_name),
                m.status,
                m.updated_at,
                NULL
             FROM materials m
             JOIN subjects s ON s.subject_id = m.subject_id
             LEFT JOIN users u ON u.user_id = m.uploaded_by
             ORDER BY updated_at DESC`
        );

        res.status(200).json({
            success: true,
            data: rows.map((row) => ({
                ...row,
                type: contentTables[row.source].label,
                // MySQL returns ROUND() of a division as a DECIMAL string.
                progress: row.progress === null ? null : Number(row.progress)
            }))
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get content error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve learning content."
        });
    }
}


// SET CONTENT STATUS (visible / hidden / archived)
export async function updateContentStatus(req, res) {
    try {
        const { source, id } = req.params;
        const { status } = req.body;
        const target = contentTables[source];

        if (!target) {
            return res.status(400).json({
                success: false,
                message: "Content type must be assignments or materials."
            });
        }

        if (!contentStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be visible, hidden, or archived."
            });
        }

        const [rows] = await pool.query(
            `SELECT title FROM ${target.table} WHERE ${target.key} = ?`,
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Content not found."
            });
        }

        await pool.query(
            `UPDATE ${target.table} SET status = ? WHERE ${target.key} = ?`,
            [status, id]
        );

        await logActivity(req, `Content ${status}`, rows[0].title, "Content");

        res.status(200).json({
            success: true,
            message: "Content status updated."
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Update content status error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update content status."
        });
    }
}


// PEER MODERATION: discussions with their replies and reports.
export async function getDiscussionsForModeration(req, res) {
    try {
        const [discussions] = await pool.query(
            `SELECT
                d.discussion_id,
                d.title,
                d.content,
                d.status,
                d.created_at,
                s.subject_name,
                CONCAT(u.first_name, ' ', u.last_name) AS author_name
             FROM discussions d
             JOIN subjects s ON s.subject_id = d.subject_id
             LEFT JOIN users u ON u.user_id = d.created_by
             ORDER BY d.created_at DESC`
        );

        const [replies] = await pool.query(
            `SELECT
                r.reply_id,
                r.discussion_id,
                r.content,
                r.status,
                r.created_at,
                CONCAT(u.first_name, ' ', u.last_name) AS author_name,
                CONCAT(ab.first_name, ' ', ab.last_name) AS approved_by_name
             FROM discussion_replies r
             LEFT JOIN users u ON u.user_id = r.user_id
             LEFT JOIN users ab ON ab.user_id = r.approved_by
             ORDER BY r.created_at`
        );

        const [reports] = await pool.query(
            `SELECT
                rp.report_id,
                rp.discussion_id,
                rp.reply_id,
                rp.reason,
                rp.details,
                rp.status,
                rp.created_at,
                CONCAT(u.first_name, ' ', u.last_name) AS reporter_name
             FROM discussion_reports rp
             LEFT JOIN users u ON u.user_id = rp.reported_by
             ORDER BY rp.created_at`
        );

        const data = discussions.map((discussion) => ({
            ...discussion,
            reports: reports.filter(
                (report) => report.discussion_id === discussion.discussion_id && !report.reply_id
            ),
            replies: replies
                .filter((reply) => reply.discussion_id === discussion.discussion_id)
                .map((reply) => ({
                    ...reply,
                    reports: reports.filter((report) => report.reply_id === reply.reply_id)
                }))
        }));

        res.status(200).json({
            success: true,
            data
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get discussions for moderation error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve discussions."
        });
    }
}


// MODERATE A DISCUSSION
// visible: restore and resolve its reports; hidden/archived: change visibility;
// resolved: close its reports without changing visibility.
export async function moderateDiscussion(req, res) {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!["visible", "hidden", "archived", "resolved"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be visible, hidden, archived, or resolved."
            });
        }

        const [rows] = await pool.query("SELECT title FROM discussions WHERE discussion_id = ?", [id]);

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Discussion not found."
            });
        }

        if (status !== "resolved") {
            await pool.query(
                "UPDATE discussions SET status = ? WHERE discussion_id = ?",
                [status === "visible" ? "active" : status, id]
            );
        }

        if (status === "visible" || status === "resolved") {
            await pool.query(
                `UPDATE discussion_reports SET status = 'resolved'
                 WHERE discussion_id = ? AND reply_id IS NULL AND status <> 'resolved'`,
                [id]
            );
        }

        await logActivity(
            req,
            status === "resolved" ? "Peer report resolved" : `Peer post ${status}`,
            rows[0].title,
            "Moderation"
        );

        res.status(200).json({
            success: true,
            message: "Discussion updated."
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Moderate discussion error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update discussion."
        });
    }
}


// MODERATE A REPLY: visible restores it and resolves its reports.
export async function moderateReply(req, res) {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!["visible", "hidden", "archived"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be visible, hidden, or archived."
            });
        }

        const [rows] = await pool.query(
            `SELECT d.title, CONCAT(u.first_name, ' ', u.last_name) AS author_name
             FROM discussion_replies r
             JOIN discussions d ON d.discussion_id = r.discussion_id
             LEFT JOIN users u ON u.user_id = r.user_id
             WHERE r.reply_id = ?`,
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Reply not found."
            });
        }

        // Restoring clears who removed it; hiding or archiving records this admin.
        await pool.query(
            "UPDATE discussion_replies SET status = ?, removed_by = ?, removed_at = ? WHERE reply_id = ?",
            status === "visible" ? ["active", null, null, id] : [status, req.user.user_id, new Date(), id]
        );

        if (status === "visible") {
            await pool.query(
                "UPDATE discussion_reports SET status = 'resolved' WHERE reply_id = ? AND status <> 'resolved'",
                [id]
            );
        }

        await logActivity(
            req,
            `Peer comment ${status}`,
            `${rows[0].author_name} • ${rows[0].title}`,
            "Moderation"
        );

        res.status(200).json({
            success: true,
            message: "Reply updated."
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Moderate reply error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update reply."
        });
    }
}


// ACTIVITY LOGS (most recent first)
export async function getActivityLogs(req, res) {
    try {
        const [rows] = await pool.query(
            `SELECT
                l.log_id,
                l.action,
                l.target,
                l.category,
                l.created_at,
                COALESCE(CONCAT(u.first_name, ' ', u.last_name), 'System') AS actor_name
             FROM activity_logs l
             LEFT JOIN users u ON u.user_id = l.actor_id
             ORDER BY l.created_at DESC, l.log_id DESC
             LIMIT 500`
        );

        res.status(200).json({
            success: true,
            data: rows
        });

    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get activity logs error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve activity logs."
        });
    }
}


// BLOCKED WORDS: hidden as "****" in Peer Learning (see utils/profanity.js).
export async function getBlockedWords(req, res) {
    try {
        const [rows] = await pool.query(
            `SELECT b.word_id, b.word, b.language, b.created_at,
                    CONCAT(u.first_name, ' ', u.last_name) AS added_by
             FROM blocked_words b
             LEFT JOIN users u ON u.user_id = b.created_by
             ORDER BY b.language, b.word`
        );
        res.status(200).json({ success: true, data: rows });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get blocked words error:", error);
        res.status(500).json({ success: false, message: "Failed to retrieve blocked words." });
    }
}

// body: { word, language }
export async function addBlockedWord(req, res) {
    const word = String(req.body.word ?? "").trim().toLowerCase().replace(/\s+/g, " ");
    const language = String(req.body.language ?? "").trim().slice(0, 40) || "English";

    if (!word.replace(/\*/g, "").trim()) {
        return res.status(400).json({ success: false, message: "Enter a word to block." });
    }
    if (word.length > 100) {
        return res.status(400).json({ success: false, message: "The word must be 100 characters or fewer." });
    }

    try {
        const [result] = await pool.query(
            "INSERT IGNORE INTO blocked_words (word, language, created_by) VALUES (?, ?, ?)",
            [word, language, req.user.user_id]
        );
        if (result.affectedRows === 0) {
            return res.status(409).json({ success: false, message: `“${word}” is already blocked.` });
        }
        clearBlockedWords();
        await logActivity(req, "Blocked word added", `${word} (${language})`, "Moderation");
        res.status(201).json({ success: true, message: "Word blocked." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Add blocked word error:", error);
        res.status(500).json({ success: false, message: "Failed to block the word." });
    }
}

export async function removeBlockedWord(req, res) {
    try {
        const [[row]] = await pool.query("SELECT word, language FROM blocked_words WHERE word_id = ?", [req.params.id]);
        if (!row) {
            return res.status(404).json({ success: false, message: "Word not found." });
        }
        await pool.query("DELETE FROM blocked_words WHERE word_id = ?", [req.params.id]);
        clearBlockedWords();
        await logActivity(req, "Blocked word removed", `${row.word} (${row.language})`, "Moderation");
        res.status(200).json({ success: true, message: "Word unblocked." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Remove blocked word error:", error);
        res.status(500).json({ success: false, message: "Failed to unblock the word." });
    }
}


// PROFILE PHOTOS WAITING FOR APPROVAL (oldest first)
export async function getPhotoRequests(req, res) {
    try {
        const [rows] = await pool.query(
            `SELECT u.user_id, u.first_name, u.last_name, u.username, u.email, u.role,
                    p.avatar, p.pending_avatar, p.pending_avatar_at
             FROM user_profiles p
             JOIN users u ON u.user_id = p.user_id
             WHERE p.pending_avatar IS NOT NULL AND u.status = 'active'
             ORDER BY p.pending_avatar_at, u.user_id`
        );
        res.json({ success: true, data: rows });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Photo requests error:", error);
        res.status(500).json({ success: false, message: "Could not load the photo requests." });
    }
}

// APPROVE OR REJECT A PROFILE PHOTO
// body: { decision: "approve" | "reject", reason?, submitted_at }
// `submitted_at` is the request the admin looked at: if the user has sent a
// newer photo since, nothing changes and the admin sees the new one first.
export async function reviewPhotoRequest(req, res) {
    try {
        const { decision, reason, submitted_at } = req.body;
        if (!["approve", "reject"].includes(decision)) {
            return res.status(400).json({ success: false, message: "Choose approve or reject." });
        }
        const note = String(reason ?? "").trim().slice(0, 255);

        const [[row]] = await pool.query(
            `SELECT u.user_id, u.first_name, u.last_name, u.username, p.pending_avatar_at
             FROM user_profiles p JOIN users u ON u.user_id = p.user_id
             WHERE p.user_id = ? AND p.pending_avatar IS NOT NULL`,
            [req.params.userId]
        );
        if (!row) {
            return res.status(404).json({ success: false, message: "This photo request was already handled." });
        }
        if (submitted_at && new Date(submitted_at).getTime() !== new Date(row.pending_avatar_at).getTime()) {
            return res.status(409).json({ success: false, message: "This user sent a newer photo. Review the new one." });
        }

        const [result] = decision === "approve"
            ? await pool.query(
                `UPDATE user_profiles
                 SET avatar = pending_avatar, pending_avatar = NULL, pending_avatar_at = NULL, avatar_review_note = NULL
                 WHERE user_id = ? AND pending_avatar_at = ?`,
                [row.user_id, row.pending_avatar_at]
            )
            : await pool.query(
                `UPDATE user_profiles
                 SET pending_avatar = NULL, pending_avatar_at = NULL, avatar_review_note = ?
                 WHERE user_id = ? AND pending_avatar_at = ?`,
                [note || "The photo did not meet the school's photo guidelines.", row.user_id, row.pending_avatar_at]
            );
        if (result.affectedRows === 0) {
            return res.status(409).json({ success: false, message: "This user sent a newer photo. Review the new one." });
        }

        const target = `${row.first_name} ${row.last_name} (${row.username})`;
        await logActivity(req, decision === "approve" ? "Approved profile photo" : "Rejected profile photo", target, "Accounts");
        await notifyUsers([row.user_id], {
            title: "Profile photo",
            message: decision === "approve"
                ? "Your new profile photo was approved and is now visible."
                : `Your new profile photo was not approved${note ? `: ${note}` : "."} You can choose another photo.`,
            category: "Account",
            page: "Profile"
        });

        res.json({ success: true, message: decision === "approve" ? "Photo approved." : "Photo rejected." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Photo review error:", error);
        res.status(500).json({ success: false, message: "Could not save the decision. Please try again." });
    }
}
