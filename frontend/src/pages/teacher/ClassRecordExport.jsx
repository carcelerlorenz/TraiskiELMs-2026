import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FileSpreadsheet, Printer } from "lucide-react";
import { useTeacherData } from "../../contexts/teacherData";
import { formatSchoolDate, getAcademicContext } from "../../utils/dateTime";
import { buildXlsx, saveBlob } from "../../utils/xlsx";
import { gradeTotals } from "../../utils/grading";

// The class record of one section and grading period, in the order and
// format a teacher hands in: learners by last name, each activity's score,
// the total and the average. Missing work counts as 0 (like the average);
// work waiting for a grade or not due yet is named, not counted.
const cellText = (cell) =>
  cell.status === "graded" ? cell.score
    : cell.status === "missing" ? 0
      : cell.status === "ungraded" ? "Ungraded"
        : cell.status === "notDue" ? "Not yet due"
          : "";

function classRecord(section, assessments, students, roster) {
  const lastNames = Object.fromEntries(roster.map((row) => [row.user_id, row]));
  const learners = students
    .map((student) => {
      const person = lastNames[student.id];
      const display = person?.lastName ? `${person.lastName.toUpperCase()}, ${person.firstName}` : student.name;
      const total = gradeTotals(student.cells.map((cell, index) => ({ ...cell, maxScore: assessments[index].maxScore }))).earned;
      return { ...student, display, total, sortKey: `${person?.lastName ?? student.name} ${person?.firstName ?? ""}` };
    })
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  const possible = assessments.reduce((sum, item) => sum + item.maxScore, 0);
  return { learners, possible };
}

const fileSafe = (text) => text.replace(/[^A-Za-z0-9-]+/g, "-").replace(/^-|-$/g, "");

export default function ClassRecordExport({ subject, section, period, assessments, students }) {
  const { getClassRoster, profile } = useTeacherData();
  const [printing, setPrinting] = useState(false);
  const { learners, possible } = classRecord(section, assessments, students, getClassRoster(section));
  const teacherName = profile?.name ?? "";
  const { schoolYear } = getAcademicContext(new Date());

  useEffect(() => {
    if (!printing) return undefined;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    const frame = window.requestAnimationFrame(() => window.print());
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("afterprint", done);
    };
  }, [printing]);

  const exportExcel = () => {
    const header = ["No.", "LRN", "Learner (Last name, First name)", ...assessments.map((item) => item.name), "Total", "Average (%)"];
    const rows = [
      ["San Rafael Technological and Vocational High School"],
      [`Class Record: ${subject.name} - ${section.name} - ${period}`],
      [`Teacher: ${teacherName}`, "", `School year: ${schoolYear}`, "", `Exported: ${formatSchoolDate(new Date(), { month: "long", day: "numeric", year: "numeric" })}`],
      [],
      header,
      ["", "", "Highest possible score", ...assessments.map((item) => item.maxScore), possible, 100],
      ...learners.map((learner, index) => [
        index + 1,
        learner.lrn ?? "",
        learner.display,
        ...learner.cells.map(cellText),
        learner.total,
        learner.average ?? "",
      ]),
    ];
    const blob = buildXlsx(`${section.name} ${period}`, rows, {
      boldRows: [0, 1, 4, 5],
      widths: [6, 32, ...assessments.map(() => 16), 10, 12],
      freezeRows: 6,
    });
    saveBlob(blob, `Class-Record-${fileSafe(subject.name)}-${fileSafe(section.name)}-${period}.xlsx`);
  };

  const buttonClass =
    "flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-amber-50 hover:text-school-red disabled:opacity-50";

  return (
    <>
      <button type="button" onClick={exportExcel} disabled={!learners.length} className={buttonClass}>
        <FileSpreadsheet className="h-4 w-4" /> Export to Excel
      </button>
      <button type="button" onClick={() => setPrinting(true)} disabled={!learners.length} className={buttonClass}>
        <Printer className="h-4 w-4" /> Print
      </button>
      {printing && createPortal(
        <div id="print-sheet">
          <style>{"@page { size: A4 landscape; margin: 10mm; }"}</style>
          <div className="attendance-sheet">
            <header>
              <p className="attendance-school">San Rafael Technological and Vocational High School</p>
              <h1>Class Record</h1>
              <dl>
                <div><dt>Subject</dt><dd>{subject.name}</dd></div>
                <div><dt>Section</dt><dd>{section.name}</dd></div>
                <div><dt>Grading period</dt><dd>{period}</dd></div>
                <div><dt>Teacher</dt><dd>{teacherName}</dd></div>
                <div><dt>School year</dt><dd>{schoolYear}</dd></div>
                <div><dt>Printed</dt><dd>{formatSchoolDate(new Date(), { month: "long", day: "numeric", year: "numeric" })}</dd></div>
              </dl>
            </header>
            <table>
              <thead>
                <tr>
                  <th className="attendance-no">No.</th>
                  <th className="attendance-lrn">LRN</th>
                  <th className="attendance-name">Learner&apos;s name (Last name, First name)</th>
                  {assessments.map((item) => <th key={item.id}>{item.name}</th>)}
                  <th className="attendance-mark">Total</th>
                  <th className="attendance-mark">Average</th>
                </tr>
                <tr>
                  <th />
                  <th />
                  <th className="attendance-name">Highest possible score</th>
                  {assessments.map((item) => <th key={item.id}>{item.maxScore}</th>)}
                  <th>{possible}</th>
                  <th>100%</th>
                </tr>
              </thead>
              <tbody>
                {learners.map((learner, index) => (
                  <tr key={learner.id}>
                    <td className="attendance-no">{index + 1}</td>
                    <td className="attendance-lrn">{learner.lrn ?? ""}</td>
                    <td className="attendance-name">{learner.display}</td>
                    {learner.cells.map((cell, column) => <td key={assessments[column].id}>{cellText(cell)}</td>)}
                    <td>{learner.total}</td>
                    <td>{learner.average === null ? "" : `${learner.average}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <footer>
              <p className="attendance-legend">Missing work (deadline passed, nothing handed in) counts as 0. &quot;Ungraded&quot; and &quot;Not yet due&quot; work is not counted in the total or average until graded. A blank means the learner joined after the deadline.</p>
              <div className="attendance-signatures">
                <div>
                  <span className="attendance-line">{teacherName}</span>
                  <span>Prepared by (Subject Teacher)</span>
                </div>
                <div>
                  <span className="attendance-line" />
                  <span>Checked by (Adviser / Coordinator)</span>
                </div>
              </div>
            </footer>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
