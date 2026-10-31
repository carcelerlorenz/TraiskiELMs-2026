import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { AdminModal, adminPrimaryButton, adminSecondaryButton } from "../../components/admin/AdminUI";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import { buildXlsx, readSpreadsheet, saveBlob } from "../../utils/xlsx";
import schoolSeal from "../../../PHOTO/school-seal.png";

const templateHeaders = ["LRN (students)", "First name", "Last name", "Role", "Section", "Mobile number", "Guardian name", "Guardian mobile", "Home address", "Email (optional)", "Username (optional)"];
// The two example rows shown under "Import accounts from Excel": one value
// per heading above, in the same order ("" shows as "leave empty"), so a
// heading added later cannot push the examples out of line. A teacher's
// Section is their advisory section.
const exampleRows = [
  ["136512090001", "Juan", "Dela Cruz", "Student", "EDISON", "09171234567", "Maria Dela Cruz", "09181234567", "123 Rizal St., San Rafael", "", ""],
  ["", "Maria", "Reyes", "Teacher", "ARISTOTLE", "09191234567", "", "", "", "", ""],
];

// Which column holds what, recognised from the header text. A school list
// (like the SF1) often has a single "Name" column as "DELA CRUZ, JUAN".
const columnTests = [
  // Guardian columns first, so "Guardian name" is not read as the name.
  ["guardian_contact", /(guardian|parent).*(mobile|contact|phone|cell|number)/],
  ["guardian_name", /guardian|parent/],
  ["contact_number", /mobile|contact|phone|cell/],
  ["email", /email/],
  ["address", /address/],
  ["lrn", /^lrn|learnerreference/],
  ["employee_id", /employee|^empid|^empno/],
  ["name", /(?=.*last)(?=.*first)/],
  ["first_name", /first|given/],
  ["last_name", /last|surname|family/],
  ["role", /role|type|position/],
  ["section", /section|class|grade/],
  ["email", /email/],
  ["username", /username|login/],
  ["name", /name/],
];

function findColumns(sheet) {
  for (const [index, row] of sheet.slice(0, 15).entries()) {
    const columns = {};
    row.forEach((cell, column) => {
      const text = String(cell).toLowerCase().replace(/[^a-z]/g, "");
      const match = columnTests.find(([key, test]) => test.test(text) && columns[key] === undefined && !/^middle/.test(text));
      if (text && match) columns[match[0]] = column;
    });
    if ((columns.first_name !== undefined && columns.last_name !== undefined) || columns.name !== undefined) {
      return { headerRow: index, columns };
    }
  }
  return null;
}

