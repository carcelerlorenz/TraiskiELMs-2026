// Loaded first so UPLOADS_DIR is set before utils/files.js reads it.
import "dotenv/config";
import mysql from "mysql2/promise";
import pool from "../config/database.js";
import { resolveUpload, saveUpload, uploadOnDisk } from "../utils/files.js";
import { handouts } from "./handoutContent.js";

// Attaches a sample handout PDF to every module from npm run seed:examples
// (all subjects and sections, published or not), so the student portal's
// Modules tabs have handouts to open. The text for each topic is in
// handoutContent.js. A module that already has a handout is left alone, unless
// its file is missing from the uploads folder (e.g. the database came from
// another computer or a dump): then the PDF is made again. Modules with no
// matching text are listed and skipped.
//
// Run with: npm run seed:handout (after npm run migrate and seed:examples)

// ----- A small PDF writer (A4, built-in Helvetica fonts, ASCII text) -------

const pageWidth = 595;
const pageHeight = 842;
const margin = 56;
const textWidth = pageWidth - margin * 2;
const red = "0.62 0.11 0.13";
const dark = "0.16 0.15 0.14";
const muted = "0.45 0.43 0.41";

const escapeText = (text) => text.replace(/[\\()]/g, (char) => `\\${char}`);

// Wraps by an estimated Helvetica character width (about half the font size).
function wrap(text, size, width) {
    const maxChars = Math.floor(width / (size * 0.48));
    const lines = [];
    let line = "";
    for (const word of text.split(" ")) {
        if (line && (line + " " + word).length > maxChars) {
            lines.push(line);
            line = word;
        } else {
            line = line ? `${line} ${word}` : word;
        }
    }
    if (line) lines.push(line);
    return lines;
}

// Turns a handout from handoutContent.js into the blocks the PDF writer draws.
function handoutBlocks(title, subtitle, { objectives, content, questions, answers }) {
    return [
        ["title", title, subtitle],
        ["h", "Learning objectives"],
        ["p", "By the end of this module, you should be able to:"],
        ...objectives.map((text) => ["bullet", text]),
        ...content,
        ["h", "Knowledge check"],
        ...questions.map((text, index) => ["number", `${index + 1}.`, text]),
        ["h", "Answer key"],
        ...answers.map((text, index) => ["number", `${index + 1}.`, text]),
    ];
}

