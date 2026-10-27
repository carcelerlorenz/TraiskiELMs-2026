import pool from "../config/database.js";
import { dbErrorResponse } from "../utils/dbErrors.js";
import { logActivity } from "../utils/activityLog.js";
import { allGradingPeriods, currentGradingPeriod, refreshGradingPeriods } from "../utils/gradingPeriods.js";

// GET /api/grading-periods (everyone signed in): the active periods in order,
// with their dates, and today's period.
export async function getGradingPeriods(req, res) {
    const periods = allGradingPeriods().filter((row) => row.active).map(({ name, starts_on, ends_on }) => ({ name, starts_on, ends_on }));
    res.json({ success: true, data: { periods, current: currentGradingPeriod() } });
}

// GET /api/admin/grading-periods: the three quarters with their dates.
export async function getAllGradingPeriods(req, res) {
    try {
        res.json({ success: true, data: await refreshGradingPeriods() });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        res.status(500).json({ success: false, message: "Failed to load grading periods." });
    }
}

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? "")) && !Number.isNaN(new Date(value).getTime());

// Checks the dates of the quarters, in their order. Returns
// { period_id, message } for the first problem, or null.
export function datesProblem(periods) {
    for (const period of periods) {
        if (!period.starts_on || !period.ends_on || !isDate(period.starts_on) || !isDate(period.ends_on)) {
            return { period_id: period.period_id, message: "Start and end dates are required." };
        }
        if (period.ends_on <= period.starts_on) {
            return { period_id: period.period_id, message: "End date must be after start date." };
        }
    }
    for (let index = 0; index + 1 < periods.length; index += 1) {
        if (periods[index].ends_on >= periods[index + 1].starts_on) {
            return { period_id: periods[index].period_id, message: `Dates overlap with ${periods[index + 1].name}.` };
        }
    }
    return null;
}

// PUT /api/admin/grading-periods  body: { periods: [{ period_id, starts_on, ends_on }] }
// SRTVHS always has the same three quarters: only their dates change here.
// Adding, removing, renaming, reordering or turning one off is refused.
export async function saveGradingPeriods(req, res) {
    try {
        const sent = Array.isArray(req.body.periods) ? req.body.periods : [];
        const rows = await refreshGradingPeriods();
        const sentIds = sent.map((period) => Number(period.period_id));
        const changesMore = sent.length !== rows.length
            || new Set(sentIds).size !== rows.length
            || sent.some((period) => {
                const row = rows.find((item) => item.period_id === Number(period.period_id));
                return !row
                    || (period.name !== undefined && period.name !== row.name)
                    || (period.active !== undefined && Boolean(period.active) !== Boolean(row.active))
                    || (period.sort_order !== undefined && Number(period.sort_order) !== row.sort_order);
            });
        if (changesMore) return res.status(400).json({ success: false, message: "Only the dates of the quarters can be changed." });

        // In quarter order, with each quarter's name for the messages.
        const periods = rows.map((row) => {
            const period = sent.find((item) => Number(item.period_id) === row.period_id);
            return { period_id: row.period_id, name: row.name, starts_on: period.starts_on || null, ends_on: period.ends_on || null };
        });
        const problem = datesProblem(periods);
        if (problem) return res.status(400).json({ success: false, ...problem });

        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();
            for (const period of periods) {
                await connection.query("UPDATE grading_periods SET starts_on = ?, ends_on = ? WHERE period_id = ?", [period.starts_on, period.ends_on, period.period_id]);
            }
            await connection.commit();
        } catch (error) {
            await connection.rollback().catch(() => {});
            throw error;
        } finally {
            connection.release();
        }
        const saved = await refreshGradingPeriods();
        await logActivity(req, "Quarter dates updated", periods.map((period) => `${period.name} ${period.starts_on} to ${period.ends_on}`).join("; "), "Class");
        res.json({ success: true, message: "Dates saved.", data: saved });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        console.error("Save grading periods error:", error);
        res.status(500).json({ success: false, message: "Failed to save the dates." });
    }
}
