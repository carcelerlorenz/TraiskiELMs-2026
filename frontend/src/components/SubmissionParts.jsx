import { Download, FileText, Maximize2 } from "lucide-react";
import { FilePreview } from "./SubmissionFileViewer";
import { countWords, downloadSubmissionFile, fileTypeLabel, formatFileSize } from "../utils/sharedApi";
import { plural } from "../utils/plural";

// A submission's parts, shown the same way to the teacher (grading) and to
// the student (their own work).

// The written answer, as typed: paragraphs and line breaks kept, shown as
// plain text (never as HTML, so nothing in it can run).
export function WrittenAnswer({ text }) {
  const value = String(text ?? "");
  if (!value.trim()) {
    return (
      <p className="rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-sm text-stone-500">
        No written answer submitted
      </p>
    );
  }
  return (
    <section className="rounded-xl border border-stone-200 bg-white">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-4 py-2.5">
        <b className="text-sm text-stone-800">Written answer</b>
        <span className="text-xs text-stone-500">
          {plural(countWords(value), "word")} · {plural(value.length, "character")}
        </span>
      </header>
      <div className="max-w-prose whitespace-pre-wrap break-words px-5 py-4 text-[15px] leading-7 text-stone-800">
        {value}
      </div>
    </section>
  );
}

// A submitted file: its details, Open full screen and Download, and (for the
// current attempt) the preview right under it.
export function SubmittedFile({ submissionId, attemptNo = null, fileName, fileSize, preview = true, onFullScreen, onError }) {
  const fileButton =
    "inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-school-red hover:bg-red-50";
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red">
          <FileText className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block truncate text-sm text-stone-900">{fileName}</b>
          <span className="text-xs text-stone-500">{[fileTypeLabel(fileName), formatFileSize(fileSize)].filter(Boolean).join(" · ")}</span>
        </span>
        <span className="flex shrink-0 gap-2">
          <button type="button" onClick={onFullScreen} className={fileButton}>
            <Maximize2 className="h-4 w-4" />
            Open full screen
          </button>
          <button
            type="button"
            onClick={() => downloadSubmissionFile(submissionId, fileName, attemptNo).catch((error) => onError(error.message))}
            className={fileButton}
          >
            <Download className="h-4 w-4" />
            Download
          </button>
        </span>
      </div>
      {preview && (
        <FilePreview submissionId={submissionId} attemptNo={attemptNo} fileName={fileName} fileSize={fileSize} onEnlarge={onFullScreen} />
      )}
    </section>
  );
}

export function NoFile() {
  return (
    <p className="rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-sm text-stone-500">No file attached</p>
  );
}
