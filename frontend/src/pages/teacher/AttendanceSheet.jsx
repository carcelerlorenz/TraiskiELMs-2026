import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Printer } from "lucide-react";
import {
  AdminModal,
  adminFieldClass,
  adminPrimaryButton,
  adminSecondaryButton,
} from "../../components/admin/AdminUI";
import { useTeacherData } from "../../contexts/teacherData";
import useCurrentTime from "../../hooks/useCurrentTime";
import { formatSchoolDate, getAcademicContext, getSchoolDateParts } from "../../utils/dateTime";
import { plural } from "../../utils/plural";

const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (value) => String(value).padStart(2, "0");

// Class days from a schedule like "Wed & Fri • 1:00 PM" or "Friday • 2:30 PM"
// (0 = Sunday). A schedule without days falls back to Monday to Friday.
function classDays(schedule) {
  const days = [...new Set((schedule.split("•")[0].match(/sun|mon|tue|wed|thu|fri|sat/gi) ?? [])
    .map((day) => weekdayNames.findIndex((name) => name.toLowerCase() === day.toLowerCase())))];
  return days.length ? days.sort() : [1, 2, 3, 4, 5];
}

// Every class meeting in the month ("2026-10"), as day numbers.
function meetingDates(month, days) {
  const [year, monthNumber] = month.split("-").map(Number);
  const count = new Date(year, monthNumber, 0).getDate();
  return Array.from({ length: count }, (_, index) => index + 1)
    .filter((day) => days.includes(new Date(year, monthNumber - 1, day).getDay()));
}

// Students alphabetically by last name, as "DELA CRUZ, Juan".
function sortedRoster(roster) {
  return [...roster]
    .sort((a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName))
    .map((student) => ({ ...student, display: `${student.lastName.toUpperCase()}, ${student.firstName}` }));
}

// "Print attendance" on the Students tab: pick a daily or monthly sheet,
// then the browser's print dialog opens with only the sheet on the page.
export default function PrintAttendanceButton({ subject, section }) {
  const { getClassRoster, profile } = useTeacherData();
  const today = getSchoolDateParts(useCurrentTime(60_000));
  const todayValue = `${today.year}-${pad(today.monthIndex + 1)}-${pad(today.day)}`;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ type: "daily", date: todayValue, month: todayValue.slice(0, 7) });
  const [printing, setPrinting] = useState(null);

  useEffect(() => {
    if (!printing) return undefined;
    const done = () => setPrinting(null);
    window.addEventListener("afterprint", done);
    // Let the sheet render before the print dialog opens. Not from inside a
    // requestAnimationFrame callback: Chrome's print preview then never
    // finishes ("Loading preview..." and the tab stops responding).
    const timer = window.setTimeout(() => window.print(), 100);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", done);
    };
  }, [printing]);

  const roster = sortedRoster(getClassRoster(section));
  const print = () => {
    setPrinting({ ...form });
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-amber-50 hover:text-school-red"
      >
        <Printer className="h-4 w-4" /> Print attendance
      </button>

      {open && (
        <AdminModal
          eyebrow={`${subject.name} / ${section.name}`}
          title="Print attendance sheet"
          onClose={() => setOpen(false)}
          footer={
            <>
              <button type="button" onClick={() => setOpen(false)} className={adminSecondaryButton}>Cancel</button>
              <button type="button" onClick={print} disabled={!roster.length} className={`${adminPrimaryButton} flex items-center gap-2`}>
                <Printer className="h-4 w-4" /> Print
              </button>
            </>
          }
        >
          <div className="space-y-4">
            <fieldset className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <legend className="mb-2 text-sm font-semibold text-stone-700">Sheet</legend>
              {[
                ["daily", "One day", "Present, absent and late boxes for one class meeting."],
                ["monthly", "Whole month", `One column for each class day (${section.schedule.split("•")[0].trim()}).`],
              ].map(([value, label, hint]) => (
                <label
                  key={value}
                  className={`cursor-pointer rounded-xl border p-3 ${form.type === value ? "border-school-red bg-red-50" : "border-stone-200 bg-white"}`}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-stone-800">
                    <input
                      type="radio"
                      name="attendance-type"
                      value={value}
                      checked={form.type === value}
                      onChange={() => setForm((current) => ({ ...current, type: value }))}
                      className="accent-school-red"
                    />
                    {label}
                  </span>
                  <span className="mt-1 block text-xs text-stone-500">{hint}</span>
                </label>
              ))}
            </fieldset>
            {form.type === "daily" ? (
              <label htmlFor="attendance-date" className="block text-sm font-semibold text-stone-700">
                Date
                <input
                  id="attendance-date"
                  type="date"
                  value={form.date}
                  onChange={(event) => setForm((current) => ({ ...current, date: event.target.value || todayValue }))}
                  className={adminFieldClass}
                />
              </label>
            ) : (
              <label htmlFor="attendance-month" className="block text-sm font-semibold text-stone-700">
                Month
                <input
                  id="attendance-month"
                  type="month"
                  value={form.month}
                  onChange={(event) => setForm((current) => ({ ...current, month: event.target.value || todayValue.slice(0, 7) }))}
                  className={adminFieldClass}
                />
              </label>
            )}
            <p className="text-sm text-stone-500">
              {roster.length
                ? `${plural(roster.length, "student")}, listed alphabetically by last name.`
                : "No students enrolled."}
            </p>
          </div>
        </AdminModal>
      )}

      {printing && createPortal(
        <AttendanceSheet
          config={printing}
          subject={subject}
          section={section}
          roster={roster}
          teacherName={profile?.name ?? ""}
        />,
        document.body,
      )}
    </>
  );
}

