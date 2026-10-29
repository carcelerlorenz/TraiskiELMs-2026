import { LifeBuoy } from "lucide-react";
import { useEffect, useState } from "react";
import API from "../utils/api";
import { formatRelativeTime } from "../utils/dateTime";

const statusLabels = { open: "Open", in_progress: "In progress", resolved: "Resolved" };
const statusStyles = {
  open: "bg-red-50 text-school-red",
  in_progress: "bg-amber-100 text-amber-800",
  resolved: "bg-emerald-50 text-emerald-700",
};

// The signed-in student's or teacher's own support requests and where each
// one stands. They are answered by the school's TraiSki administrator, who
// moves them to In progress and Resolved (each change also notifies them).
// `refreshKey` changes after a new request so the list reloads.
export default function MyRequests({ refreshKey }) {
  const [requests, setRequests] = useState(null);

  useEffect(() => {
    let active = true;
    API.get("/support-concerns")
      .then((response) => active && setRequests(response.data.data ?? []))
      .catch(() => active && setRequests([]));
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <div className="border-t border-stone-100 pt-4">
      <p className="flex items-center gap-2 text-sm font-bold text-stone-800">
        <LifeBuoy className="h-4 w-4 text-school-red" /> Your requests
      </p>
      <p className="mt-1 text-xs leading-5 text-stone-500">
        Requests go to the school&apos;s TraiSki administrator. You get a notification when one is updated.
      </p>
      {requests === null ? (
        <p className="mt-3 text-xs text-stone-500">Loading...</p>
      ) : requests.length ? (
        <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
          {requests.map((request) => (
            <li key={request.concern_id} className="rounded-xl border border-stone-200 p-3">
              <div className="flex items-start justify-between gap-2">
                <b className="min-w-0 text-sm text-stone-800">{request.subject}</b>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyles[request.status] ?? statusStyles.open}`}>
                  {statusLabels[request.status] ?? request.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-stone-500">
                SUP-{request.concern_id} • {request.category} • {formatRelativeTime(request.created_at)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs text-stone-500">You have not sent any requests.</p>
      )}
    </div>
  );
}
