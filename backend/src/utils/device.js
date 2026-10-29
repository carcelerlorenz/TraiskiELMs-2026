// Where a request came from, for the admin's activity log: the IP address and
// a short device description like "Phone · Chrome on Android".

export function requestIp(req) {
    const ip = String(req?.ip ?? req?.socket?.remoteAddress ?? "");
    const plain = ip.replace(/^::ffff:/, "");
    return plain === "::1" ? "127.0.0.1" : plain || null;
}

const browsers = [
    [/Edg\//, "Edge"],
    [/OPR\/|Opera/, "Opera"],
    [/SamsungBrowser\//, "Samsung Internet"],
    [/Firefox\//, "Firefox"],
    [/Chrome\//, "Chrome"],
    [/Safari\//, "Safari"],
];
const systems = [
    [/Windows/, "Windows"],
    [/Android/, "Android"],
    [/iPhone|iPod/, "iOS"],
    [/iPad/, "iPadOS"],
    [/Mac OS X|Macintosh/, "macOS"],
    [/CrOS/, "ChromeOS"],
    [/Linux/, "Linux"],
];

export function describeDevice(userAgent) {
    const ua = String(userAgent ?? "");
    if (!ua) return null;
    const browser = browsers.find(([pattern]) => pattern.test(ua))?.[1] ?? "Browser";
    const system = systems.find(([pattern]) => pattern.test(ua))?.[1];
    const kind = /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))
        ? "Tablet"
        : /Mobi|iPhone|Android/.test(ua) ? "Phone" : "Desktop";
    return `${kind} · ${browser}${system ? ` on ${system}` : ""}`.slice(0, 120);
}
