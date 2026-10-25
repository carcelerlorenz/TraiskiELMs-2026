import { useState } from "react";
import SubmissionFileViewer from "../../components/SubmissionFileViewer";
import { NoFile, SubmittedFile, WrittenAnswer } from "../../components/SubmissionParts";
import { formatSchoolDate } from "../../utils/dateTime";
import { submissionAttemptLimit, submissionParts } from "../../utils/sharedApi";

const statusBadges = {
  "Draft saved": ["Draft (not submitted)", "bg-stone-100 text-stone-700"],
  "Submitted for grading": ["Submitted", "bg-violet-50 text-violet-700"],
  Graded: ["Graded", "bg-emerald-50 text-emerald-700"],
};

const formatSubmittedAt = (time) =>
  formatSchoolDate(new Date(time), { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

// The student's own saved work on one assignment, read-only: status, date,
// attempt, the written answer and file (with preview), and earlier attempts.
// Changing it happens only through a new attempt. `children` holds the
// actions below it (Continue editing, Submit another attempt, ...).
export default function YourSubmission({ record, submissionType = "text_file", children }) {
  const [fullScreenFile, setFullScreenFile] = useState(null);
  const [error, setError] = useState("");
  const isDraft = record.status === "Draft saved";
  const [label, badgeClass] = statusBadges[record.status] ?? [record.status, "bg-stone-100 text-stone-700"];
  const { showsText, showsFile } = submissionParts(submissionType, Boolean(record.text?.trim()), Boolean(record.attachmentName));
  const previousAttempts = record.previousAttempts ?? [];

  return (
    <section className="mt-6 rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="mr-1 font-semibold text-stone-900">{isDraft ? "Your draft" : "Your submission"}</h4>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badgeClass}`}>{label}</span>
        {record.late && !isDraft && <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-school-red">Late</span>}
      </div>
      <p className="mt-2 text-sm text-stone-600">
        {isDraft
          ? "Saved but not turned in yet. Your teacher cannot see it until you submit it."
          : (
            <>
              {record.updatedAt ? `Submitted ${formatSubmittedAt(record.updatedAt)}` : "Submitted"}
              {record.late && <b className="text-school-red"> · Submitted late</b>}
              {record.attempts > 0 && ` · Attempt ${record.attempts} of ${submissionAttemptLimit}`}
            </>
          )}
      </p>
      {record.viewedAt && !isDraft && record.status !== "Graded" && (
        <p className="mt-1 text-xs text-stone-500">Viewed by your teacher on {formatSubmittedAt(record.viewedAt)}</p>
      )}

      <div className="mt-4 space-y-3">
        {showsText && <WrittenAnswer text={record.text} />}
        {showsFile && (record.attachmentName && record.submissionId ? (
          <SubmittedFile
            submissionId={record.submissionId}
            fileName={record.attachmentName}
            fileSize={record.fileSize}
            onFullScreen={() => setFullScreenFile({ fileName: record.attachmentName, fileSize: record.fileSize })}
            onError={setError}
          />
        ) : (
          <NoFile />
        ))}
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-school-red">{error}</p>}
      </div>

      {previousAttempts.length > 0 && (
        <details className="mt-4 rounded-xl border border-stone-200">
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-school-red">
            Previous attempts ({previousAttempts.length})
          </summary>
          <div className="space-y-4 border-t border-stone-100 p-4">
            <p className="text-xs text-stone-500">Only your latest attempt is graded. Earlier attempts are kept here for your reference.</p>
            {previousAttempts.map((attempt) => (
              <div key={attempt.attemptNo} className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Attempt {attempt.attemptNo} · Submitted {attempt.submittedAt ? formatSubmittedAt(attempt.submittedAt) : "-"}
                  {attempt.late && <span className="text-school-red"> · Submitted late</span>}
                </p>
                {(attempt.text || !attempt.fileName) && <WrittenAnswer text={attempt.text} />}
                {attempt.fileName && (
                  <SubmittedFile
                    submissionId={record.submissionId}
                    attemptNo={attempt.attemptNo}
                    fileName={attempt.fileName}
                    fileSize={attempt.fileSize}
                    preview={false}
                    onFullScreen={() => setFullScreenFile({ attemptNo: attempt.attemptNo, fileName: attempt.fileName, fileSize: attempt.fileSize })}
                    onError={setError}
                  />
                )}
              </div>
            ))}
          </div>
        </details>
      )}

      {children && <div className="mt-4 border-t border-stone-100 pt-4">{children}</div>}

      {fullScreenFile && (
        <SubmissionFileViewer
          submissionId={record.submissionId}
          attemptNo={fullScreenFile.attemptNo ?? null}
          fileName={fullScreenFile.fileName}
          fileSize={fullScreenFile.fileSize}
          onClose={() => setFullScreenFile(null)}
        />
      )}
    </section>
  );
}
