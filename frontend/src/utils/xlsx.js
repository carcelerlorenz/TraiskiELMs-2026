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

function sheetXml(rows, { boldRows = [], titleRows = [], widths = [], freezeRows = 0, protect = false, editable = true, image = null }) {
  const bold = new Set(boldRows);
  const title = new Set(titleRows);
  // With the sheet protected every cell is locked unless it says otherwise.
  // A template (editable) gives the columns the unlocked style, so the rows
  // people type into stay open while the headings keep their locked style.
  // That style is also Text, so Excel keeps what is typed as typed: the 0 of
  // 09171234567 and all 12 digits of an LRN.
  // A finished record is the other way round: nothing is unlocked, because
  // the point of handing it in as a file is that it says what TraiSki said.
  const openStyle = protect && editable ? ' style="2"' : "";
  const cols = widths.length
    ? `<cols>${widths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"${openStyle}/>`).join("")}</cols>`
    : "";
  // objects="1" keeps the logo from being moved or deleted; the rest stops
  // the sheet's own structure being changed. No password: an admin who
  // really needs to can still use Review > Unprotect Sheet.
  const protection = protect
    ? '<sheetProtection sheet="1" objects="1" scenarios="1" formatCells="0" insertRows="0" deleteRows="0" sort="0" autoFilter="0"/>'
    : "";
  const drawing = image ? '<drawing r:id="rId1"/>' : "";
  const pane = freezeRows
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${freezeRows}" topLeftCell="A${freezeRows + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    : "";
  const body = rows
    .map((row, r) => {
      const style = title.has(r) ? ' s="3"' : bold.has(r) ? ' s="1"' : "";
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
  // The order of these is fixed by the file format: the sheet's rows, then
  // its protection, then anything drawn on top of it.
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${pane}${cols}<sheetData>${body}</sheetData>${protection}${drawing}</worksheet>`;
}

// One floating picture, anchored to a cell. `size` is in EMU, the unit the
// format uses: 914400 to the inch. `alpha` fades it (0-100000, where 100000
// is solid), which is how the watermark is made: the same seal, large and
// faint, sitting behind the record.
function pictureAnchor({ id, name, col, row, size, alpha = null, locked = true }) {
  const fade = alpha === null ? "" : `<a:alphaModFix amt="${alpha}"/>`;
  return `<xdr:oneCellAnchor><xdr:from><xdr:col>${col}</xdr:col><xdr:colOff>57150</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>47625</xdr:rowOff></xdr:from><xdr:ext cx="${size}" cy="${size}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${id}" name="${name}" descr="San Rafael Technological and Vocational High School"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1" noMove="${locked ? 1 : 0}" noResize="${locked ? 1 : 0}" noSelect="${locked ? 1 : 0}"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="rId1">${fade}</a:blip><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${size}" cy="${size}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData fLocksWithSheet="1"/></xdr:oneCellAnchor>`;
}

// The seal at the top of the sheet, and optionally the same seal again as a
// watermark: large, faint and behind the rows. A watermark in Excel is
// normally a header picture, which only appears in Print Preview; this one
// is on the sheet itself, so a teacher sees it on screen as well as on paper.
function drawingXml(size, watermark) {
  const pictures = [
    pictureAnchor({ id: 1, name: "SRTVHS seal", col: 0, row: 0, size }),
    ...(watermark
      ? [pictureAnchor({ id: 2, name: "SRTVHS watermark", col: watermark.col ?? 3, row: watermark.row ?? 8, size: watermark.size ?? 2743200, alpha: watermark.alpha ?? 14000 })]
      : []),
  ];
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">${pictures.join("")}</xdr:wsDr>`;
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

// A ZIP archive with the files stored as they are (no compression). A file's
// contents may be text or bytes (an image).
function zip(files) {
  const encoder = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const [name, contents] of files) {
    const nameBytes = encoder.encode(name);
    const data = typeof contents === "string" ? encoder.encode(contents) : contents;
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

// options:
//   boldRows, titleRows, widths, freezeRows  as before, plus the title style
//   protect   lock the sheet: the headings and the logo cannot be changed
//   editable  with protect, whether the rows underneath stay open to type in
//             (a template) or the whole sheet is locked (a finished record)
//   image     { bytes, size, watermark }  a PNG to float over the top-left
//             (size in EMU); `watermark` repeats it large and faint behind
//             the rows as { col, row, size, alpha }
export function buildXlsx(sheetName, rows, options = {}) {
  const safeName = escapeXml(sheetName.replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Sheet1");
  const { image = null } = options;
  const imageParts = image
    ? [
      ["xl/media/image1.png", image.bytes],
      ["xl/drawings/drawing1.xml", drawingXml(image.size ?? 685800, image.watermark ?? null)],
      ["xl/drawings/_rels/drawing1.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/></Relationships>'],
      ["xl/worksheets/_rels/sheet1.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>'],
    ]
    : [];
  return zip([
    ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${image ? '<Default Extension="png" ContentType="image/png"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>' : ""}</Types>`],
    ["_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${safeName}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ["xl/styles.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF861F2D"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" applyFont="1" applyProtection="1"><protection locked="1"/></xf><xf numFmtId="49" applyNumberFormat="1" applyProtection="1"><protection locked="0"/></xf><xf fontId="2" applyFont="1" applyProtection="1"><protection locked="1"/></xf></cellXfs></styleSheet>'],
    ["xl/worksheets/sheet1.xml", sheetXml(rows, options)],
    ...imageParts,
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
  if (end < 0) throw new Error("Invalid Excel file.");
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
  if (!files[sheetPath]) throw new Error("Invalid Excel file.");
  // Each row goes where its number says: Excel leaves empty rows out of the
  // file, and the import names a row by its number in the sheet.
  const sheet = [];
  for (const row of tags(parseXml(await files[sheetPath]()), "row")) {
    const cells = [];
    for (const cell of tags(row, "c")) {
      const type = cell.getAttribute("t");
      const value = type === "inlineStr"
        ? tags(cell, "t").map((t) => t.textContent).join("")
        : tags(cell, "v")[0]?.textContent ?? "";
      cells[columnIndex(cell.getAttribute("r") ?? columnName(cells.length))] = type === "s" ? shared[Number(value)] ?? "" : value;
    }
    const number = Number(row.getAttribute("r"));
    sheet[number > 0 ? number - 1 : sheet.length] = Array.from(cells, (value) => value ?? "");
  }
  return Array.from(sheet, (row) => row ?? []);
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
  throw new Error("File type not allowed. Use .xlsx or .csv.");
}
