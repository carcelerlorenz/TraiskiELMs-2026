import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { notifyUsers } from "../utils/notify.js";
import { clearBlockedWords } from "../utils/profanity.js";
import { messages } from "../utils/messages.js";
import { isOwner } from "../middleware/owner.middleware.js";
import { loginLogActions } from "../utils/loginEvents.js";
import { personName } from "../utils/ownerPrivacy.js";
import { shownLesson } from "../utils/lessons.js";

const contentTables = {
    assignments: { table: "assignments", key: "assignment_id", label: "Assignment" },
    modules: { table: "modules", key: "module_id", label: "Module" },
    materials: { table: "materials", key: "material_id", label: "Material" }
};
const contentStatus = ["visible", "hidden", "archived"];


// CONTENT MONITORING: every assignment and learning material, with its subject,
// author, the sections taking that subject, and (for assignments) submission progress.
// The subject is the class's CURRENT subject (content moved to another subject
// shows under the new one); archived subjects and classes are left out.
export async function getContent(req, res) {
    try {
        const owner = await isOwner(req.user.user_id);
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
                ${personName("u", owner)} AS author_name,
                a.status,
                a.updated_at,
                ROUND(100 * (SELECT COUNT(DISTINCT sub.student_id) FROM submissions sub
                              WHERE sub.assignment_id = a.assignment_id AND sub.status <> 'draft')
                    / NULLIF((SELECT COUNT(DISTINCT e.student_id) FROM class_enrollments e
                              JOIN classes c ON c.class_id = e.class_id
                              WHERE (a.class_id IS NOT NULL AND c.class_id = a.class_id)
                                 OR (a.class_id IS NULL AND c.subject_id = a.subject_id)), 0)) AS progress
             FROM assignments a
             LEFT JOIN classes ac ON ac.class_id = a.class_id
             JOIN subjects s ON s.subject_id = COALESCE(ac.subject_id, a.subject_id)
             LEFT JOIN users u ON u.user_id = a.created_by
             WHERE a.assigned_at IS NOT NULL AND s.status = 'active' AND (ac.class_id IS NULL OR ac.status = 'active')
             UNION ALL
             SELECT
                'modules',
                m.module_id,
                m.title,
                s.subject_name,
                c.name,
                ${personName("u", owner)},
                m.status,
                m.updated_at,
                NULL
             FROM modules m
             JOIN classes c ON c.class_id = m.class_id
             JOIN subjects s ON s.subject_id = c.subject_id
             LEFT JOIN users u ON u.user_id = m.created_by
             WHERE c.status = 'active' AND s.status = 'active'
             UNION ALL
             SELECT
                'materials',
                m.material_id,
                m.title,
                s.subject_name,
                (SELECT GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ', ')
                   FROM classes c WHERE c.subject_id = m.subject_id),
                ${personName("u", owner)},
                m.status,
                m.updated_at,
                NULL
             FROM materials m
             JOIN subjects s ON s.subject_id = m.subject_id
             LEFT JOIN users u ON u.user_id = m.uploaded_by
             WHERE s.status = 'active'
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
            message: "Failed to load learning content."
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
                message: "Invalid content type."
            });
        }

        if (!contentStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: messages.invalidStatus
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
            message: "Status updated."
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
        const owner = await isOwner(req.user.user_id);
        const [discussions] = await pool.query(
            `SELECT
                d.discussion_id,
                d.title,
                d.content,
                d.status,
                d.review_note,
                d.created_at,
                s.subject_name,
                ${personName("u", owner)} AS author_name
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
                ${personName("u", owner)} AS author_name,
                ${personName("ab", owner)} AS approved_by_name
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
                ${personName("u", owner)} AS reporter_name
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
            message: "Failed to load discussions."
        });
    }
}


// After a moderation decision, the people who reported it hear the outcome
// (never who else reported it), and the author hears when their post or
// comment is hidden or archived, and why. Notifications open Peer Learning.
const peerNote = (userIds, title, message) =>
    notifyUsers(userIds, { title, message, category: "Community", page: "Peer Learning" });
const shortTitle = (text, max = 60) => `"${text.length > max ? `${text.slice(0, max - 1)}…` : text}"`;

async function openReports(where, params) {
    const [rows] = await pool.query(
        `SELECT reported_by, reason FROM discussion_reports WHERE ${where} AND status <> 'resolved'`,
        params
    );
    return { reporters: [...new Set(rows.map((row) => row.reported_by))], reasons: [...new Set(rows.map((row) => row.reason))] };
}

async function tellOutcome({ reporters, reasons }, { what, title, authorId, status, wasRemoved }) {
    const removed = status === "hidden" || status === "archived";
    if (reporters.length) {
        await peerNote(
            reporters,
            "Your report was reviewed",
            removed
                ? `Thank you. We reviewed your report in ${shortTitle(title)} and removed the ${what} from Peer Learning.`
                : `Thank you. We reviewed your report in ${shortTitle(title)}. It follows the Peer Learning rules, so it stays visible.`
        );
    }
    if (authorId && removed) {
        await peerNote(
            [authorId],
            `Your ${what} was hidden`,
            `Your ${what} in ${shortTitle(title)} was hidden by the school's moderator${reasons.length ? ` after it was reported for: ${reasons.join(", ").toLowerCase()}` : ""}. Please follow the Peer Learning rules.`
        );
    }
    if (authorId && status === "visible" && wasRemoved) {
        await peerNote([authorId], `Your ${what} is visible again`, `Your ${what} in ${shortTitle(title)} was reviewed and is visible again.`);
    }
}

