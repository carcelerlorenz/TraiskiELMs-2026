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

const allowedExtensions = new Set([
    ".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".txt",
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".zip"
]);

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
        fileType: String(file.type || "application/octet-stream").slice(0, 100),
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
