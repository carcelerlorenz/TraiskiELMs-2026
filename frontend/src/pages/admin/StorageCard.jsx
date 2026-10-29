import { Cloud, TriangleAlert } from "lucide-react";
import { CleanupRequest } from "./StorageCleanup";

// How full the server's storage is: uploaded files, the database and the
// backups against the hosting plan's limit (backend utils/storageUsage.js).
// Near the limit it turns amber (warning) or red (95%), and the server writes
// "Storage almost full" to the Audit Logs.
const size = (bytes) => (bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(2)} GB` : `${Math.max(0.1, bytes / 1024 ** 2).toFixed(1)} MB`);

export default function StorageCard({ status, onNavigate }) {
  if (status === "failed") return null;

  const level = status?.level ?? "ok";
  const tone = {
    ok: { bar: "bg-emerald-600", box: "border-stone-200", text: "text-stone-600" },
    warning: { bar: "bg-amber-500", box: "border-amber-300 bg-amber-50/40", text: "text-amber-800" },
    critical: { bar: "bg-red-600", box: "border-red-300 bg-red-50/40", text: "text-red-700" },
  }[level];
  const parts = status ? [["Files", status.parts.files], ["Database", status.parts.database], ["Backups", status.parts.backups]] : [];

  return (
    <article className={`rounded-2xl border bg-white p-5 shadow-sm ${tone.box}`} aria-label="Cloud storage">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red"><Cloud className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Server</p>
          <h2 className="text-xl font-semibold text-stone-900">Cloud storage</h2>
        </div>
        {status && <b className={`text-sm ${tone.text}`}>{status.percent}% used</b>}
      </div>
      {status ? (
        <>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, status.percent)} aria-label="Storage used">
            <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${Math.min(100, Math.max(status.percent, 1))}%` }} />
          </div>
          <p className="mt-2 text-sm text-stone-600">{size(status.used)} of {size(status.limit)}</p>
          <p className="mt-1 text-xs text-stone-500">{parts.map(([label, bytes]) => `${label} ${size(bytes)}`).join(" • ")}</p>
          {level !== "ok" && (
            <p className={`mt-3 flex items-start gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${level === "critical" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {level === "critical" ? "Storage is almost full. Uploads may soon fail." : `Storage is over ${status.warn_percent}% full.`} Ask to remove old backups below, or tell the System Owner to add space.{" "}
                <button type="button" onClick={() => onNavigate("Audit Logs")} className="underline">See Audit Logs</button>
              </span>
            </p>
          )}
        </>
      ) : (
        <p className="mt-4 text-sm text-stone-500">Checking storage...</p>
      )}
      {status && <CleanupRequest />}
    </article>
  );
}
