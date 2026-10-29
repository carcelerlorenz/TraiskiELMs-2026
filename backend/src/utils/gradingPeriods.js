import pool from "../config/database.js";

// The grading periods (table grading_periods): SRTVHS's 1st, 2nd and 3rd
// Term, always the same three; an admin sets only their dates (Grading
// Periods page). `gradingPeriods` holds the names in order and is kept up to
// date (refreshGradingPeriods), so
// checks like gradingPeriods.includes(name) stay simple. Modules, assignments
// and hidden terms store the period's name.
export const gradingPeriods = ["1st Term", "2nd Term", "3rd Term"];
let periodRows = gradingPeriods.map((name, index) => ({ period_id: null, name, sort_order: index + 1, active: 1, starts_on: null, ends_on: null }));

export async function refreshGradingPeriods() {
    const [rows] = await pool.query(
        `SELECT period_id, name, sort_order, active,
                DATE_FORMAT(starts_on, '%Y-%m-%d') AS starts_on, DATE_FORMAT(ends_on, '%Y-%m-%d') AS ends_on
         FROM grading_periods ORDER BY sort_order, period_id`
    );
    periodRows = rows;
    const active = rows.filter((row) => row.active).map((row) => row.name);
    if (active.length) gradingPeriods.splice(0, gradingPeriods.length, ...active);
    return rows;
}

// The dates weekly classes repeat between: the 2nd Term's dates, or
// Nov 1, 2026 to Jan 31, 2027 while the admin has not set them.
export function classMeetingRange() {
    const term = periodRows.find((row) => row.name === "2nd Term" && row.starts_on && row.ends_on);
    return term ? { from: term.starts_on, to: term.ends_on, term: term.name } : { from: "2026-11-01", to: "2027-01-31", term: "2nd Term" };
}

// Every period, inactive ones too (the admin's Grading Periods page).
export const allGradingPeriods = () => periodRows;

// Today's period from the admin's dates (school time); the first active
// period when no dates cover today.
export function currentGradingPeriod(today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" })) {
    const active = periodRows.filter((row) => row.active);
    const match = active.find((row) => row.starts_on && row.ends_on && row.starts_on <= today && today <= row.ends_on);
    return match?.name ?? active[0]?.name ?? gradingPeriods[0];
}
