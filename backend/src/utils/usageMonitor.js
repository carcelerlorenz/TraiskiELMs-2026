import pool from "../config/database.js";

// Counts API traffic per minute and raises an alert when it looks abnormal:
// the server log gets a "[USAGE ALERT]" line, the admin portal's Reports &
// Logs gets a "Usage alert" entry, and, if ALERT_WEBHOOK_URL is set (e.g. a
// Discord or Slack incoming webhook), a message is posted there too.
// Thresholds can be changed in .env; each alert repeats at most every 15 minutes.

const numberFromEnv = (name, fallback) => {
    const value = Number(process.env[name]);
    return Number.isFinite(value) && value > 0 ? value : fallback;
};

export const alertThresholds = {
    requestsPerMinute: numberFromEnv("ALERT_REQUESTS_PER_MINUTE", 3000),
    serverErrorsPerMinute: numberFromEnv("ALERT_ERRORS_PER_MINUTE", 30),
    rateLimitedPerMinute: numberFromEnv("ALERT_RATE_LIMITED_PER_MINUTE", 50),
    failedLoginsPerMinute: numberFromEnv("ALERT_FAILED_LOGINS_PER_MINUTE", 30),
};

const alertCooldownMs = 15 * 60_000;
const historyMinutes = 60;
const maxTrackedClients = 10_000;

const emptyMinute = () => ({ requests: 0, serverErrors: 0, rateLimited: 0, failedLogins: 0, clients: new Map() });
let current = emptyMinute();
let currentStart = Date.now();
const history = [];
const lastAlertAt = {};

// Called once per finished request.
export function recordRequest(clientKey, status) {
    current.requests += 1;
    if (status >= 500) current.serverErrors += 1;
    if (status === 429) current.rateLimited += 1;
    if (current.clients.size < maxTrackedClients || current.clients.has(clientKey)) {
        current.clients.set(clientKey, (current.clients.get(clientKey) ?? 0) + 1);
    }
}

export function recordFailedLogin() {
    current.failedLogins += 1;
}

function busiestClient(minute) {
    let top = null;
    for (const [key, count] of minute.clients) if (!top || count > top.count) top = { key, count };
    return top ? `busiest: ${top.key} (${top.count} requests)` : "";
}

export async function raiseAlert(type, detail) {
    const now = Date.now();
    if (now - (lastAlertAt[type] ?? 0) < alertCooldownMs) return;
    lastAlertAt[type] = now;

    const text = `${type}: ${detail}`;
    console.warn(`[USAGE ALERT] ${new Date(now).toISOString()} ${text}`);

    try {
        await pool.query(
            "INSERT INTO activity_logs (actor_id, action, target, category) VALUES (NULL, 'Usage alert', ?, 'System')",
            [text.slice(0, 250)]
        );
    } catch (error) {
        console.error("Usage alert log error:", error.message);
    }

    const webhook = process.env.ALERT_WEBHOOK_URL;
    if (webhook) {
        try {
            await fetch(webhook, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ content: `TraiSki ${text}`, text: `TraiSki ${text}` }),
                signal: AbortSignal.timeout(5000),
            });
        } catch (error) {
            console.error("Usage alert webhook error:", error.message);
        }
    }
}

function closeMinute() {
    const minute = current;
    current = emptyMinute();
    const summary = {
        startedAt: new Date(currentStart).toISOString(),
        requests: minute.requests,
        serverErrors: minute.serverErrors,
        rateLimited: minute.rateLimited,
        failedLogins: minute.failedLogins,
        clients: minute.clients.size,
        busiest: busiestClient(minute),
    };
    currentStart = Date.now();
    history.push(summary);
    if (history.length > historyMinutes) history.shift();

    const t = alertThresholds;
    if (minute.requests > t.requestsPerMinute) {
        raiseAlert("High traffic", `${minute.requests} requests in one minute (limit ${t.requestsPerMinute}); ${summary.busiest}`);
    }
    if (minute.serverErrors > t.serverErrorsPerMinute) {
        raiseAlert("Server errors", `${minute.serverErrors} failed requests (500+) in one minute`);
    }
    if (minute.rateLimited > t.rateLimitedPerMinute) {
        raiseAlert("Possible abuse", `${minute.rateLimited} requests blocked by rate limits in one minute; ${summary.busiest}`);
    }
    if (minute.failedLogins > t.failedLoginsPerMinute) {
        raiseAlert("Failed logins", `${minute.failedLogins} failed logins in one minute (possible password guessing)`);
    }
}

setInterval(closeMinute, 60_000).unref();

// Last hour of per-minute totals, for the admin usage endpoint.
export function usageSnapshot() {
    return {
        thresholds: alertThresholds,
        currentMinute: {
            requests: current.requests,
            serverErrors: current.serverErrors,
            rateLimited: current.rateLimited,
            failedLogins: current.failedLogins,
        },
        lastHour: [...history].reverse(),
    };
}
