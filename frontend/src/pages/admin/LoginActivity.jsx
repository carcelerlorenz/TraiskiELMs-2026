import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Download, LogIn, MonitorSmartphone } from "lucide-react";
import API from "../../utils/api";
import { formatSchoolDate } from "../../utils/dateTime";
import { messages } from "../../utils/messages";
import { ConfirmDialog } from "../../components/UIFeedback";
import DateField from "../../components/DateField";
import { AdminEmptyState, AdminStatusBadge, AdminToolbar, adminSecondaryButton } from "../../components/admin/AdminUI";

// Reports > Login Activity: the Super Admin only (the server refuses
// everyone else). Every login try in the system, the sessions open now, and
// a CSV export of the filtered list.

const roleNames = { student: "Student", teacher: "Teacher", admin: "Admin", superadmin: "Super Admin" };
const reasonNames = { wrong_password: "Wrong password", wrong_code: "Wrong code", locked: "Locked", inactive: "Archived account" };
const methodNames = { password: "Password only", authenticator: "Authenticator", sms: "SMS", email: "Email", backup: "Backup code" };
const when = (value) => formatSchoolDate(new Date(value), { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
const emptyFilters = { from: "", to: "", role: "", result: "", q: "" };
const selectClass = "rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700";

function RoleBadge({ role }) {
  return role ? <AdminStatusBadge value={roleNames[role] ?? role} /> : <span className="text-xs text-stone-400">—</span>;
}

export default function LoginActivity() {
  const [filters, setFilters] = useState(emptyFilters);
  // The search box waits a moment before asking the server.
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [sessions, setSessions] = useState(null);
  const [ending, setEnding] = useState(null);
  const [notice, setNotice] = useState("");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFilters((current) => (current.q === search ? current : { ...current, q: search }));
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
  const paramsKey = JSON.stringify(params);

  useEffect(() => {
    let cancelled = false;
    API.get("/admin/login-activity", { params: { ...JSON.parse(paramsKey), page } })
      .then((response) => {
        if (!cancelled) {
          setData(response.data.data);
          setError("");
        }
      })
      .catch((problem) => !cancelled && setError(problem.response?.data?.message || messages.connection));
    return () => {
      cancelled = true;
    };
  }, [paramsKey, page]);

  const loadSessions = useCallback(() => {
    API.get("/admin/login-activity/sessions")
      .then((response) => setSessions(response.data.data))
      .catch(() => setSessions([]));
  }, []);
  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const setFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };
  const filtered = Object.keys(params).length > 0;

  const exportCsv = async () => {
    setExporting(true);
    try {
      const response = await API.get("/admin/login-activity/export", { params, responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `login-activity-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("Unable to export.");
    } finally {
      setExporting(false);
    }
  };

  const endSession = async () => {
    try {
      const response = await API.post(`/admin/login-activity/sessions/${ending.id}/end`);
      setNotice(`${ending.name}: ${response.data.message}`);
    } catch (problem) {
      setNotice(problem.response?.data?.message || messages.connection);
    } finally {
      setEnding(null);
      loadSessions();
    }
  };

  return (
    <div className="space-y-5">
      <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <header className="border-b border-stone-100 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Logged in now</p>
          <h2 className="mt-1 text-xl font-semibold text-stone-900">Active sessions</h2>
        </header>
        {notice && <p role="status" className="mx-5 mt-4 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">{notice}</p>}
        <div className="divide-y divide-stone-100">
          {(sessions ?? []).map((session) => (
            <div key={session.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red"><MonitorSmartphone className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-stone-800">
                  <span className="break-words">{session.name} · {session.username}</span>
                  <RoleBadge role={session.role} />
                </p>
                <p className="mt-0.5 text-xs text-stone-500">{session.device || "Unknown device"} · {session.ip || "No IP"} · Logged in {when(session.since)}</p>
              </div>
              {session.current
                ? <span className="text-xs font-semibold text-stone-500">This session</span>
                : <button type="button" onClick={() => { setNotice(""); setEnding(session); }} className={adminSecondaryButton}>Log out</button>}
            </div>
          ))}
        </div>
        {sessions && !sessions.length && <AdminEmptyState icon={MonitorSmartphone} title="No one is logged in" text="Sessions appear here after each login." />}
      </article>

      <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-100 px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Security</p>
            <h2 className="mt-1 text-xl font-semibold text-stone-900">Login activity</h2>
            <p className="mt-1 text-sm text-stone-500">Every login in the system, newest first. Kept for {data?.keptDays ?? 90} days.</p>
          </div>
          <button type="button" onClick={exportCsv} disabled={exporting || !data?.total} className={adminSecondaryButton}>
            <span className="flex items-center gap-2"><Download className="h-4 w-4" />{exporting ? "Exporting..." : "Export CSV"}</span>
          </button>
        </header>
        <AdminToolbar query={search} onQueryChange={setSearch} placeholder="Search name or username">
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
            <label htmlFor="login-activity-from">From</label>
            <div className="w-44 [&>div>button]:mt-0"><DateField id="login-activity-from" value={filters.from} max={filters.to || undefined} onChange={(value) => setFilter("from", value)} /></div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
            <label htmlFor="login-activity-to">To</label>
            <div className="w-44 [&>div>button]:mt-0"><DateField id="login-activity-to" value={filters.to} min={filters.from || undefined} onChange={(value) => setFilter("to", value)} /></div>
          </div>
          <select aria-label="Role" value={filters.role} onChange={(event) => setFilter("role", event.target.value)} className={selectClass}>
            <option value="">All roles</option>
            {Object.entries(roleNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select aria-label="Result" value={filters.result} onChange={(event) => setFilter("result", event.target.value)} className={selectClass}>
            <option value="">All results</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
          </select>
          {filtered && <button type="button" onClick={() => { setFilters(emptyFilters); setSearch(""); setPage(1); }} className="text-sm font-semibold text-school-red hover:underline">Clear filters</button>}
        </AdminToolbar>
        {error && <p role="alert" className="mx-5 mt-4 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700">{error}</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-5 py-3">Date and time</th>
                <th className="px-3 py-3">Account</th>
                <th className="px-3 py-3">Role</th>
                <th className="px-3 py-3">Device and browser</th>
                <th className="px-3 py-3">IP address</th>
                <th className="px-3 py-3">Result</th>
                <th className="px-5 py-3">Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(data?.rows ?? []).map((row) => (
                <tr key={row.id} className={row.repeated ? "bg-amber-50" : ""}>
                  <td className="whitespace-nowrap px-5 py-3 text-stone-600">{when(row.at)}</td>
                  <td className="px-3 py-3">
                    <span className={`font-semibold ${row.known ? "text-stone-800" : "italic text-stone-500"}`}>{row.name}</span>
                    <span className="text-stone-500"> · {row.username}</span>
                  </td>
                  <td className="px-3 py-3"><RoleBadge role={row.role} /></td>
                  <td className="px-3 py-3 text-stone-600">{row.device || "—"}</td>
                  <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-stone-600">{row.ip || "—"}</td>
                  <td className="px-3 py-3">
                    {row.result === "success"
                      ? <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Success</span>
                      : <span className="inline-flex rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">Failed · {reasonNames[row.reason] ?? "Unknown"}</span>}
                    {row.repeated && <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-amber-800"><AlertTriangle className="h-3.5 w-3.5" />3+ failures in 15 min</span>}
                  </td>
                  <td className="px-5 py-3 text-stone-600">{methodNames[row.method] ?? "Not recorded"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data && !data.rows.length && <AdminEmptyState icon={LogIn} title="No logins found" text={filtered ? "Clear the filters or choose other dates." : "Logins appear here."} />}
        {data && data.total > 0 && (
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-5 py-3 text-sm text-stone-500">
            <span>{data.total} {data.total === 1 ? "login" : "logins"} · Page {data.page} of {data.pages}</span>
            <span className="flex gap-2">
              <button type="button" aria-label="Previous page" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)} className={`${adminSecondaryButton} disabled:opacity-40`}><ChevronLeft className="h-4 w-4" /></button>
              <button type="button" aria-label="Next page" disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)} className={`${adminSecondaryButton} disabled:opacity-40`}><ChevronRight className="h-4 w-4" /></button>
            </span>
          </footer>
        )}
      </article>

      <ConfirmDialog
        open={Boolean(ending)}
        title="Log out this session?"
        message={ending ? `${ending.name} (${ending.username}) on ${ending.device || "an unknown device"} is logged out and sees "Session ended by administrator."` : ""}
        confirmLabel="Log out"
        processingLabel="Logging out..."
        onConfirm={endSession}
        onCancel={() => setEnding(null)}
      />
    </div>
  );
}