function buildPdf(blocks, { documentTitle, footerLabel }) {
    const pages = [];
    let ops;
    let y;

    const newPage = () => {
        ops = [];
        pages.push(ops);
        y = pageHeight - margin;
    };
    const ensure = (height) => {
        if (y - height < margin + 24) newPage();
    };
    const text = (x, size, font, color, value, atY = y) =>
        ops.push(`BT ${color} rg /${font} ${size} Tf ${x} ${atY} Td (${escapeText(value)}) Tj ET`);
    const paragraph = (x, size, font, color, value, leading = size * 1.45) => {
        for (const line of wrap(value, size, pageWidth - margin - x)) {
            ensure(leading);
            text(x, size, font, color, line);
            y -= leading;
        }
    };

    // Tables: cells wrap inside their column, and a table that fits on one
    // page is never split.
    const tableSize = 9.5;
    const tableLeading = 12.5;
    const layoutTable = ({ widths, rows }) => {
        const columns = rows[0].length;
        const columnWidths = (widths ?? Array(columns).fill(1 / columns)).map((share) => share * textWidth);
        const laidOut = rows.map((row) => {
            const cells = row.map((cell, column) => wrap(cell, tableSize, columnWidths[column] - 12));
            return { cells, height: Math.max(...cells.map((lines) => lines.length)) * tableLeading + 9 };
        });
        return { columnWidths, rows: laidOut, height: laidOut.reduce((sum, row) => sum + row.height, 0) + 4 };
    };
    const table = (spec) => {
        const { columnWidths, rows, height } = layoutTable(spec);
        if (height < pageHeight - margin * 2 - 100) ensure(height);
        y -= 4;
        rows.forEach(({ cells, height: rowHeight }, rowIndex) => {
            const header = rowIndex === 0;
            ensure(rowHeight);
            if (header) ops.push(`0.98 0.95 0.92 rg ${margin} ${y - rowHeight} ${textWidth} ${rowHeight} re f`);
            let x = margin;
            cells.forEach((lines, column) => {
                const font = header || (spec.labels && column === 0) ? "F2" : "F1";
                lines.forEach((line, lineIndex) => text(x + 6, tableSize, font, dark, line, y - 14 - lineIndex * tableLeading));
                ops.push(`${muted} RG 0.5 w ${x} ${y - rowHeight} ${columnWidths[column]} ${rowHeight} re S`);
                x += columnWidths[column];
            });
            y -= rowHeight;
        });
        y -= 22;
    };

    newPage();
    for (const [index, [type, ...args]] of blocks.entries()) {
        if (type === "title") {
            ops.push(`${red} rg 0 ${pageHeight - 96} ${pageWidth} 96 re f`);
            // Long titles shrink to fit the band (bold capitals run wide).
            const titleSize = Math.min(26, Math.floor(textWidth / (args[0].length * 0.58)));
            text(margin, titleSize, "F2", "1 1 1", args[0], pageHeight - 52);
            text(margin, 11, "F1", "1 1 1", args[1], pageHeight - 74);
            y = pageHeight - 96 - 30;
        } else if (type === "h") {
            // Keep a heading on the same page as the table right after it, or
            // at least the first two lines of what follows.
            const [nextType, nextSpec] = blocks[index + 1] ?? [];
            const tableHeight = nextType === "table" ? layoutTable(nextSpec).height : 0;
            ensure(tableHeight && tableHeight < pageHeight - margin * 2 - 100 ? 32 + tableHeight : 68);
            y -= 10;
            text(margin, 13, "F2", red, args[0]);
            y -= 6;
            ops.push(`${red} RG 0.8 w ${margin} ${y} m ${pageWidth - margin} ${y} l S`);
            y -= 16;
        } else if (type === "p") {
            paragraph(margin, 11, "F1", dark, args[0]);
            y -= 4;
        } else if (type === "bullet") {
            ensure(16);
            text(margin + 6, 11, "F1", red, "-");
            paragraph(margin + 18, 11, "F1", dark, args[0]);
        } else if (type === "term") {
            ensure(32);
            text(margin, 11, "F2", dark, args[0]);
            y -= 15;
            paragraph(margin + 14, 11, "F1", dark, args[1]);
            y -= 4;
        } else if (type === "number") {
            ensure(16);
            text(margin, 11, "F2", red, args[0]);
            paragraph(margin + 18, 11, "F1", dark, args[1]);
            y -= 3;
        } else if (type === "table") {
            table(args[0]);
        } else if (type === "note") {
            const lines = wrap(args[0], 11, textWidth - 28);
            const boxHeight = lines.length * 16 + 30;
            ensure(boxHeight + 8);
            y -= 4;
            ops.push(`0.99 0.96 0.88 rg ${margin} ${y - boxHeight + 12} ${textWidth} ${boxHeight} re f`);
            ops.push(`${red} rg ${margin} ${y - boxHeight + 12} 4 ${boxHeight} re f`);
            text(margin + 16, 11, "F2", red, "Remember");
            y -= 17;
            for (const line of lines) {
                text(margin + 16, 11, "F1", dark, line);
                y -= 16;
            }
            y -= 16;
        }
    }

    pages.forEach((pageOps, index) => {
        pageOps.push(`${muted} RG 0.5 w ${margin} 48 m ${pageWidth - margin} 48 l S`);
        pageOps.push(`BT ${muted} rg /F3 9 Tf ${margin} 34 Td (${escapeText(footerLabel)}) Tj ET`);
        const pageLabel = `Page ${index + 1} of ${pages.length}`;
        pageOps.push(`BT ${muted} rg /F1 9 Tf ${pageWidth - margin - pageLabel.length * 4.6} 34 Td (${pageLabel}) Tj ET`);
    });

    // Objects: 1 catalog, 2 page tree, 3-5 fonts, 6 document info, then a
    // page and its content per page. The info title names the browser tab.
    const fontObject = (name) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
    const objects = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        `<< /Type /Pages /Kids [${pages.map((_, index) => `${7 + index * 2} 0 R`).join(" ")}] /Count ${pages.length} >>`,
        fontObject("Helvetica"),
        fontObject("Helvetica-Bold"),
        fontObject("Helvetica-Oblique"),
        `<< /Title (${escapeText(documentTitle)}) /Author (TraiSki) >>`,
    ];
    pages.forEach((pageOps, index) => {
        const stream = pageOps.join("\n");
        objects.push(
            `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] ` +
            `/Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${8 + index * 2} 0 R >>`,
            `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`
        );
    });

    let pdf = "%PDF-1.4\n";
    const offsets = objects.map((body, index) => {
        const offset = Buffer.byteLength(pdf);
        pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
        return offset;
    });
    const xref = Buffer.byteLength(pdf);
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    pdf += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return Buffer.from(pdf, "latin1");
}