function AttendanceSheet({ config, subject, section, roster, teacherName }) {
  const monthly = config.type === "monthly";
  const [year, monthNumber, day] = (monthly ? `${config.month}-01` : config.date).split("-").map(Number);
  const sheetDate = new Date(year, monthNumber - 1, day, 12);
  const dates = monthly ? meetingDates(config.month, classDays(section.schedule)) : [];
  const { schoolYear } = getAcademicContext(sheetDate);
  const period = monthly
    ? formatSchoolDate(sheetDate, { month: "long", year: "numeric" })
    : formatSchoolDate(sheetDate, { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  return (
    <div id="print-sheet">
      <style>{`@page { size: A4 ${monthly ? "landscape" : "portrait"}; margin: 12mm; }`}</style>
      <div className="attendance-sheet">
        <header>
          <p className="attendance-school">San Rafael Technological and Vocational High School</p>
          <h1>{monthly ? "Monthly Attendance Sheet" : "Daily Attendance Sheet"}</h1>
          <dl>
            <div><dt>Subject</dt><dd>{subject.name}</dd></div>
            <div><dt>Section</dt><dd>{section.name}</dd></div>
            <div><dt>Teacher</dt><dd>{teacherName}</dd></div>
            <div><dt>School year</dt><dd>{schoolYear}</dd></div>
            <div><dt>Schedule</dt><dd>{section.schedule}</dd></div>
            <div><dt>{monthly ? "Month" : "Date"}</dt><dd>{period}</dd></div>
          </dl>
        </header>

        <table>
          <thead>
            {monthly ? (
              <tr>
                <th className="attendance-no">No.</th>
                <th className="attendance-name">Learner&apos;s name (Last name, First name)</th>
                {dates.map((date) => (
                  <th key={date} className="attendance-day">
                    {date}
                    <small>{weekdayNames[new Date(year, monthNumber - 1, date).getDay()].slice(0, 2)}</small>
                  </th>
                ))}
                <th className="attendance-total">P</th>
                <th className="attendance-total">A</th>
                <th className="attendance-total">L</th>
              </tr>
            ) : (
              <tr>
                <th className="attendance-no">No.</th>
                <th className="attendance-name">Learner&apos;s name (Last name, First name)</th>
                <th className="attendance-mark">Present</th>
                <th className="attendance-mark">Absent</th>
                <th className="attendance-mark">Late</th>
                <th className="attendance-remarks">Remarks</th>
              </tr>
            )}
          </thead>
          <tbody>
            {roster.map((student, index) => (
              <tr key={student.user_id}>
                <td className="attendance-no">{index + 1}</td>
                <td className="attendance-name">{student.display}</td>
                {monthly
                  ? [...dates.map((date) => `d${date}`), "p", "a", "l"].map((key) => <td key={key} />)
                  : ["p", "a", "l", "r"].map((key) => <td key={key} />)}
              </tr>
            ))}
          </tbody>
        </table>

        <footer>
          <p className="attendance-legend">
            {monthly
              ? "Mark each class day: P = present, A = absent, L = late, E = excused. Count the totals at the end of the month."
              : "Put a check (✓) under Present, Absent or Late for each learner."}
          </p>
          <p>Total learners: {roster.length} &nbsp;&nbsp; Present: ______ &nbsp;&nbsp; Absent: ______ &nbsp;&nbsp; Late: ______</p>
          <div className="attendance-signatures">
            <div>
              <span className="attendance-line">{teacherName}</span>
              <span>Prepared by (Subject Teacher)</span>
            </div>
            <div>
              <span className="attendance-line" />
              <span>Checked by (Adviser / Coordinator)</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
