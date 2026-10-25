import { useEffect, useRef, useState } from "react";
import { Download, FileText, X } from "lucide-react";
import {
  downloadFile,
  downloadSubmissionFile,
  fetchFileBlob,
  fetchSubmissionPreview,
  filePreviewKind,
  fileTypeLabel,
  formatFileSize,
} from "../utils/sharedApi";

// Files above this size wait for "Load preview" instead of loading at once.
const autoPreviewBytes = 25 * 1024 * 1024;
const previewableKinds = ["pdf", "image", "text", "docx", "xlsx"];
const unavailable = "Preview isn't available for this file. Please download it to view.";

// Shows a submitted file (or, with filePath, another protected file such as
// a module handout) inside TraiSki, fetched through the same protected route
// as Download (no public link): PDFs in the browser's viewer (pages and zoom),
// pictures, text, Word (.docx) and Excel (.xlsx). PowerPoint, older Office
// files and ZIPs are download only.
export function FilePreview({ submissionId, attemptNo = null, filePath = null, fileName, fileSize = null, tall = false, onEnlarge }) {
  const kind = filePreviewKind(fileName);
  const viewable = previewableKinds.includes(kind);
  const [requested, setRequested] = useState(!fileSize || fileSize <= autoPreviewBytes);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const docxRef = useRef(null);
  const height = tall ? "h-[calc(100dvh-9rem)]" : "h-[70vh]";

  useEffect(() => {
    if (!viewable || !requested) return undefined;
    let url = null;
    let cancelled = false;
    (async () => {
      const blob = filePath ? await fetchFileBlob(filePath) : await fetchSubmissionPreview(submissionId, attemptNo);
      if (cancelled) return;
      if (kind === "text") return setPreview({ text: await blob.text() });
      if (kind === "xlsx") {
        try {
          const { readSheet } = await import("read-excel-file/browser");
          const rows = await readSheet(blob);
          if (!cancelled) setPreview({ rows });
        } catch {
          if (!cancelled) setError(unavailable);
        }
        return;
      }
      if (kind === "docx") return setPreview({ blob });
      url = URL.createObjectURL(blob);
      setPreview({ url });
    })().catch((previewError) => !cancelled && setError(previewError.message));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [submissionId, attemptNo, filePath, kind, viewable, requested]);

  // Word files are drawn into the page by docx-preview (loaded only when needed).
  useEffect(() => {
    if (kind !== "docx" || !preview?.blob || !docxRef.current) return;
    let cancelled = false;
    const container = docxRef.current;
    import("docx-preview")
      .then(({ renderAsync }) => renderAsync(preview.blob, container, undefined, { inWrapper: true, ignoreLastRenderedPageBreak: true }))
      .catch(() => !cancelled && setError(unavailable));
    return () => {
      cancelled = true;
      container.replaceChildren();
    };
  }, [kind, preview]);

  if (!viewable || error) {
    return (
      <div className="grid place-items-center gap-2 rounded-xl border border-dashed border-stone-300 bg-stone-50 px-6 py-10 text-center">
        <FileText className="h-9 w-9 text-stone-400" />
        <p className="font-semibold text-stone-800">{error && error !== unavailable ? error : "Preview isn't available for this file."}</p>
        {(!error || error === unavailable) && <p className="max-w-md text-sm text-stone-500">Please download it to view.</p>}
      </div>
    );
  }
  if (!requested) {
    return (
      <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-stone-300 bg-stone-50 px-6 py-10 text-center">
        <p className="text-sm text-stone-600">This file is {formatFileSize(fileSize)}, so it is not loaded automatically.</p>
        <button type="button" onClick={() => setRequested(true)} className="rounded-xl bg-school-red px-4 py-2 text-sm font-semibold text-white hover:bg-school-red-dark">
          Load preview
        </button>
      </div>
    );
  }
  if (!preview) {
    return (
      <div aria-label="Loading the preview" className={`${tall ? height : "h-80"} animate-pulse space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-6`}>
        <div className="h-4 w-1/3 rounded bg-stone-200" />
        <div className="h-3 w-full rounded bg-stone-200" />
        <div className="h-3 w-5/6 rounded bg-stone-200" />
        <div className="h-3 w-2/3 rounded bg-stone-200" />
      </div>
    );
  }
  if (kind === "pdf") {
    return <iframe src={preview.url} title={fileName} className={`${height} w-full rounded-xl border border-stone-200 bg-white`} />;
  }
  if (kind === "image") {
    return (
      <button type="button" onClick={onEnlarge} disabled={!onEnlarge} title={onEnlarge ? "Click to enlarge" : undefined} className="block w-full rounded-xl border border-stone-200 bg-stone-50 p-2 enabled:cursor-zoom-in">
        <img src={preview.url} alt={fileName} className={`mx-auto ${tall ? "max-h-[calc(100dvh-10rem)]" : "max-h-[70vh]"} max-w-full rounded-lg object-contain`} />
      </button>
    );
  }
  if (kind === "text") {
    return (
      <pre className={`${tall ? height : "max-h-[70vh]"} overflow-auto whitespace-pre-wrap break-words rounded-xl border border-stone-200 bg-stone-50 p-4 font-mono text-sm leading-6 text-stone-800`}>
        {preview.text}
      </pre>
    );
  }
  if (kind === "xlsx") {
    const rows = preview.rows.slice(0, 500);
    return (
      <div className={`${tall ? height : "max-h-[70vh]"} overflow-auto rounded-xl border border-stone-200 bg-white`}>
        <table className="min-w-full border-collapse text-sm">
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className={rowIndex === 0 ? "bg-stone-50 font-semibold" : ""}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="border border-stone-200 px-2 py-1 text-stone-800">
                    {cell instanceof Date ? cell.toLocaleDateString() : String(cell ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {preview.rows.length > rows.length && <p className="p-2 text-xs text-stone-500">Showing the first {rows.length} rows. Download the file to see all of it.</p>}
      </div>
    );
  }
  // .docx: a light page in both themes (Word documents are written on white).
  return <div ref={docxRef} className={`${tall ? height : "max-h-[70vh]"} overflow-auto rounded-xl border border-stone-200 bg-[#e7e5e4] text-[#1c1917]`} />;
}

// "Open full screen": the same preview filling the window, with Download.
export default function SubmissionFileViewer({ submissionId, attemptNo = null, filePath = null, fileName, fileSize = null, studentName, eyebrow, onClose }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement;
    closeRef.current?.focus();
    const onKeyDown = (event) => event.key === "Escape" && onCloseRef.current?.();
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, []);

  const download = async () => {
    setDownloading(true);
    setError("");
    try {
      if (filePath) await downloadFile(filePath, fileName);
      else await downloadSubmissionFile(submissionId, fileName, attemptNo);
    } catch (downloadError) {
      setError(downloadError.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={fileName} className="fixed inset-0 z-[80] flex flex-col bg-stone-950/80 p-2 backdrop-blur-sm sm:p-4">
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex flex-wrap items-center gap-3 border-b border-stone-100 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
              {eyebrow ?? (studentName ? `Submitted by ${studentName}` : fileTypeLabel(fileName))}
              {attemptNo ? ` · Attempt ${attemptNo}` : ""}
            </p>
            <h2 className="truncate text-lg font-semibold text-stone-900">{fileName}</h2>
          </div>
          <button type="button" onClick={download} disabled={downloading} className="inline-flex items-center gap-2 rounded-xl bg-school-red px-4 py-2 text-sm font-semibold text-white hover:bg-school-red-dark disabled:opacity-60">
            <Download className="h-4 w-4" />
            {downloading ? "Downloading..." : "Download"}
          </button>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close full screen" className="grid h-10 w-10 place-items-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-school-red">
            <X className="h-5 w-5" />
          </button>
        </header>
        {error && <p role="alert" className="mx-4 mt-3 rounded-xl bg-red-50 px-4 py-2 text-sm font-semibold text-school-red">{error}</p>}
        <div className="min-h-0 flex-1 overflow-auto p-3 sm:p-4">
          <FilePreview submissionId={submissionId} attemptNo={attemptNo} filePath={filePath} fileName={fileName} fileSize={fileSize} tall />
        </div>
      </section>
    </div>
  );
}