// MODERATE A DISCUSSION
// visible: restore and resolve its reports; hidden/archived: change visibility
// and close its reports (action taken); resolved: close the reports on the
// post and its comments without changing visibility.
export async function moderateDiscussion(req, res) {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!["visible", "hidden", "archived", "resolved"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: messages.invalidStatus
            });
        }

        const [rows] = await pool.query("SELECT title, created_by, status FROM discussions WHERE discussion_id = ?", [id]);

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Discussion not found."
            });
        }
        // "Resolve all reports" also covers the reports on the post's comments.
        const reportScope = status === "resolved"
            ? "(discussion_id = ? OR reply_id IN (SELECT reply_id FROM discussion_replies WHERE discussion_id = ?))"
            : "discussion_id = ? AND reply_id IS NULL";
        const scopeParams = status === "resolved" ? [id, id] : [id];
        const reports = await openReports(reportScope, scopeParams);

        if (status !== "resolved") {
            await pool.query(
                "UPDATE discussions SET status = ? WHERE discussion_id = ?",
                [status === "visible" ? "active" : status, id]
            );
        }

        await pool.query(
            `UPDATE discussion_reports SET status = 'resolved' WHERE ${reportScope} AND status <> 'resolved'`,
            scopeParams
        );
        await tellOutcome(reports, { what: "post", title: rows[0].title, authorId: rows[0].created_by, status, wasRemoved: rows[0].status !== "active" });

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
                message: messages.invalidStatus
            });
        }

        const [rows] = await pool.query(
            `SELECT d.title, r.user_id AS author_id, r.status AS reply_status, CONCAT_WS(' ', u.first_name, u.middle_name, u.last_name, u.suffix) AS author_name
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

        const reports = await openReports("reply_id = ?", [id]);
        // Restoring clears who removed it; hiding or archiving records this admin.
        await pool.query(
            "UPDATE discussion_replies SET status = ?, removed_by = ?, removed_at = ? WHERE reply_id = ?",
            status === "visible" ? ["active", null, null, id] : [status, req.user.user_id, new Date(), id]
        );

        // Every decision (restore, hide, archive) closes the comment's reports.
        await pool.query(
            "UPDATE discussion_reports SET status = 'resolved' WHERE reply_id = ? AND status <> 'resolved'",
            [id]
        );
        await tellOutcome(reports, { what: "comment", title: rows[0].title, authorId: rows[0].author_id, status, wasRemoved: rows[0].reply_status !== "active" });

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


// TEACHING ACTIVITY: for each active class, what the teacher has done in
// TraiSki (modules published, assignments given, grading) and how far the
// students are. Signs of activity, not a verdict on the teacher.
const classAssignment = "(a.class_id = c.class_id OR (a.class_id IS NULL AND a.subject_id = c.subject_id)) AND a.status <> 'archived'";
const enrolled = "EXISTS (SELECT 1 FROM class_enrollments e WHERE e.class_id = c.class_id AND e.student_id = sub.student_id)";

export async function getTeachingActivity(req, res) {
    try {
        const [classes] = await pool.query(
            `SELECT c.class_id, c.name AS section, s.subject_name,
                    CONCAT_WS(' ', u.first_name, u.middle_name, u.last_name, u.suffix) AS teacher_name, p.last_seen_at AS teacher_last_seen,
                    (SELECT COUNT(*) FROM class_enrollments e WHERE e.class_id = c.class_id) AS students,
                    (SELECT COUNT(*) FROM assignments a WHERE ${classAssignment} AND a.assigned_at IS NOT NULL) AS assignments_given,
                    (SELECT COUNT(*) FROM assignments a WHERE ${classAssignment} AND a.assigned_at IS NULL) AS assignments_not_given,
                    (SELECT COUNT(*) FROM submissions sub JOIN assignments a ON a.assignment_id = sub.assignment_id
                      WHERE ${classAssignment} AND ${enrolled} AND sub.status = 'pending') AS waiting,
                    (SELECT COUNT(*) FROM submissions sub JOIN assignments a ON a.assignment_id = sub.assignment_id
                      WHERE ${classAssignment} AND ${enrolled} AND sub.status = 'pending'
                        AND sub.submitted_at < NOW() - INTERVAL 7 DAY) AS waiting_over_week,
                    (SELECT AVG(TIMESTAMPDIFF(HOUR, sub.submitted_at, sub.checked_at)) FROM submissions sub
                       JOIN assignments a ON a.assignment_id = sub.assignment_id
                      WHERE ${classAssignment} AND ${enrolled} AND sub.status = 'checked' AND sub.checked_at >= sub.submitted_at) AS grading_hours,
                    (SELECT COUNT(*) FROM module_lessons l JOIN modules m ON m.module_id = l.module_id
                      WHERE m.class_id = c.class_id AND m.published = 1 AND m.status = 'visible' AND ${shownLesson}) AS lessons,
                    (SELECT COUNT(*) FROM lesson_progress lp JOIN module_lessons l ON l.lesson_id = lp.lesson_id
                       JOIN modules m ON m.module_id = l.module_id
                       JOIN class_enrollments e ON e.class_id = m.class_id AND e.student_id = lp.student_id
                      WHERE m.class_id = c.class_id AND m.published = 1 AND m.status = 'visible' AND ${shownLesson} AND lp.completed_at IS NOT NULL) AS lessons_done
             FROM classes c
             JOIN subjects s ON s.subject_id = c.subject_id
             LEFT JOIN users u ON u.user_id = c.teacher_id
             LEFT JOIN user_profiles p ON p.user_id = c.teacher_id
             WHERE c.status = 'active'
             ORDER BY teacher_name, s.subject_name, c.name`
        );
        const [periods] = await pool.query(
            `SELECT class_id, grading_period, COUNT(*) AS total, SUM(published = 1) AS published
             FROM modules WHERE status <> 'archived'
             GROUP BY class_id, grading_period`
        );
        const periodsByClass = {};
        for (const row of periods) {
            (periodsByClass[row.class_id] ??= []).push({ period: row.grading_period, total: Number(row.total), published: Number(row.published) });
        }
        res.json({
            success: true,
            data: classes.map((row) => {
                const modulePeriods = periodsByClass[row.class_id] ?? [];
                const students = Number(row.students);
                const lessons = Number(row.lessons);
                return {
                    ...row,
                    students,
                    modules_total: modulePeriods.reduce((sum, item) => sum + item.total, 0),
                    modules_published: modulePeriods.reduce((sum, item) => sum + item.published, 0),
                    module_periods: modulePeriods,
                    assignments_given: Number(row.assignments_given),
                    assignments_not_given: Number(row.assignments_not_given),
                    waiting: Number(row.waiting),
                    waiting_over_week: Number(row.waiting_over_week),
                    grading_days: row.grading_hours === null ? null : Math.round(Number(row.grading_hours) / 2.4) / 10,
                    progress: students && lessons ? Math.round((100 * Number(row.lessons_done)) / (students * lessons)) : null,
                };
            }),
        });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Teaching activity error:", error);
        res.status(500).json({ success: false, message: "Failed to load the teaching activity report." });
    }
}


// ACTIVITY LOGS (most recent first)
// The Super Admin sees every entry with its IP address and device. Other
// admins see neither IP nor device, no login or session entries, nothing
// naming the Super Admin's account, and the Super Admin's own actions as done
// by "System"; decided here, not on the page.
export async function getActivityLogs(req, res) {
    try {
        const owner = await isOwner(req.user.user_id);
        const [rows] = owner
            ? await pool.query(
                `SELECT
                    l.log_id,
                    l.action,
                    l.target,
                    l.category,
                    l.created_at,
                    l.ip_address,
                    l.device,
                    COALESCE(CONCAT_WS(' ', u.first_name, u.middle_name, u.last_name, u.suffix), 'System') AS actor_name
                 FROM activity_logs l
                 LEFT JOIN users u ON u.user_id = l.actor_id
                 ORDER BY l.created_at DESC, l.log_id DESC
                 LIMIT 500`
            )
            : await pool.query(
                `SELECT
                    l.log_id,
                    l.action,
                    l.target,
                    l.category,
                    l.created_at,
                    COALESCE(${personName("u", false)}, 'System') AS actor_name
                 FROM activity_logs l
                 LEFT JOIN users u ON u.user_id = l.actor_id
                 WHERE l.action NOT IN (?)
                   AND NOT EXISTS (
                       SELECT 1 FROM users o JOIN user_profiles op ON op.user_id = o.user_id
                       WHERE op.is_owner = 1
                         AND (l.target = o.username OR l.target LIKE CONCAT('%(', o.username, ')%') OR l.target LIKE CONCAT(o.username, ':%'))
                   )
                 ORDER BY l.created_at DESC, l.log_id DESC
                 LIMIT 500`,
                [loginLogActions]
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
            message: "Failed to load activity logs."
        });
    }
}


// BLOCKED WORDS: refused in new text, "****" in older text (see utils/profanity.js).
export async function getBlockedWords(req, res) {
    try {
        const [rows] = await pool.query(
            `SELECT b.word_id, b.word, b.language, b.created_at,
                    ${personName("u", await isOwner(req.user.user_id))} AS added_by
             FROM blocked_words b
             LEFT JOIN users u ON u.user_id = b.created_by
             ORDER BY b.language, b.word`
        );
        res.status(200).json({ success: true, data: rows });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get blocked words error:", error);
        res.status(500).json({ success: false, message: "Failed to load blocked words." });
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
