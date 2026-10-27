import { CalendarDays, CalendarRange } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AdminPageHeader, adminPrimaryButton } from "../../components/admin/AdminUI";
import { FeedbackBanner } from "../../components/UIFeedback";
import { adminRequests } from "../../utils/adminApi";
import { formatDate } from "../../utils/dateTime";
import { loadGradingPeriods } from "../../utils/gradingPeriods";
import { messages } from "../../utils/messages";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
const toForm = (row) => ({ period_id: row.period_id, name: row.name, starts_on: row.starts_on ?? "", ends_on: row.ends_on ?? "" });

// The same checks as the server, so the message shows under its quarter
// before saving. Returns { period_id, message } or null.
function datesProblem(rows) {
  for (const row of rows) {
    if (!row.starts_on || !row.ends_on) return { period_id: row.period_id, message: "Start and end dates are required." };
    if (row.ends_on <= row.starts_on) return { period_id: row.period_id, message: "End date must be after start date." };
  }
  for (let index = 0; index + 1 < rows.length; index += 1) {
    if (rows[index].ends_on >= rows[index + 1].starts_on) return { period_id: rows[index].period_id, message: `Dates overlap with ${rows[index + 1].name}.` };
  }
  return null;
}

const statusStyles = {
  Current: "bg-emerald-50 text-emerald-800",
  Upcoming: "bg-sky-50 text-sky-900",
  Ended: "bg-stone-100 text-stone-600",
  "No dates": "bg-amber-50 text-amber-900",
};

function statusOf(row, now) {
  if (!row.starts_on || !row.ends_on) return "No dates";
  if (now < row.starts_on) return "Upcoming";
  if (now > row.ends_on) return "Ended";
  return "Current";
}

// A date shown as "Oct 27, 2026" that opens the browser's date picker.
function DateField({ label, ariaLabel, value, min, max, invalid, onChange }) {
  return (
    <label className="block text-sm font-semibold text-stone-700">
      {label}
      <span className={`relative mt-1.5 flex h-11 items-center gap-2 rounded-xl border bg-white px-3 text-sm font-normal focus-within:ring-2 focus-within:ring-school-red/30 ${invalid ? "border-school-red" : "border-stone-200"}`}>
        <CalendarDays className="h-4 w-4 shrink-0 text-stone-400" />
        <span className={value ? "text-stone-800" : "text-stone-400"}>{value ? formatDate(value) : "Choose a date"}</span>
        <input
          type="date"
          value={value}
          min={min || undefined}
          max={max || undefined}
          aria-label={ariaLabel}
          onChange={(event) => onChange(event.target.value)}
          onClick={(event) => event.currentTarget.showPicker?.()}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </span>
    </label>
  );
}

// People and classes > Grading Periods: SRTVHS's three quarters. Only their
// dates are set here; the current quarter opens first in Modules, Gradebook
// and Mastery.
function GradingPeriods() {
  const [rows, setRows] = useState(null);
  const [notice, setNotice] = useState(null);
  const [problem, setProblem] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    adminRequests.gradingPeriods().then((data) => setRows(data.filter((row) => row.active).map(toForm)), () => setNotice({ type: "error", text: "Failed to load grading periods." }));
  }, []);
  useEffect(load, [load]);

  const change = (periodId, field, value) => {
    setNotice(null);
    setProblem(null);
    setRows((previous) => previous.map((row) => (row.period_id === periodId ? { ...row, [field]: value } : row)));
  };

  const save = async (event) => {
    event.preventDefault();
    const found = datesProblem(rows);
    if (found) {
      setProblem(found);
      return;
    }
    setSaving(true);
    try {
      const answer = await adminRequests.saveGradingPeriods(rows.map(({ period_id, starts_on, ends_on }) => ({ period_id, starts_on, ends_on })));
      setRows(answer.data.filter((row) => row.active).map(toForm));
      await loadGradingPeriods();
      setNotice({ type: "success", text: answer.message });
    } catch (error) {
      const data = error.response?.data;
      if (data?.period_id) setProblem({ period_id: data.period_id, message: data.message });
      else setNotice({ type: "error", text: data?.message || messages.connection });
    } finally {
      setSaving(false);
    }
  };

  const now = today();

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow="People and classes"
        title="Grading Periods"
        description="Set the start and end dates of each quarter. The current quarter opens by default in Modules, Gradebook, and Mastery."
      />
      {notice && <FeedbackBanner type={notice.type}>{notice.text}</FeedbackBanner>}
      {rows && (
        <form onSubmit={save} noValidate className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="divide-y divide-stone-100">
            {rows.map((row) => {
              const status = statusOf(row, now);
              const error = problem?.period_id === row.period_id ? problem.message : "";
              return (
                <div key={row.period_id} className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-start">
                  <div className="md:pt-7">
                    <p className="flex flex-wrap items-center gap-2 font-semibold text-stone-800">
                      {row.name}
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusStyles[status]}`}>{status}</span>
                    </p>
                    {error && <p role="alert" className="mt-1 text-xs font-semibold text-school-red">{error}</p>}
                  </div>
                  <DateField label="Start date" ariaLabel={`${row.name} start date`} value={row.starts_on} max={row.ends_on} invalid={Boolean(error)} onChange={(value) => change(row.period_id, "starts_on", value)} />
                  <DateField label="End date" ariaLabel={`${row.name} end date`} value={row.ends_on} min={row.starts_on} invalid={Boolean(error)} onChange={(value) => change(row.period_id, "ends_on", value)} />
                </div>
              );
            })}
          </div>
          <div className="flex justify-end border-t border-stone-100 bg-stone-50 px-5 py-4">
            <button type="submit" disabled={saving} className={adminPrimaryButton}>
              <span className="flex items-center gap-2"><CalendarRange className="h-4 w-4" />{saving ? "Saving..." : "Save dates"}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default GradingPeriods;
