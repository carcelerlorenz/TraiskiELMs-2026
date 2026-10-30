// Render's free plan puts the server to sleep after 15 minutes without a
// request, and the next visitor then waits 50 seconds or more for it to wake
// (pages looked stuck until refreshed). The server asks its own public
// address every 10 minutes, so it is never idle that long.
//
// On only on Render, which sets RENDER_EXTERNAL_URL for a web service;
// KEEP_AWAKE=false turns it off there (e.g. on a paid plan that never sleeps).
// One free web service awake all month stays inside Render's 750 free hours.
const intervalMs = 10 * 60 * 1000;

export function startKeepAwake() {
    const base = process.env.RENDER_EXTERNAL_URL?.trim();
    if (!base || String(process.env.KEEP_AWAKE ?? "true").toLowerCase() === "false") return;
    const url = `${base.replace(/\/+$/, "")}/`;
    const ping = () => fetch(url, { signal: AbortSignal.timeout(30_000) }).catch((error) => {
        console.warn("Keep-awake ping failed:", error.message);
    });
    const timer = setInterval(ping, intervalMs);
    // Never the reason the process stays up.
    timer.unref?.();
    console.log(`Keep-awake: pinging ${url} every 10 minutes.`);
}
