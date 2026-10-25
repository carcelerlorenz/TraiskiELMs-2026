import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import { uploadsRoot, UploadError } from "./files.js";

export const maxCoverBytes = 5 * 1024 * 1024;
const coverPattern = /^data:image\/(?:png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/i;
const coverFormats = new Set(["jpeg", "png", "webp"]);

// Saves a module cover (JPG/PNG/WebP data URL, max 5 MB) as a 960x640 WebP.
// Returns the path to store in modules.cover_path.
export async function saveCoverImage(dataUrl) {
    const match = typeof dataUrl === "string" ? coverPattern.exec(dataUrl) : null;
    if (!match) throw new UploadError("Choose a JPG, PNG or WebP picture.");
    const buffer = Buffer.from(match[1], "base64");
    if (!buffer.length) throw new UploadError("The picture is empty.");
    if (buffer.length > maxCoverBytes) throw new UploadError("Pictures must be 5 MB or smaller.");

    let output;
    try {
        const image = sharp(buffer, { limitInputPixels: 50_000_000 });
        const { format } = await image.metadata();
        if (!coverFormats.has(format)) throw new UploadError("Choose a JPG, PNG or WebP picture.");
        output = await image
            .rotate()
            .resize(960, 640, { fit: "cover" })
            .webp({ quality: 80 })
            .toBuffer();
    } catch (error) {
        if (error instanceof UploadError) throw error;
        throw new UploadError("This picture could not be read. Save it again as JPG, PNG or WebP.");
    }

    const directory = path.join(uploadsRoot, "module-covers");
    await fs.mkdir(directory, { recursive: true });
    const storedName = `${crypto.randomUUID()}.webp`;
    await fs.writeFile(path.join(directory, storedName), output);
    return `module-covers/${storedName}`;
}
