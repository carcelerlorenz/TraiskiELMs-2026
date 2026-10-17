import { useState } from "react";
import { Check, ImageUp, X } from "lucide-react";
import {
  AdminModal,
  adminFieldClass,
  adminPrimaryButton,
  adminSecondaryButton,
} from "../../components/admin/AdminUI";
import { FeedbackBanner } from "../../components/UIFeedback";
import { formatTimestamp } from "../../utils/adminApi";

// Reasons an admin can pick with one tap when turning a photo down.
const commonReasons = [
  "Please use a clear photo of your face.",
  "The photo is not appropriate for school.",
  "The photo is blurry or too dark.",
];

// New profile photos from students and teachers, waiting for approval. Others
// keep seeing the old photo until one is approved here.
export default function PhotoRequests({ store }) {
  const requests = store.photoRequests;
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  if (requests.length === 0 && !notice) return null;

  const review = async (request, decision, note = "") => {
    setBusyId(request.userId);
    try {
      await store.actions.reviewPhoto(request, decision, note);
      setNotice({
        type: "success",
        message: decision === "approve"
          ? `${request.name}'s new photo is approved and now visible.`
          : `${request.name}'s photo was not approved. They were told why.`,
      });
      setRejecting(null);
    } catch (error) {
      setNotice({ type: "error", message: error.message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-3 border-b border-amber-200 bg-amber-50 px-5 py-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-school-red">
          <ImageUp className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-stone-900">
            Profile photos to review{requests.length > 0 && ` (${requests.length})`}
          </h2>
          <p className="text-sm text-stone-500">
            Approve a photo to show it everywhere, or reject it with a reason. Until then, everyone sees the old photo.
          </p>
        </div>
      </div>
      {notice && (
        <div className="px-5 pt-4">
          <FeedbackBanner type={notice.type} onDismiss={() => setNotice(null)}>{notice.message}</FeedbackBanner>
        </div>
      )}
      {requests.length === 0 ? (
        <p className="px-5 py-4 text-sm text-stone-500">No photos are waiting for review.</p>
      ) : (
        <ul className="divide-y divide-stone-100">
          {requests.map((request) => (
            <li key={request.userId} className="flex flex-col gap-4 px-5 py-4 md:flex-row md:items-center">
              <div className="flex shrink-0 items-center gap-3">
                <Photo src={request.currentAvatar} initials={request.initials} label="Current" />
                <span className="text-stone-400" aria-hidden="true">→</span>
                <Photo src={request.pendingAvatar} initials={request.initials} label="New" highlight />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-stone-900">{request.name}</p>
                <p className="text-sm text-stone-500">
                  {request.role} · {request.username} · sent {formatTimestamp(request.submittedAt)}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === request.userId}
                  onClick={() => review(request, "approve")}
                  className={`${adminPrimaryButton} flex items-center gap-1.5`}
                >
                  <Check className="h-4 w-4" /> Approve
                </button>
                <button
                  type="button"
                  disabled={busyId === request.userId}
                  onClick={() => {
                    setReason("");
                    setRejecting(request);
                  }}
                  className={`${adminSecondaryButton} flex items-center gap-1.5`}
                >
                  <X className="h-4 w-4" /> Reject
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {rejecting && (
        <AdminModal
          eyebrow="Profile photo"
          title={`Reject ${rejecting.name}'s photo?`}
          onClose={() => setRejecting(null)}
          footer={
            <>
              <button type="button" onClick={() => setRejecting(null)} className={adminSecondaryButton}>Cancel</button>
              <button
                type="button"
                disabled={busyId === rejecting.userId}
                onClick={() => review(rejecting, "reject", reason)}
                className={adminPrimaryButton}
              >
                Reject photo
              </button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="flex justify-center">
              <Photo src={rejecting.pendingAvatar} initials={rejecting.initials} label="New photo" highlight large />
            </div>
            <label htmlFor="photo-reject-reason" className="block text-sm font-semibold text-stone-700">
              Reason shown to {rejecting.name.split(" ")[0]}
              <textarea
                id="photo-reject-reason"
                rows="3"
                maxLength={255}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Example: Please use a clear photo of your face."
                className={`${adminFieldClass} resize-none`}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {commonReasons.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setReason(item)}
                  className="rounded-full border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-600 hover:border-school-red/40 hover:text-school-red"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </AdminModal>
      )}
    </section>
  );
}

function Photo({ src, initials, label, highlight = false, large = false }) {
  const size = large ? "h-28 w-28 text-2xl" : "h-14 w-14 text-base";
  return (
    <figure className="flex flex-col items-center gap-1">
      <span className={`grid ${size} place-items-center overflow-hidden rounded-full border-2 ${highlight ? "border-school-gold" : "border-stone-200"} bg-stone-100 font-bold text-stone-500`}>
        {src ? <img src={src} alt={`${label} photo`} className="h-full w-full object-cover" /> : initials}
      </span>
      <figcaption className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">{label}</figcaption>
    </figure>
  );
}
