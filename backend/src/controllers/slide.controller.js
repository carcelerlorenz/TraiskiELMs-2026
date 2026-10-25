import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";

// Dashboard slides: school events and news at the top of the student and
// teacher dashboards. Everyone logged in reads the ones meant for them;
// only administrators add, change, order or remove them.

const maxImageLength = 3 * 1024 * 1024; // a 2 MB picture as a data URL
const imagePattern = /^data:(image\/(?:png|jpe?g|webp));base64,(.+)$/i;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const audiences = ["all", "student", "teacher"];

// Today in the school's time zone (Manila), as yyyy-mm-dd.
const schoolToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());

const slideColumns = `slide_id, title, details, DATE_FORMAT(event_date, '%Y-%m-%d') AS event_date,
    image IS NOT NULL AS has_image, link_url, audience,
    DATE_FORMAT(show_from, '%Y-%m-%d') AS show_from, DATE_FORMAT(show_until, '%Y-%m-%d') AS show_until,
    visible, position, updated_at`;

// The slides for the signed-in student or teacher, in order.
export async function getMySlides(req, res) {
    try {
        const today = schoolToday();
        const [slides] = await pool.query(
            `SELECT ${slideColumns} FROM dashboard_slides
             WHERE visible = 1 AND audience IN ('all', ?)
               AND (show_from IS NULL OR show_from <= ?) AND (show_until IS NULL OR show_until >= ?)
             ORDER BY position, slide_id`,
            [req.user.role, today, today]
        );
        res.json({ success: true, data: slides });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get slides error:", error);
        res.status(500).json({ success: false, message: "Failed to load the slides." });
    }
}

// The slide's picture (cached by the browser; the URL changes when it does).
export async function getSlideImage(req, res) {
    try {
        const [[row]] = await pool.query("SELECT image, audience, visible FROM dashboard_slides WHERE slide_id = ?", [req.params.id]);
        const match = imagePattern.exec(row?.image ?? "");
        const allowed = row && (req.user.role === "admin" || (row.visible && (row.audience === "all" || row.audience === req.user.role)));
        if (!match || !allowed) return res.status(404).json({ success: false, message: "No picture." });
        res.set("Cache-Control", "private, max-age=86400");
        res.type(match[1]).send(Buffer.from(match[2], "base64"));
    } catch (error) {
        console.error("Get slide image error:", error);
        res.status(500).json({ success: false, message: "Failed to load the picture." });
    }
}

// ADMIN: every slide, including hidden, scheduled and ended ones.
export async function getAllSlides(req, res) {
    try {
        const [slides] = await pool.query(`SELECT ${slideColumns} FROM dashboard_slides ORDER BY position, slide_id`);
        res.json({ success: true, data: slides, today: schoolToday() });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Get all slides error:", error);
        res.status(500).json({ success: false, message: "Failed to load the slides." });
    }
}

// Checks the form; returns { problem } or { values } ready for the database.
// image: a data URL (new picture), null (remove it) or undefined (keep it).
function readSlide(body) {
    const text = (value) => String(value ?? "").trim();
    const title = text(body.title);
    const details = text(body.details);
    const link = text(body.link_url);
    const date = (value) => (text(value) ? text(value) : null);
    const eventDate = date(body.event_date);
    const showFrom = date(body.show_from);
    const showUntil = date(body.show_until);
    const audience = audiences.includes(body.audience) ? body.audience : null;

    if (!title) return { problem: "Enter a title." };
    if (title.length > 80) return { problem: "Keep the title to 80 characters or fewer." };
    if (details.length > 200) return { problem: "Keep the details to 200 characters or fewer." };
    if (!audience) return { problem: "Choose who sees the slide." };
    for (const value of [eventDate, showFrom, showUntil]) {
        if (value && (!datePattern.test(value) || Number.isNaN(Date.parse(value)))) return { problem: "Enter dates as dates (yyyy-mm-dd)." };
    }
    if (showFrom && showUntil && showFrom > showUntil) return { problem: "\"Show until\" must be on or after \"Show from\"." };
    if (link) {
        let url;
        try {
            url = new URL(link);
        } catch {
            return { problem: "Enter the link as a full web address, starting with https://." };
        }
        if (url.protocol !== "https:" && url.protocol !== "http:") return { problem: "The link must start with https://." };
        if (link.length > 500) return { problem: "The link is too long." };
    }
    if (body.image !== undefined && body.image !== null && (typeof body.image !== "string" || !imagePattern.test(body.image) || body.image.length > maxImageLength)) {
        return { problem: "The picture must be a JPG, PNG or WebP image smaller than 2 MB." };
    }
    return {
        values: {
            title,
            details: details || null,
            event_date: eventDate,
            link_url: link || null,
            audience,
            show_from: showFrom,
            show_until: showUntil,
            visible: body.visible === false ? 0 : 1,
        },
    };
}

