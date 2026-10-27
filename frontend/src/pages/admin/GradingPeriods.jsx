import { ArrowDown, ArrowUp, CalendarRange, Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AdminPageHeader, adminFieldClass, adminPrimaryButton, adminSecondaryButton } from "../../components/admin/AdminUI";
import { FeedbackBanner } from "../../components/UIFeedback";
import { adminRequests } from "../../utils/adminApi";
import { loadGradingPeriods } from "../../utils/gradingPeriods";
import { messages } from "../../utils/messages";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
const toForm = (row) => ({
  period_id: row.period_id,
  name: row.name,
  active: Boolean(row.active),
  starts_on: row.starts_on ?? "",
  ends_on: row.ends_on ?? "",
  savedName: row.name,
});

// People and classes > Grading Periods: the quarters teachers file modules and
// assignments under (Gradebook, Mastery, Modules). Periods are made inactive,
// never deleted, so nothing filed under one is lost. Gradebook, Mastery and
// Modules open on the period whose dates cover today.
function GradingPeriods() {
  const [rows, setRows] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    adminRequests.gradingPeriods().then((data) => setRows(data.map(toForm)), () => setNotice({ type: "error", text: "Failed to load grading periods." }));
  }, []);
  useEffect(load, [load]);

  const change = (index, field, value) => {
    setNotice(null);
    setRows((previous) => previous.map((row, at) => (at === index ? { ...row, [field]: value } : row)));
  };
  const move = (index, by) => {
    setNotice(null);
    setRows((previous) => {
      const next = [...previous];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });
  };
  const add = () => {
    setNotice(null);
    setRows((previous) => [...previous, { period_id: null, name: "", active: true, starts_on: "", ends_on: "", savedName: "" }]);
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const answer = await adminRequests.saveGradingPeriods(
        rows.map(({ period_id, name, active, starts_on, ends_on }) => ({ period_id, name, active, starts_on: starts_on || null, ends_on: ends_on || null })),
      );
      setRows(answer.data.map(toForm));
      await loadGradingPeriods();
      setNotice({ type: "success", text: answer.message });
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || messages.connection });
    } finally {
      setSaving(false);
    }
  };

  const now = today();
  const active = (rows ?? []).filter((row) => row.active);
  const current = active.find((row) => row.starts_on && row.ends_on && row.starts_on <= now && now <= row.ends_on) ?? active[0];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow="People and classes"
        title="Grading Periods"
        description="The quarters teachers file modules and assignments under. Gradebook, Mastery and Modules open on the quarter whose dates cover today; with no dates, the first active one."
      />
      {notice && <FeedbackBanner type={notice.type}>{notice.text}</FeedbackBanner>}
      {rows && (
        <form onSubmit={save} className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="divide-y divide-stone-100">
            {rows.map((row, index) => {
              const renamed = row.period_id && row.savedName && row.name.trim() !== row.savedName;
              return (
                <div key={row.period_id ?? `new-${index}`} className="grid gap-3 px-5 py-4 md:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
                  <div className="flex gap-1 md:pb-1">
                    <button type="button" aria-label={`Move ${row.name || "period"} up`} disabled={index === 0} onClick={() => move(index, -1)} className="grid h-8 w-8 place-items-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-40">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" aria-label={`Move ${row.name || "period"} down`} disabled={index === rows.length - 1} onClick={() => move(index, 1)} className="grid h-8 w-8 place-items-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-40">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </div>
                  <label className="block text-sm font-semibold text-stone-700">
                    <span className="flex items-center gap-2">
                      Name
                      {current === row && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">Current</span>}
                    </span>
                    <input value={row.name} maxLength={30} required onChange={(event) => change(index, "name", event.target.value)} className={adminFieldClass} placeholder="1st Quarter" />
                    {renamed && <span className="mt-1 block text-xs font-normal text-stone-500">Its modules and assignments move to the new name.</span>}
                  </label>
                  <label className="block text-sm font-semibold text-stone-700">
                    Starts
                    <input type="date" value={row.starts_on} max={row.ends_on || undefined} onChange={(event) => change(index, "starts_on", event.target.value)} className={adminFieldClass} />
                  </label>
                  <label className="block text-sm font-semibold text-stone-700">
                    Ends
                    <input type="date" value={row.ends_on} min={row.starts_on || undefined} onChange={(event) => change(index, "ends_on", event.target.value)} className={adminFieldClass} />
                  </label>
                  <label className="flex items-center gap-2 text-sm font-semibold text-stone-700 md:pb-2.5">
                    <input type="checkbox" checked={row.active} onChange={(event) => change(index, "active", event.target.checked)} className="h-4 w-4 accent-school-red" />
                    Active
                  </label>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 bg-stone-50 px-5 py-4">
            <p className="text-xs text-stone-500">Inactive periods are left out of period lists and filters. Their modules and assignments are kept.</p>
            <div className="flex gap-2">
              <button type="button" onClick={add} disabled={rows.length >= 8} className={adminSecondaryButton}>
                <span className="flex items-center gap-2"><Plus className="h-4 w-4" />Add period</span>
              </button>
              <button type="submit" disabled={saving} className={adminPrimaryButton}>
                <span className="flex items-center gap-2"><CalendarRange className="h-4 w-4" />{saving ? "Saving..." : "Save grading periods"}</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

export default GradingPeriods;
