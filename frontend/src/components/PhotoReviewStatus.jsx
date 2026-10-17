import { CircleAlert, Clock } from "lucide-react";
import { formatSchoolDate } from "../utils/dateTime";

// Where a new profile photo stands: waiting for an administrator, or turned
// down with the reason. Shows nothing when there is no request.
export default function PhotoReviewStatus({ pendingAvatar, pendingAt, reviewNote, compact = false }) {
  if (pendingAvatar) {
    return (
      <div className={`flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 text-left ${compact ? "p-3" : "p-4"}`} role="status">
        <img src={pendingAvatar} alt="Photo waiting for approval" className="h-12 w-12 shrink-0 rounded-full border-2 border-school-gold object-cover" />
        <div className="min-w-0 text-sm">
          <p className="flex items-center gap-1.5 font-semibold text-stone-900">
            <Clock className="h-4 w-4 shrink-0 text-amber-700" /> New photo waiting for admin approval
          </p>
          <p className="mt-0.5 text-xs leading-5 text-stone-600">
            Sent {pendingAt ? formatSchoolDate(new Date(pendingAt), { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "recently"}. Everyone sees your current photo until an administrator approves it.
          </p>
        </div>
      </div>
    );
  }
  if (reviewNote) {
    return (
      <div className={`flex items-start gap-3 rounded-xl border border-school-red/20 bg-red-50 text-left ${compact ? "p-3" : "p-4"}`} role="status">
        <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-school-red" />
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-stone-900">Your last photo was not approved</p>
          <p className="mt-0.5 text-xs leading-5 text-stone-600">Reason: {reviewNote} You can choose another photo.</p>
        </div>
      </div>
    );
  }
  return null;
}
