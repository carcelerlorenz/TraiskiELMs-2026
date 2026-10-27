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

// GET /api/admin/grading-periods: every period, inactive ones too.
export async function getAllGradingPeriods(req, res) {
    try {
        res.json({ success: true, data: await refreshGradingPeriods() });
    } catch (error) {
        if (dbErrorResponse(res, error)) return;
        res.status(500).json({ success: false, message: "Failed to load grading periods." });
    }
}

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value ?? "")) && !Number.isNaN(new Date(value).getTime());

// Checks the list from the page; returns a message or "".
function periodsProblem(periods) {
    if (!Array.isArray(periods) || !periods.length) return "At least 1 grading period is required.";
    if (periods.length > 8) return "Maximum 8 grading periods.";
    const names = new Set();
    for (const period of periods) {
        const name = String(period.name ?? "").trim().replace(/\s+/g, " ");
        if (!name) return "Name is required.";
        if (name.length > 30) return "Name: maximum 30 characters.";
        if (!/^[\p{L}\d][\p{L}\d ]*$/u.test(name)) return "Name: letters, numbers and spaces only.";
        if (names.has(name.toLowerCase())) return `${name}: listed twice.`;
        names.add(name.toLowerCase());
        const hasStart = Boolean(period.starts_on);
        const hasEnd = Boolean(period.ends_on);
        if (hasStart !== hasEnd) return `${name}: both dates are required.`;
        if (hasStart && (!isDate(period.starts_on) || !isDate(period.ends_on))) return `${name}: invalid date.`;
        if (hasStart && period.starts_on > period.ends_on) return `${name}: the start must be before the end.`;
        period.name = name;
    }
    const active = periods.filter((period) => period.active);
    if (!active.length) return "At least 1 grading period must be active.";
    const dated = active.filter((period) => period.starts_on).sort((a, b) => a.starts_on.localeCompare(b.starts_on));
    for (let index = 1; index < dated.length; index += 1) {
        if (dated[index].starts_on <= dated[index - 1].ends_on) return `${dated[index - 1].name} and ${dated[index].name}: dates overlap.`;
    }
    return "";
}

// PUT /api/admin/grading-periods  body: { periods: [{ period_id?, name, active, starts_on, ends_on }] }
// The list order is the period order. A renamed period renames it on its
// modules, assignments and hidden terms too. Periods are made inactive, never
// deleted.
export async function saveGradingPeriods(req, res) {
    const periods = req.body.periods;
    const problem = periodsProblem(periods);
    if (problem) return res.status(400).json({ success: false, message: problem });
    const connection = await pool.getConnection();
    try {
        const [existing] = await connection.query("SELECT period_id, name FROM grading_periods");
        const byId = new Map(existing.map((row) => [row.period_id, row]));
        if (periods.some((period) => period.period_id && !byId.has(Number(period.period_id)))) {
            return res.status(400).json({ success: false, message: "Grading period not found." });
        }
        await connection.beginTransaction();
        // Temporary names first, so two periods can swap names.
        for (const row of existing) await connection.query("UPDATE grading_periods SET name = CONCAT('~', period_id) WHERE period_id = ?", [row.period_id]);
        for (const [index, period] of periods.entries()) {
            const values = [period.name, index + 1, period.active ? 1 : 0, period.starts_on || null, period.ends_on || null];
            if (period.period_id) {
                await connection.query("UPDATE grading_periods SET name = ?, sort_order = ?, active = ?, starts_on = ?, ends_on = ? WHERE period_id = ?", [...values, period.period_id]);
                const before = byId.get(Number(period.period_id)).name;
                if (before !== period.name) {
                    for (const table of ["modules", "assignments"]) {
                        await connection.query(`UPDATE ${table} SET grading_period = ? WHERE grading_period = ?`, [period.name, before]);
                    }
                    await connection.query("UPDATE IGNORE class_hidden_terms SET grading_period = ? WHERE grading_period = ?", [period.name, before]);
                }
            } else {
                await connection.query("INSERT INTO grading_periods (name, sort_order, active, starts_on, ends_on) VALUES (?, ?, ?, ?, ?)", values);
            }
        }
        // Periods left out of the list keep their place but become inactive.
        const kept = new Set(periods.filter((period) => period.period_id).map((period) => Number(period.period_id)));
        for (const row of existing.filter((item) => !kept.has(item.period_id))) {
            await connection.query("UPDATE grading_periods SET name = ?, active = 0, sort_order = 99 WHERE period_id = ?", [row.name, row.period_id]);
        }
        await connection.commit();
        const rows = await refreshGradingPeriods();
        await logActivity(req, "Grading periods updated", rows.filter((row) => row.active).map((row) => row.name).join(", "), "Class");
        res.json({ success: true, message: "Grading periods saved.", data: rows });
    } catch (error) {
        await connection.rollback().catch(() => {});
        if (dbErrorResponse(res, error)) return;
        console.error("Save grading periods error:", error);
        res.status(500).json({ success: false, message: "Failed to save grading periods." });
    } finally {
        connection.release();
    }
}
