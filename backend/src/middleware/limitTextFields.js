// Rejects requests whose text fields are unreasonably long, so no endpoint can
// be used to fill the database with huge posts, messages or descriptions.
// Uploaded files and profile photos have their own size limits and are skipped.

export const maxTextLength = 20_000;
const skippedKeys = new Set(["file", "avatar", "photo", "image"]);
const maxDepth = 5;

function findTooLong(value, depth) {
    if (typeof value === "string") return value.length > maxTextLength;
    if (!value || typeof value !== "object" || depth > maxDepth) return false;
    for (const [key, item] of Object.entries(value)) {
        if (skippedKeys.has(key)) continue;
        if (findTooLong(item, depth + 1)) return true;
    }
    return false;
}

export function limitTextFields(req, res, next) {
    if (req.body && typeof req.body === "object" && findTooLong(req.body, 0)) {
        return res.status(413).json({
            success: false,
            message: `Text is too long. Please keep each field under ${maxTextLength.toLocaleString("en-US")} characters.`,
        });
    }
    next();
}