export async function createSlide(req, res) {
    try {
        const { problem, values } = readSlide(req.body);
        if (problem) return res.status(400).json({ success: false, message: problem });
        const [[{ next }]] = await pool.query("SELECT COALESCE(MAX(position), 0) + 1 AS next FROM dashboard_slides");
        await pool.query("INSERT INTO dashboard_slides SET ?", [{ ...values, image: req.body.image ?? null, position: next, created_by: req.user.user_id }]);
        await logActivity(req, "Dashboard slide added", values.title, "Content");
        res.status(201).json({ success: true, message: "Slide added." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Create slide error:", error);
        res.status(500).json({ success: false, message: "Failed to add the slide." });
    }
}

export async function updateSlide(req, res) {
    try {
        const { problem, values } = readSlide(req.body);
        if (problem) return res.status(400).json({ success: false, message: problem });
        const changes = req.body.image === undefined ? values : { ...values, image: req.body.image };
        const [result] = await pool.query("UPDATE dashboard_slides SET ? WHERE slide_id = ?", [changes, req.params.id]);
        if (!result.affectedRows) return res.status(404).json({ success: false, message: "Slide not found." });
        await logActivity(req, "Dashboard slide changed", values.title, "Content");
        res.json({ success: true, message: "Slide saved." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Update slide error:", error);
        res.status(500).json({ success: false, message: "Failed to save the slide." });
    }
}

// Swaps a slide with the one before or after it; body { direction: "up" | "down" }.
export async function moveSlide(req, res) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const [rows] = await connection.query("SELECT slide_id FROM dashboard_slides ORDER BY position, slide_id FOR UPDATE");
        const ids = rows.map((row) => row.slide_id);
        const from = ids.indexOf(Number(req.params.id));
        const to = from + (req.body.direction === "up" ? -1 : 1);
        if (from === -1) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: "Slide not found." });
        }
        if (to >= 0 && to < ids.length) {
            [ids[from], ids[to]] = [ids[to], ids[from]];
            for (const [index, id] of ids.entries()) {
                await connection.query("UPDATE dashboard_slides SET position = ? WHERE slide_id = ?", [index + 1, id]);
            }
        }
        await connection.commit();
        res.json({ success: true, message: "Order saved." });
    } catch (error) {
        await connection.rollback();
        if (dbErrorResponse(res, error)) return;
        console.error("Move slide error:", error);
        res.status(500).json({ success: false, message: "Failed to change the order." });
    } finally {
        connection.release();
    }
}

export async function deleteSlide(req, res) {
    try {
        const [[slide]] = await pool.query("SELECT title FROM dashboard_slides WHERE slide_id = ?", [req.params.id]);
        if (!slide) return res.status(404).json({ success: false, message: "Slide not found." });
        await pool.query("DELETE FROM dashboard_slides WHERE slide_id = ?", [req.params.id]);
        await logActivity(req, "Dashboard slide removed", slide.title, "Content");
        res.json({ success: true, message: "Slide removed." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Delete slide error:", error);
        res.status(500).json({ success: false, message: "Failed to remove the slide." });
    }
}
