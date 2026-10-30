// Pressing refresh (F5) over and over loads the whole app and all its data
// each time, on a server that is shared by the whole school. More than
// maxLoads page loads within a minute in this browser (all tabs together)
// shows a short wait instead of the app; the page then loads by itself.
// The server has its own limits too (backend middleware/rateLimit.js).
const storageKey = "traiski.pageLoads";
const windowMs = 60_000;
export const maxLoads = 10;

// Seconds to wait before the app may load, or 0 to load it now (and count this load).
export function reloadWaitSeconds(now = Date.now()) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "[]");
    const recent = (Array.isArray(saved) ? saved : []).filter((time) => typeof time === "number" && time <= now && now - time < windowMs);
    if (recent.length >= maxLoads) {
      window.localStorage.setItem(storageKey, JSON.stringify(recent));
      return Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
    }
    window.localStorage.setItem(storageKey, JSON.stringify([...recent, now]));
    return 0;
  } catch {
    // No storage (private window, blocked): never stand in the way.
    return 0;
  }
}