// ----- Attach them to the modules ------------------------------------------

const fileSlug = (text) => text.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function seedHandouts() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        const [modules] = await db.query(
            `SELECT m.module_id, m.title, m.position, m.handout_name, m.handout_path, c.name AS section, s.subject_code, s.subject_name
             FROM modules m
             JOIN classes c ON c.class_id = m.class_id
             JOIN subjects s ON s.subject_id = c.subject_id
             WHERE m.status <> 'archived'
             ORDER BY s.subject_name, m.position, c.name`
        );
        if (!modules.length) {
            console.log("There are no modules yet. Run npm run seed:examples first.");
            return;
        }

        let added = 0;
        let skipped = 0;
        let restored = 0;
        const missing = new Set();
        const fileExists = (relativePath) => uploadOnDisk(relativePath && resolveUpload(relativePath));
        for (const module of modules) {
            if (module.handout_name && await fileExists(module.handout_path)) {
                skipped += 1;
                continue;
            }
            if (module.handout_name) restored += 1;
            const handout = handouts[`${module.subject_code}:${module.title}`];
            if (!handout) {
                missing.add(`${module.subject_code}: ${module.title}`);
                continue;
            }

            const pdf = buildPdf(
                handoutBlocks(module.title, `${module.subject_name}  |  Module ${module.position} Handout`, handout),
                {
                    documentTitle: `${module.title} - ${module.subject_name}`,
                    footerLabel: `TraiSki  |  ${module.subject_name} - ${module.section}  |  Sample handout for demonstration`
                }
            );
            const saved = await saveUpload("modules", {
                name: `${fileSlug(module.subject_name)}-${fileSlug(module.title)}-Handout.pdf`,
                type: "application/pdf",
                data: pdf.toString("base64")
            });
            await db.query(
                "UPDATE modules SET handout_name = ?, handout_path = ?, handout_type = ?, handout_size = ? WHERE module_id = ?",
                [saved.fileName, saved.filePath, saved.fileType, saved.fileSize, module.module_id]
            );
            console.log(`Added: ${module.subject_name} - ${module.title} (${module.section})`);
            added += 1;
        }

        console.log(`\n${added} handout(s) added (${restored} of them replace a missing file), ${skipped} module(s) already had one.`);
        if (missing.size) {
            console.log(`No handout text for these modules (add them to handoutContent.js):\n  ${[...missing].join("\n  ")}`);
        }
    } finally {
        await db.end();
        // utils/files.js keeps each file in the database through the shared
        // pool; left open, it would keep this script from exiting.
        await pool.end();
    }
}

seedHandouts().catch((error) => {
    console.error("Adding the sample handouts failed:", error.message);
    process.exit(1);
});
