export const schoolTimeZone = "Asia/Manila";

export const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const shortMonthNames = monthNames.map((month) => month.slice(0, 3));

export function getSchoolDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: schoolTimeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return {
    year: Number(values.year),
    monthIndex: Number(values.month) - 1,
    day: Number(values.day),
    weekday: values.weekday,
    hour: Number(values.hour),
    minute: Number(values.minute),
  };
}

export function getGreeting(date = new Date()) {
  const { hour } = getSchoolDateParts(date);
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function formatSchoolDate(date = new Date(), options = {}) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: schoolTimeZone,
    ...options,
  }).format(date);
}

// The app's two formats: "Oct 25, 2026" and "Oct 25, 2026 · 11:59 PM".
export const formatDate = (value) =>
  formatSchoolDate(new Date(value), { month: "short", day: "numeric", year: "numeric" });
export const formatDateTime = (value) =>
  `${formatDate(value)} · ${formatSchoolDate(new Date(value), { hour: "numeric", minute: "2-digit" })}`;

export function getSchoolCalendarDate(date = new Date()) {
  const { year, monthIndex, day } = getSchoolDateParts(date);
  return new Date(year, monthIndex, day);
}

export function getMonthMeta(year, monthIndex) {
  return {
    year,
    monthIndex,
    name: monthNames[monthIndex],
    shortName: shortMonthNames[monthIndex],
    days: new Date(year, monthIndex + 1, 0).getDate(),
    firstWeekday: new Date(year, monthIndex, 1).getDay(),
  };
}

export function shiftMonth(year, monthIndex, amount) {
  const shifted = new Date(year, monthIndex + amount, 1);
  return { year: shifted.getFullYear(), monthIndex: shifted.getMonth() };
}

export function parsePortalDate(value, fallbackYear = new Date().getFullYear()) {
  if (!value) return null;
  const match = String(value).match(/^([A-Za-z]{3,9})\s+(\d{1,2})(?:,\s*(\d{4}))?/);
  if (!match) return null;
  const monthIndex = shortMonthNames.findIndex(
    (month) => month.toLowerCase() === match[1].slice(0, 3).toLowerCase(),
  );
  if (monthIndex < 0) return null;
  return new Date(Number(match[3] ?? fallbackYear), monthIndex, Number(match[2]));
}

// `timestamp` may be milliseconds or a date string from the server; a value
// that is not a date gives "" instead of crashing the page.
export function formatRelativeTime(value, now = Date.now()) {
  if (!value) return "";
  const timestamp = typeof value === "number" ? value : new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "";
  const difference = Math.max(0, now - timestamp);
  const minutes = Math.floor(difference / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return days === 1 ? "Yesterday" : `${days} days ago`;
  return formatDate(Number(timestamp));
}

export function getAcademicContext(date = new Date()) {
  const { year, monthIndex } = getSchoolDateParts(date);
  const month = monthIndex + 1;
  const schoolYearStart = month >= 6 ? year : year - 1;
  const semester = month >= 6 && month <= 10 ? "First Semester" : "Second Semester";
  return {
    semester,
    schoolYear: `${schoolYearStart}–${schoolYearStart + 1}`,
  };
}
