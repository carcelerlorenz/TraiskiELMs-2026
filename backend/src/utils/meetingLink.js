// Online class links (Google Meet, Zoom, Teams...). Only https:// web
// addresses are accepted, so a link can never run code or open an app
// the student did not expect.

const maxLength = 500;

// Returns { link } (null when cleared) or { problem }.
export function readMeetingLink(value) {
    const text = String(value ?? "").trim();
    if (!text) return { link: null };
    if (text.length > maxLength) return { problem: "The link is too long." };
    let url;
    try {
        url = new URL(text);
    } catch {
        return { problem: "Paste the full link, starting with https://" };
    }
    if (url.protocol !== "https:" || !url.hostname.includes(".")) {
        return { problem: "The link must start with https:// (for example https://meet.google.com/abc-defg-hij)." };
    }
    return { link: url.toString() };
}