// "DELA CRUZ" -> "Dela Cruz"; names typed normally are left alone.
const tidyName = (text) => {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!/[a-z]/i.test(clean) || clean !== clean.toUpperCase()) return clean;
  return clean.toLowerCase().replace(/(^|[\s.'-])(\p{L})/gu, (all, before, letter) => before + letter.toUpperCase());
};

// Filipino surnames often start with a particle: Juan Dela Cruz, Ana De Los Santos.
const surnameParticles = new Set(["de", "del", "dela", "della", "delos", "las", "los", "san", "santa", "sta", "sto", "santo", "di", "da", "van", "von"]);
function splitFullName(text) {
  const name = tidyName(text);
  if (name.includes(",")) {
    const [last, ...rest] = name.split(",");
    return { first_name: rest.join(" ").trim(), last_name: last.trim() };
  }
  const parts = name.split(" ");
  let start = parts.length - 1;
  for (let index = 1; index < parts.length - 1; index += 1) {
    if (surnameParticles.has(parts[index].toLowerCase().replace(".", ""))) {
      start = index;
      break;
    }
  }
  return { first_name: parts.slice(0, start).join(" "), last_name: parts.slice(start).join(" ") };
}

function rowsFromSheet(sheet) {
  const found = findColumns(sheet);
  if (!found) throw new Error('No header row found. The first row should name the columns, for example "First name" and "Last name".');
  const { headerRow, columns } = found;
  const cell = (row, key) => (columns[key] === undefined ? "" : String(row[columns[key]] ?? "").trim());
  return sheet.slice(headerRow + 1).flatMap((row, index) => {
    if (!row.some((value) => String(value).trim())) return [];
    const names = columns.first_name !== undefined && columns.last_name !== undefined
      ? { first_name: tidyName(cell(row, "first_name")), last_name: tidyName(cell(row, "last_name")) }
      : splitFullName(cell(row, "name"));
    return [{
      line: headerRow + index + 2,
      ...names,
      role: cell(row, "role"),
      section: cell(row, "section"),
      email: cell(row, "email"),
      username: cell(row, "username"),
      lrn: cell(row, "lrn"),
      employee_id: cell(row, "employee_id"),
      contact_number: cell(row, "contact_number"),
      guardian_name: cell(row, "guardian_name"),
      guardian_contact: cell(row, "guardian_contact"),
      address: cell(row, "address"),
    }];
  });
}

const resultStyles = {
  ready: "bg-emerald-50 text-emerald-700",
  skipped: "bg-stone-100 text-stone-600",
  problem: "bg-red-50 text-school-red",
};
const resultLabels = { ready: "Ready", skipped: "Skipped", problem: "Problem" };

// Admin: create many student and teacher accounts from one Excel or CSV list.
// Choose a file -> the server checks every row (nothing saved yet) -> create
// the ready ones -> download the list of usernames and temporary passwords.
export default function ImportAccounts({ store, onClose, onDone }) {
  const fileInput = useRef(null);
  const [step, setStep] = useState("choose");
  const [rows, setRows] = useState([]);
  const [checked, setChecked] = useState([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  const count = (status) => checked.filter((row) => row.status === status).length;
  const created = checked.filter((row) => row.status === "ready" && row.password);

  // The template is a form, not a spreadsheet to rearrange: the school's
  // seal and the heading block at the top are locked, and only the rows
  // under the headings can be typed in. The headings stay within the first
  // 15 rows, which is as far as the reader looks for them (findColumns).
  const downloadTemplate = async () => {
    const bytes = new Uint8Array(await (await fetch(schoolSeal)).arrayBuffer());
    const rows = [
      ["", "", "San Rafael Technological and Vocational High School"],
      ["", "", "TraiSki account list template"],
      ["", "", "Type one account per row under the headings. Do not change the headings."],
      [],
      templateHeaders,
    ];
    saveBlob(
      buildXlsx("Accounts", rows, {
        // Row 1 is the school's name, rows 2 and 3 the rest of the block.
        titleRows: [0],
        boldRows: [1, 4],
        widths: [16, 18, 18, 12, 14, 22, 16, 30, 30, 22, 22],
        freezeRows: 5,
        protect: true,
        // 144px at 96 dpi is 1.5in; 0.75in sits across the first three rows.
        image: { bytes, size: 685800 },
      }),
      "TraiSki account list template.xlsx",
    );
  };

  const chooseFile = async (file) => {
    if (!file) return;
    setError("");
    setBusy(true);
    setFileName(file.name);
    try {
      const fileRows = rowsFromSheet(await readSpreadsheet(file));
      if (!fileRows.length) throw new Error("This file has the headings but no one under them yet. Type one student or teacher per row below the headings, save the file, then choose it again.");
      if (fileRows.length > 1000) throw new Error("Maximum 1,000 accounts per import.");
      setRows(fileRows);
      setChecked(await store.actions.previewImport(fileRows));
      setStep("review");
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const createAccounts = async () => {
    setError("");
    setBusy(true);
    try {
      setChecked(await store.actions.importAccounts(rows));
      setStep("done");
      onDone?.();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  // The handout of who was made and what to tell them. It carries temporary
  // passwords, so it is sealed and locked like the class record: it is a list
  // to read out and then destroy, not a file to edit and pass on.
  const downloadList = async () => {
    const bytes = new Uint8Array(await (await fetch(schoolSeal)).arrayBuffer());
    const madeOn = new Date().toISOString().slice(0, 10);
    const sorted = [...created].sort((a, b) =>
      `${a.role} ${a.section} ${a.last_name} ${a.first_name}`.localeCompare(`${b.role} ${b.section} ${b.last_name} ${b.first_name}`));
    const sheet = [
      ["", "", "San Rafael Technological and Vocational High School"],
      ["", "", "TraiSki new accounts"],
      ["", "", `Created ${madeOn} · ${sorted.length} ${sorted.length === 1 ? "account" : "accounts"}`],
      [],
      ["", "", "Give each person their username and temporary password. They choose their own password at first login."],
      ["", "", "Keep this file safe and delete it once the passwords have been handed out."],
      [],
      ["Last name", "First name", "LRN", "Role", "Section", "Username", "Email", "Temporary password"],
      ...sorted.map((row) => [row.last_name, row.first_name, row.lrn ?? "", row.role === "teacher" ? "Teacher" : "Student", row.section, row.username, row.email, row.password]),
    ];
    saveBlob(
      buildXlsx("Accounts", sheet, {
        titleRows: [0],
        boldRows: [1, 7],
        widths: [18, 18, 18, 10, 14, 24, 32, 20],
        freezeRows: 8,
        protect: true,
        editable: false,
        image: { bytes, size: 685800, watermark: { col: 3, row: 10, size: 2743200, alpha: 14000 } },
      }),
      `TraiSki new accounts ${madeOn}.xlsx`,
    );
    setDownloaded(true);
  };

  const close = () => {
    if (step === "done" && !downloaded) setConfirmClose(true);
    else onClose();
  };

  const footer = step === "choose" ? (
    <button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button>
  ) : step === "review" ? (
    <>
      <button type="button" onClick={() => { setStep("choose"); setChecked([]); }} className={adminSecondaryButton}>Choose another file</button>
      <button type="button" onClick={createAccounts} disabled={busy || !count("ready")} className={adminPrimaryButton}>
        {busy ? "Creating accounts..." : `Create ${count("ready")} ${count("ready") === 1 ? "account" : "accounts"}`}
      </button>
    </>
  ) : (
    <>
      <button type="button" onClick={close} className={adminSecondaryButton}>Close</button>
      <button type="button" onClick={downloadList} className={adminPrimaryButton}>
        <span className="flex items-center gap-2"><Download className="h-4 w-4" />Download account list</span>
      </button>
    </>
  );

  return (
    <>
      <AdminModal wide eyebrow="Many accounts at once" title="Import accounts from Excel" onClose={close} footer={footer}>
        <div className="space-y-4">
          {error && <FeedbackBanner type="error" onDismiss={() => setError("")}>{error}</FeedbackBanner>}

          {step === "choose" && (
            <>
              <p className="text-sm leading-6 text-stone-600">
                Use your class list: one row per student or teacher. The first row names the columns. Each person gets a
                username like <b>juan.delacruz</b>, an email like <b>juan.delacruz@srtvhs.edu.ph</b> and their own
                temporary password. Students are added to every class of their section.
              </p>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Example only: how your Excel file should look <span className="font-normal normal-case tracking-normal">(these two people are samples; no accounts are made from them)</span>
              </p>
              <div className="overflow-x-auto rounded-xl border border-stone-200">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="bg-stone-50 text-xs uppercase tracking-wider text-stone-400">
                    <tr>{templateHeaders.map((header) => <th key={header} className="px-3 py-2 font-semibold">{header}</th>)}</tr>
                  </thead>
                  <tbody className="text-stone-700">
                    {exampleRows.map((row) => (
                      <tr key={row[2]} className="border-t border-stone-100">
                        {row.map((cell, index) => <td key={templateHeaders[index]} className={`px-3 py-2 ${cell ? "" : "text-stone-400"}`}>{cell || "leave empty"}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs leading-5 text-stone-500">
                Role can be left empty for students. The SF1's LRN column and its single Name column ("DELA CRUZ, JUAN") both
                work. People who already have an account are skipped, so importing the same list twice is safe.
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => fileInput.current?.click()} disabled={busy} className={adminPrimaryButton}>
                  <span className="flex items-center gap-2"><Upload className="h-4 w-4" />{busy ? `Checking ${fileName}...` : "Choose Excel or CSV file"}</span>
                </button>
                <button type="button" onClick={downloadTemplate} className={adminSecondaryButton}>
                  <span className="flex items-center gap-2"><FileSpreadsheet className="h-4 w-4" />Download template</span>
                </button>
              </div>
              <input ref={fileInput} type="file" accept=".xlsx,.csv" className="hidden" aria-label="Account list file" onChange={(event) => chooseFile(event.target.files?.[0])} />
            </>
          )}

          {step !== "choose" && (
            <>
              {step === "done" ? (
                <div className="space-y-3">
                  <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 className="h-5 w-5" />{created.length} {created.length === 1 ? "account" : "accounts"} created from {fileName}.
                  </p>
                  <div className="flex gap-3 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                    <p>Download the account list now. It is the only copy of the temporary passwords. Give each person their username and password; they choose their own password the first time they log in.</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-stone-600">
                  Checked <b>{fileName}</b>: <b className="text-emerald-700">{count("ready")} ready</b>
                  {count("skipped") > 0 && <>, <b>{count("skipped")} skipped</b></>}
                  {count("problem") > 0 && <>, <b className="text-school-red">{count("problem")} with a problem</b> (fix them in the file and import it again later)</>}.
                  Nothing is saved until you create the accounts.
                </p>
              )}
              <div className="max-h-[22rem] overflow-auto rounded-xl border border-stone-200">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="sticky top-0 bg-stone-50 text-xs uppercase tracking-wider text-stone-400">
                    <tr><th className="px-3 py-2 font-semibold">Row</th><th className="px-3 py-2 font-semibold">Name</th><th className="px-3 py-2 font-semibold">Role</th><th className="px-3 py-2 font-semibold">Section</th><th className="px-3 py-2 font-semibold">Username</th><th className="px-3 py-2 font-semibold">Result</th></tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-stone-700">
                    {checked.map((row) => (
                      <tr key={row.line} className="align-top">
                        <td className="px-3 py-2 tabular-nums text-stone-400">{row.line}</td>
                        <td className="px-3 py-2 font-semibold text-stone-800">{`${row.first_name} ${row.last_name}`.trim() || "–"}</td>
                        <td className="px-3 py-2">{row.role === "teacher" ? "Teacher" : row.role === "student" ? "Student" : "–"}</td>
                        <td className="whitespace-nowrap px-3 py-2">{row.section || "–"}</td>
                        <td className="px-3 py-2">{row.status === "ready" ? row.username : "–"}</td>
                        <td className="px-3 py-2">
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${resultStyles[row.status]}`}>
                            {step === "done" && row.status === "ready" ? "Created" : resultLabels[row.status]}
                          </span>
                          {row.message && <p className="mt-1 text-xs leading-5 text-stone-500">{row.message}</p>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </AdminModal>
      <ConfirmDialog
        open={confirmClose}
        title="Close without the account list?"
        message="The temporary passwords are not shown again. Without the list, you would reset each new account's password one by one."
        confirmLabel="Close anyway"
        variant="danger"
        onCancel={() => setConfirmClose(false)}
        onConfirm={() => { setConfirmClose(false); onClose(); }}
      />
    </>
  );
}
