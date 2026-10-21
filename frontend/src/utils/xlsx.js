// A small Excel (.xlsx) writer for exports, with no library: an .xlsx file is
// a ZIP of XML files. Supports one sheet of text and numbers, bold rows and
// column widths. `rows` is an array of arrays; null or "" leaves a cell empty.

const escapeXml = (value) =>
  String(value).replace(/[<>&"]/g, (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[char]);

const columnName = (index) => {
  let name = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  return name;
};

function sheetXml(rows, { boldRows = [], widths = [], freezeRows = 0 }) {
  const bold = new Set(boldRows);
  const cols = widths.length
    ? `<cols>${widths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("")}</cols>`
    : "";
  const pane = freezeRows
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${freezeRows}" topLeftCell="A${freezeRows + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    : "";
  const body = rows
    .map((row, r) => {
      const style = bold.has(r) ? ' s="1"' : "";
      const cells = row
        .map((value, c) => {
          if (value === null || value === undefined || value === "") return "";
          const ref = `${columnName(c)}${r + 1}`;
          return typeof value === "number" && Number.isFinite(value)
            ? `<c r="${ref}"${style}><v>${value}</v></c>`
            : `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
        })
        .join("");
      return `<row r="${r + 1}">${cells}</row>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${pane}${cols}<sheetData>${body}</sheetData></worksheet>`;
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (bytes) => {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

// A ZIP archive with the files stored as they are (no compression).
function zip(files) {
  const encoder = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const [name, text] of files) {
    const nameBytes = encoder.encode(name);
    const data = encoder.encode(text);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    parts.push(new Uint8Array(local.buffer), nameBytes, data);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, data.length, true);
    entry.setUint32(24, data.length, true);
    entry.setUint16(28, nameBytes.length, true);
    entry.setUint32(42, offset, true);
    central.push(new Uint8Array(entry.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const centralSize = central.reduce((total, part) => total + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export function buildXlsx(sheetName, rows, options = {}) {
  const safeName = escapeXml(sheetName.replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Sheet1");
  return zip([
    ["[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ["_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${safeName}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ["xl/styles.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>'],
    ["xl/worksheets/sheet1.xml", sheetXml(rows, options)],
  ]);
}

// Saves a Blob as a file on the user's computer.
export function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Reading: the first sheet of an .xlsx file, or a .csv file, as an array of
// rows of text. Enough for importing a class list; formulas give their saved
// value and formatting is ignored.

const readU16 = (view, at) => view.getUint16(at, true);
const readU32 = (view, at) => view.getUint32(at, true);

async function inflateRaw(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

// The files inside a ZIP, by name, as text.
async function unzipText(buffer) {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && readU32(view, end) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error("This file is not a valid Excel file.");
  const count = readU16(view, end + 10);
  let at = readU32(view, end + 16);
  const files = {};
  const decoder = new TextDecoder();
  for (let index = 0; index < count; index += 1) {
    const method = readU16(view, at + 10);
    const size = readU32(view, at + 20);
    const nameLength = readU16(view, at + 28);
    const skip = nameLength + readU16(view, at + 30) + readU16(view, at + 32);
    const name = decoder.decode(new Uint8Array(buffer, at + 46, nameLength));
    const local = readU32(view, at + 42);
    const start = local + 30 + readU16(view, local + 26) + readU16(view, local + 28);
    files[name] = async () => {
      const data = new Uint8Array(buffer, start, size);
      return decoder.decode(method === 8 ? await inflateRaw(data) : data);
    };
    at += 46 + skip;
  }
  return files;
}

const parseXml = (text) => new DOMParser().parseFromString(text, "application/xml");
const tags = (node, name) => [...node.getElementsByTagNameNS("*", name)];
const columnIndex = (reference) =>
  [...reference.replace(/\d+/g, "")].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1;

async function readXlsx(buffer) {
  const files = await unzipText(buffer);
  const shared = files["xl/sharedStrings.xml"]
    ? tags(parseXml(await files["xl/sharedStrings.xml"]()), "si").map((item) => tags(item, "t").map((t) => t.textContent).join(""))
    : [];
  // The first sheet in the workbook, found through its relationship id.
  let sheetPath = "xl/worksheets/sheet1.xml";
  if (files["xl/workbook.xml"] && files["xl/_rels/workbook.xml.rels"]) {
    const first = tags(parseXml(await files["xl/workbook.xml"]()), "sheet")[0];
    const id = first?.getAttribute("r:id") ?? first?.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
    const target = tags(parseXml(await files["xl/_rels/workbook.xml.rels"]()), "Relationship")
      .find((item) => item.getAttribute("Id") === id)?.getAttribute("Target");
    if (target) sheetPath = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
  }
  if (!files[sheetPath]) throw new Error("The Excel file has no sheet to read.");
  return tags(parseXml(await files[sheetPath]()), "row").map((row) => {
    const cells = [];
    for (const cell of tags(row, "c")) {
      const type = cell.getAttribute("t");
      const value = type === "inlineStr"
        ? tags(cell, "t").map((t) => t.textContent).join("")
        : tags(cell, "v")[0]?.textContent ?? "";
      cells[columnIndex(cell.getAttribute("r") ?? columnName(cells.length))] = type === "s" ? shared[Number(value)] ?? "" : value;
    }
    return Array.from(cells, (value) => value ?? "");
  });
}

function readCsv(text) {
  const rows = [[]];
  let field = "";
  let quoted = false;
  const source = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text; // Excel's byte-order mark
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') { field += '"'; index += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { rows.at(-1).push(field); field = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[index + 1] === "\n") index += 1;
      rows.at(-1).push(field); field = ""; rows.push([]);
    } else field += char;
  }
  rows.at(-1).push(field);
  return rows;
}

export async function readSpreadsheet(file) {
  if (/\.csv$/i.test(file.name)) return readCsv(await file.text());
  if (/\.xlsx$/i.test(file.name)) return readXlsx(await file.arrayBuffer());
  throw new Error("Choose an Excel (.xlsx) or CSV file. For an old .xls file, open it in Excel and save it as .xlsx first.");
}
