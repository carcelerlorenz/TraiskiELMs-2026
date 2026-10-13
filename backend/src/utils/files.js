import crypto from "crypto";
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

    const safeName = originalName.replace(/[^a-zA-Z0-9._-]+/g, "_");
    const storedName = `${crypto.randomUUID()}-${safeName}`;
    const directory = path.join(uploadsRoot, folder);
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(path.join(directory, storedName), buffer);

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
