// Online class links (Google Meet, Zoom, Teams...). The server only saves
// https:// links; the page names the platform so students know what opens.

export function meetingPlatform(link) {
  try {
    const host = new URL(link).hostname.toLowerCase();
    if (host.endsWith("meet.google.com")) return "Google Meet";
    if (host.endsWith("zoom.us")) return "Zoom";
    if (host.endsWith("teams.microsoft.com") || host.endsWith("teams.live.com")) return "Microsoft Teams";
  } catch {
    return "";
  }
  return "";
}

export const isMeetingLink = (link) => /^https:\/\//i.test(String(link ?? ""));
