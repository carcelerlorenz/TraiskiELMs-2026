import crypto from "crypto";
import { execFile } from "child_process";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

// Uploaded files live outside `src`, in <backend>/uploads (or UPLOADS_DIR, e.g.
// a persistent disk on the host), and are only served through endpoints that
// check who may read them.
export const uploadsRoot = process.env.UPLOADS_DIR
    ? path.resolve(process.env.UPLOADS_DIR)
    : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads");

export const maxUploadBytes = 10 * 1024 * 1024;

// The only file types accepted, and the type each is served as. The type the
// uploader's browser claims is ignored: a page with a script, labelled as a
// web page, must never be served as one (it would run inside TraiSki when
// opened).
const contentTypes = {
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".ppt": "application/vnd.ms-powerpoint",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".xls": "application/vnd.ms-excel",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".txt": "text/plain; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".zip": "application/zip"
};
const allowedExtensions = new Set(Object.keys(contentTypes));

// The type a stored file is served as, from its name.
export function contentTypeFor(fileName) {
    return contentTypes[path.extname(String(fileName ?? "")).toLowerCase()] ?? "application/octet-stream";
}

export class UploadError extends Error {}

// The first bytes every real file of a type starts with. A file whose bytes
// do not match its extension (for example a program renamed to .pdf) is
// refused. Word, Excel and PowerPoint files are ZIP packages (.docx, .xlsx,
// .pptx) or the older OLE format (.doc, .xls, .ppt).
const zip = [[0x50, 0x4b, 0x03, 0x04], [0x50, 0x4b, 0x05, 0x06]];
const ole = [[0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]];
const signatures = {
    ".pdf": [[0x25, 0x50, 0x44, 0x46, 0x2d]],
    ".png": [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
    ".jpg": [[0xff, 0xd8, 0xff]],
    ".jpeg": [[0xff, 0xd8, 0xff]],
    ".gif": [[0x47, 0x49, 0x46, 0x38, 0x37, 0x61], [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]],
    ".zip": zip,
    ".docx": zip,
    ".xlsx": zip,
    ".pptx": zip,
    ".doc": ole,
    ".xls": ole,
    ".ppt": ole
};

function contentMatches(extension, buffer) {
    if (extension === ".txt") return !buffer.subarray(0, 8192).includes(0); // text has no zero bytes
    if (extension === ".webp") return buffer.subarray(0, 4).toString("latin1") === "RIFF" && buffer.subarray(8, 12).toString("latin1") === "WEBP";
    return (signatures[extension] ?? []).some((bytes) => bytes.every((byte, index) => buffer[index] === byte));
}

// Optional antivirus scan of each saved upload. Set ANTIVIRUS_COMMAND to a
// scanner that takes the file path last, e.g. ClamAV:
//   ANTIVIRUS_COMMAND=clamscan --no-summary
// or Windows Defender:
//   ANTIVIRUS_COMMAND="C:\Program Files\Windows Defender\MpCmdRun.exe" -Scan -ScanType 3 -DisableRemediation -File
// ANTIVIRUS_INFECTED_EXIT_CODES lists the exit codes that mean "virus found"
// (ClamAV 1, Defender 2). If the scanner itself fails, the upload is refused
// only when ANTIVIRUS_REQUIRED=true.
function splitCommand(command) {
    return [...command.matchAll(/"([^"]*)"|(\S+)/g)].map((match) => match[1] ?? match[2]);
}

function scanFile(fullPath) {
    const command = process.env.ANTIVIRUS_COMMAND?.trim();
    if (!command) return Promise.resolve("skipped");
    const [program, ...args] = splitCommand(command);
    const infectedCodes = (process.env.ANTIVIRUS_INFECTED_EXIT_CODES || "1,2").split(",").map((code) => Number(code.trim()));
    return new Promise((resolve) => {
        execFile(program, [...args, fullPath], { timeout: 120_000, windowsHide: true }, (error) => {
            if (!error) return resolve("clean");
            if (typeof error.code === "number" && infectedCodes.includes(error.code)) return resolve("infected");
            console.error("Antivirus scan failed:", error.message);
            resolve("failed");
        });
    });
}

// Saves a file sent as { name, type, data } where data is base64 (with or
// without a data: URL prefix). Returns what to store in the database.
export async function saveUpload(folder, file) {
    if (!file?.name || typeof file.data !== "string") {
        throw new UploadError("Choose a file to upload.");
    }

    const originalName = path.basename(String(file.name)).slice(0, 200);
    const extension = path.extname(originalName).toLowerCase();
    if (!allowedExtensions.has(extension)) {
        throw new UploadError("Upload a PDF, Word, PowerPoint, Excel, text, image, or ZIP file.");
    }

    const base64 = file.data.includes(",") ? file.data.slice(file.data.indexOf(",") + 1) : file.data;
    const buffer = Buffer.from(base64, "base64");
    if (buffer.length === 0) throw new UploadError("The file is empty.");
    if (buffer.length > maxUploadBytes) throw new UploadError("Files must be 10 MB or smaller.");
    if (!contentMatches(extension, buffer)) {
        throw new UploadError(`This file is not a real ${extension.slice(1).toUpperCase()} file. Save it again in that format, or upload the original.`);
    }

    const safeName = originalName.replace(/[^a-zA-Z0-9._-]+/g, "_");
    const storedName = `${crypto.randomUUID()}-${safeName}`;
    const directory = path.join(uploadsRoot, folder);
    await fs.mkdir(directory, { recursive: true });
    const fullPath = path.join(directory, storedName);
    await fs.writeFile(fullPath, buffer);

    const scan = await scanFile(fullPath);
    if (scan === "infected" || (scan === "failed" && process.env.ANTIVIRUS_REQUIRED === "true")) {
        await fs.rm(fullPath, { force: true });
        throw new UploadError(scan === "infected"
            ? "This file was flagged by the virus scanner and was not uploaded."
            : "The virus scanner is not available right now, so the file was not uploaded. Please try again later.");
    }

    return {
        fileName: originalName,
        filePath: `${folder}/${storedName}`,
        fileType: contentTypeFor(originalName),
        fileSize: buffer.length
    };
}

// Resolves a stored relative path, refusing anything outside the uploads folder.
export function resolveUpload(relativePath) {
    const fullPath = path.resolve(uploadsRoot, relativePath);
    if (!fullPath.startsWith(uploadsRoot + path.sep)) return null;
    return fullPath;
}

export async function removeUpload(relativePath) {
    const fullPath = relativePath && resolveUpload(relativePath);
    if (fullPath) await fs.rm(fullPath, { force: true });
}
