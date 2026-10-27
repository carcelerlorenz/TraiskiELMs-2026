// A class's schedule text in the format the calendars and subject cards read:
// "Mon & Wed • 10:00 AM to 11:00 AM (Tue 11:00 AM) • Asynchronous: Thu 2:00 PM".
// Rebuilt from schedule_slots whenever a slot is added, changed or deleted, so
// subject cards show the real days and times.

const dayNames = ["", "Mon", "Tue", "Wed", "Thu", "Fri"];

const clock = (hhmm) => {
    const [hours, minutes] = hhmm.split(":").map(Number);
    return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
};
const list = (days) => (days.length > 1 ? `${days.slice(0, -1).join(", ")} & ${days.at(-1)}` : days[0]);

// Weekdays grouped by their start-end time, the most common time first.
function byTime(rows) {
    const groups = new Map();
    for (const row of rows) {
        const key = `${row.start}-${row.end}`;
        groups.set(key, [...(groups.get(key) ?? []), row.weekday]);
    }
    return [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
}
const dayList = (days) => list([...new Set(days)].sort().map((day) => dayNames[day]));

// rows: [{ kind, weekday, start "HH:MM", end }] of one class. Returns "" with no rows.
export function scheduleText(rows) {
    const live = rows.filter((row) => row.kind === "class");
    const async = rows.filter((row) => row.kind === "asynchronous");
    const groups = byTime(live.length ? live : async);
    if (!groups.length) return "";
    const [[mainTime, mainDays], ...others] = groups;
    const [start, end] = mainTime.split("-");
    let text = `${dayList(mainDays)} • ${clock(start)} to ${clock(end)}`;
    if (others.length) text += ` (${others.map(([key, days]) => `${dayList(days)} ${clock(key.split("-")[0])}`).join(", ")})`;
    if (live.length && async.length) {
        const extra = ` • Asynchronous: ${byTime(async).map(([key, days]) => `${dayList(days)} ${clock(key.split("-")[0])}`).join(", ")}`;
        if ((text + extra).length <= 150) text += extra;
    }
    return text.slice(0, 150);
}

// Saves the text on the class (classes.schedule). A class left with no slots
// keeps its old text.
export async function refreshClassSchedule(db, classId) {
    if (!classId) return;
    const [rows] = await db.query(
        "SELECT kind, weekday, TIME_FORMAT(starts_at, '%H:%i') AS start, TIME_FORMAT(ends_at, '%H:%i') AS end FROM schedule_slots WHERE class_id = ? AND kind <> 'break'",
        [classId]
    );
    const text = scheduleText(rows);
    if (text) await db.query("UPDATE classes SET schedule = ? WHERE class_id = ?", [text, classId]);
}
