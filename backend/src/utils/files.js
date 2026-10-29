import crypto from "crypto";
import { execFile } from "child_process";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import pool from "../config/database.js";
import { messages } from "./messages.js";
import { raiseAlert } from "./usageMonitor.js";

// Uploaded files live outside `src`, in <backend>/uploads (or UPLOADS_DIR, e.g.
// a persistent disk on the host), and are only served through endpoints that
// check who may read them.
// Each file is also kept in the database (stored_files, migration 061): the
// host may erase the uploads folder on a deploy or restart (Render's free
// plan does), so a file missing from the folder is written back from the
// database when it is opened (uploadOnDisk).
export const uploadsRoot = process.env.UPLOADS_DIR
    ? path.resolve(process.env.UPLOADS_DIR)
    : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads");

export const maxUploadBytes = 10 * 1024 * 1024;

// The database also holds everything else, and a full database stops the
// whole site, not only uploads: files may use up to FILE_STORAGE_LIMIT_MB in
// all (default 300, for a 1 GB database plan). From 80% of it the admin gets a
// "Usage alert" in Reports & Logs; at the limit uploads are refused.
const megabytes = Number(process.env.FILE_STORAGE_LIMIT_MB);
export const fileStorageLimitBytes = (Number.isFinite(megabytes) && megabytes > 0 ? megabytes : 300) * 1024 * 1024;

async function storedBytes() {
    const [[row]] = await pool.query("SELECT COALESCE(SUM(size), 0) AS total FROM stored_files");
    return Number(row.total);
}

const asMegabytes = (bytes) => `${(bytes / 1024 / 1024).toFixed(0)} MB`;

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

// What a teacher may hand to a class: slides, a PDF or a Word file. Pictures,
// spreadsheets and ZIPs stay allowed elsewhere (a student's submission).
export const handoutExtensions = [".pdf", ".doc", ".docx", ".ppt", ".pptx"];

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
// `allow` narrows the types for one upload (the teacher's handouts); without
// it every type above is accepted.
export async function saveUpload(folder, file, { allow } = {}) {
    if (!file?.name || typeof file.data !== "string") {
        throw new UploadError("File is required.");
    }

    const accepted = allow ? new Set(allow) : allowedExtensions;
    const originalName = path.basename(String(file.name)).slice(0, 200);
    const extension = path.extname(originalName).toLowerCase();
    if (!allowedExtensions.has(extension) || !accepted.has(extension)) {
        throw new UploadError(allow ? messages.handoutFileType : messages.fileType);
    }

    const base64 = file.data.includes(",") ? file.data.slice(file.data.indexOf(",") + 1) : file.data;
    const buffer = Buffer.from(base64, "base64");
    if (buffer.length === 0) throw new UploadError("File is empty.");
    if (buffer.length > maxUploadBytes) throw new UploadError(messages.fileTooLarge);
    if (!contentMatches(extension, buffer)) {
        throw new UploadError("Invalid file.");
    }

    const used = await storedBytes();
    if (used + buffer.length > fileStorageLimitBytes) {
        await raiseAlert("File storage full", `${asMegabytes(used)} of ${asMegabytes(fileStorageLimitBytes)} used; uploads are refused until files are removed or FILE_STORAGE_LIMIT_MB is raised`);
        throw new UploadError("File storage is full. Contact your school administrator.");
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

    const filePath = `${folder}/${storedName}`;
    try {
        await pool.query("INSERT INTO stored_files (path, data, size) VALUES (?, ?, ?)", [filePath, buffer, buffer.length]);
    } catch (error) {
        await fs.rm(fullPath, { force: true });
        throw error;
    }
    if (used + buffer.length > fileStorageLimitBytes * 0.8) {
        await raiseAlert("File storage", `${asMegabytes(used + buffer.length)} of ${asMegabytes(fileStorageLimitBytes)} used by uploaded files`);
    }

    return {
        fileName: originalName,
        filePath,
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
    if (!fullPath) return;
    await fs.rm(fullPath, { force: true });
    await pool.query("DELETE FROM stored_files WHERE path = ?", [relativePath]);
}

// True when the file at fullPath (from resolveUpload) can be served: it is in
// the uploads folder, or it was in the database and has just been written
// back there.
export async function uploadOnDisk(fullPath) {
    if (!fullPath) return false;
    if (await fs.access(fullPath).then(() => true, () => false)) return true;
    const relativePath = path.relative(uploadsRoot, fullPath).split(path.sep).join("/");
    const [[row]] = await pool.query("SELECT data FROM stored_files WHERE path = ?", [relativePath]);
    if (!row) return false;
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    // Written beside it and then renamed, so a second request for the same
    // file never finds it half written.
    const partial = `${fullPath}.${crypto.randomUUID()}.partial`;
    await fs.writeFile(partial, row.data);
    await fs.rename(partial, fullPath);
    return true;
}
