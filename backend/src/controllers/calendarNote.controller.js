import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { maskBlockedWords } from "../utils/profanity.js";

// Personal calendar notes (teachers and students). Every query is limited to
// the signed-in user's own notes, so another user's note is simply "not found".

const tags = ["reminder", "meeting", "todo"];
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

const columns = `note_id, DATE_FORMAT(note_date, '%Y-%m-%d') AS note_date,
                 TIME_FORMAT(note_time, '%H:%i') AS note_time, title, description, tag, created_at, updated_at`;

// Checks and tidies a note from the request body; returns { note } or { problem }.
async function readNote(body) {
    const title = String(body.title ?? "").replace(/\s+/g, " ").trim();
    const description = String(body.description ?? "").trim();
    const date = String(body.date ?? "");
    const time = body.time ? String(body.time) : "";
    const tag = body.tag || "reminder";

    if (!title) return { problem: "Enter a title for the note." };
    if (title.length > 100) return { problem: "The title must be 100 characters or fewer." };
    if (description.length > 1000) return { problem: "The description must be 1,000 characters or fewer." };
    if (!datePattern.test(date) || Number.isNaN(new Date(`${date}T00:00:00Z`).getTime())) return { problem: "Choose a valid date." };
    const year = Number(date.slice(0, 4));
    if (year < 2000 || year > 2100) return { problem: "Choose a date between 2000 and 2100." };
    if (time && !timePattern.test(time)) return { problem: "Choose a valid time, or leave it empty." };
    if (!tags.includes(tag)) return { problem: "Choose Reminder, Meeting or To-do." };

    return {
        note: {
            title: (await maskBlockedWords(title)).text,
            description: description ? (await maskBlockedWords(description)).text : null,
            date,
            time: time || null,
            tag
        }
    };
}

// GET /api/calendar-notes?from=YYYY-MM-DD&to=YYYY-MM-DD (both optional)
export async function listNotes(req, res) {
    try {
        const from = datePattern.test(req.query.from ?? "") ? req.query.from : "2000-01-01";
        const to = datePattern.test(req.query.to ?? "") ? req.query.to : "2100-12-31";
        const [rows] = await pool.query(
            `SELECT ${columns} FROM calendar_notes
             WHERE user_id = ? AND note_date BETWEEN ? AND ?
             ORDER BY note_date, note_time IS NULL, note_time, note_id`,
            [req.user.user_id, from, to]
        );
        res.json({ success: true, data: rows });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("List calendar notes error:", error);
        res.status(500).json({ success: false, message: "Failed to load your notes." });
    }
}

export async function createNote(req, res) {
    try {
        const { note, problem } = await readNote(req.body);
        if (problem) return res.status(400).json({ success: false, message: problem });
        const [[{ count }]] = await pool.query("SELECT COUNT(*) AS count FROM calendar_notes WHERE user_id = ?", [req.user.user_id]);
        if (count >= 1000) return res.status(400).json({ success: false, message: "You have reached the limit of 1,000 notes. Delete old notes first." });

        const [result] = await pool.query(
            "INSERT INTO calendar_notes (user_id, note_date, note_time, title, description, tag) VALUES (?, ?, ?, ?, ?, ?)",
            [req.user.user_id, note.date, note.time, note.title, note.description, note.tag]
        );
        const [[saved]] = await pool.query(`SELECT ${columns} FROM calendar_notes WHERE note_id = ?`, [result.insertId]);
        res.status(201).json({ success: true, message: "Note added.", data: saved });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Create calendar note error:", error);
        res.status(500).json({ success: false, message: "Failed to add the note." });
    }
}

export async function updateNote(req, res) {
    try {
        const { note, problem } = await readNote(req.body);
        if (problem) return res.status(400).json({ success: false, message: problem });
        const [result] = await pool.query(
            `UPDATE calendar_notes SET note_date = ?, note_time = ?, title = ?, description = ?, tag = ?
             WHERE note_id = ? AND user_id = ?`,
            [note.date, note.time, note.title, note.description, note.tag, req.params.id, req.user.user_id]
        );
        if (!result.affectedRows) return res.status(404).json({ success: false, message: "Note not found." });
        const [[saved]] = await pool.query(`SELECT ${columns} FROM calendar_notes WHERE note_id = ?`, [req.params.id]);
        res.json({ success: true, message: "Note saved.", data: saved });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Update calendar note error:", error);
        res.status(500).json({ success: false, message: "Failed to save the note." });
    }
}

export async function deleteNote(req, res) {
    try {
        const [result] = await pool.query("DELETE FROM calendar_notes WHERE note_id = ? AND user_id = ?", [req.params.id, req.user.user_id]);
        if (!result.affectedRows) return res.status(404).json({ success: false, message: "Note not found." });
        res.json({ success: true, message: "Note deleted." });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Delete calendar note error:", error);
        res.status(500).json({ success: false, message: "Failed to delete the note." });
    }
}
