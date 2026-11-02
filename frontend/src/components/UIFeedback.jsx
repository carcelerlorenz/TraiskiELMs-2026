import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  LoaderCircle,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

const feedbackStyles = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  error: "border-red-200 bg-red-50 text-red-700",
  info: "border-amber-200 bg-amber-50 text-stone-700",
};

const feedbackIcons = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

// A success message that can be dismissed goes away by itself ("Account was
// restored." and the like): after 4 seconds, longer for a long message (about
// a third of a second a word, up to 8). The timer waits while the pointer is
// over it. Errors stay until dismissed, so they are never missed.
const successHideMs = (message) =>
  Math.min(8000, Math.max(4000, message.split(/\s+/).filter(Boolean).length * 300));

export function FeedbackBanner({
  type = "success",
  children,
  onDismiss,
  className = "",
}) {
  const Icon = feedbackIcons[type] ?? Info;
  const [paused, setPaused] = useState(false);
  const dismissRef = useRef(onDismiss);
  useEffect(() => { dismissRef.current = onDismiss; });
  const autoHide = type === "success" && Boolean(onDismiss);
  // A new message starts the time again.
  const message = typeof children === "string" ? children : "";
  useEffect(() => {
    if (!autoHide || paused) return undefined;
    const timer = window.setTimeout(() => dismissRef.current?.(), successHideMs(message));
    return () => window.clearTimeout(timer);
  }, [autoHide, paused, message]);
  return (
    <div
      role={type === "error" ? "alert" : "status"}
      aria-live={type === "error" ? "assertive" : "polite"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${feedbackStyles[type]} ${className}`}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1 font-medium leading-5">{children}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg hover:bg-black/5"
          aria-label="Dismiss message"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
}) {
  return (
    <div className={`${compact ? "px-5 py-8" : "px-6 py-12"} text-center`}>
      {Icon && (
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-stone-100 text-stone-400">
          <Icon className="h-6 w-6" />
        </span>
      )}
      <p className="mt-3 font-semibold text-stone-800">{title}</p>
      {description && (
        <p className="mx-auto mt-1 max-w-md text-sm leading-5 text-stone-500">
          {description}
        </p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  processingLabel = "Processing...",
  cancelLabel = "Cancel",
  variant = "danger",
  onConfirm,
  onCancel,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const previousFocusRef = useRef(null);
  const [processing, setProcessing] = useState(false);
  const processingRef = useRef(false);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    if (!open) return undefined;
    previousFocusRef.current = document.activeElement;
    const frame = window.requestAnimationFrame(() => cancelRef.current?.focus());
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !processingRef.current) {
        event.preventDefault();
        onCancelRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const confirm = async () => {
    if (processingRef.current) return;
    processingRef.current = true;
    setProcessing(true);
    try {
      await Promise.resolve(onConfirm?.());
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  const confirmClass =
    variant === "danger"
      ? "bg-school-red text-white hover:bg-school-red-dark"
      : variant === "warning"
        ? "bg-school-gold text-stone-900 hover:bg-amber-300"
        : "bg-emerald-700 text-white hover:bg-emerald-800";

  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-stone-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !processing) onCancel?.();
      }}
    >
      <section
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-2xl"
      >
        <div className="p-5 sm:p-6">
          <span
            className={`grid h-11 w-11 place-items-center rounded-xl ${
              variant === "danger"
                ? "bg-red-50 text-school-red"
                : variant === "warning"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-emerald-50 text-emerald-700"
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </span>
          <h2 id={titleId} className="mt-4 text-xl font-semibold text-stone-900">
            {title}
          </h2>
          <p id={descriptionId} className="mt-2 text-sm leading-6 text-stone-600">
            {message}
          </p>
        </div>
        <footer className="flex flex-col-reverse gap-2 border-t border-stone-100 bg-stone-50 px-5 py-4 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={processing}
            className="rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={processing}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70 ${confirmClass}`}
          >
            {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {processing ? processingLabel : confirmLabel}
          </button>
        </footer>
      </section>
    </div>
  );
}
