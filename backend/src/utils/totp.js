import crypto from "crypto";

// Authenticator app codes (TOTP, RFC 6238): Google Authenticator, Microsoft
// Authenticator and similar apps show a new 6-digit code every 30 seconds,
// made from a key shared once with a QR code.

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const stepSeconds = 30;

export function newSecret() {
    const bytes = crypto.randomBytes(20);
    let bits = "";
    for (const byte of bytes) bits += byte.toString(2).padStart(8, "0");
    let secret = "";
    for (let index = 0; index + 5 <= bits.length; index += 5) secret += alphabet[parseInt(bits.slice(index, index + 5), 2)];
    return secret;
}

function decode(secret) {
    let bits = "";
    for (const char of secret.replace(/=+$/, "").toUpperCase()) {
        const value = alphabet.indexOf(char);
        if (value === -1) throw new Error("Invalid authenticator key.");
        bits += value.toString(2).padStart(5, "0");
    }
    const bytes = [];
    for (let index = 0; index + 8 <= bits.length; index += 8) bytes.push(parseInt(bits.slice(index, index + 8), 2));
    return Buffer.from(bytes);
}

function codeAt(secret, step) {
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(step));
    const hash = crypto.createHmac("sha1", decode(secret)).update(counter).digest();
    const offset = hash[hash.length - 1] & 0xf;
    const number = (hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
    return String(number).padStart(6, "0");
}

// The time step (30-second window) the code belongs to, allowing one step
// either side for a phone clock that is a little off; null when wrong.
export function matchingStep(secret, code, now = Date.now()) {
    const given = String(code ?? "").replace(/\s/g, "");
    if (!/^\d{6}$/.test(given)) return null;
    const current = Math.floor(now / 1000 / stepSeconds);
    for (const step of [current, current - 1, current + 1]) {
        if (crypto.timingSafeEqual(Buffer.from(codeAt(secret, step)), Buffer.from(given))) return step;
    }
    return null;
}

// What the QR code holds: the app lists it as "TraiSki: juan.delacruz"
// (issuer TraiSki, account = the username; the ":" stays unencoded so every
// app splits the label the same way).
export const otpauthUrl = (secret, accountName) =>
    `otpauth://totp/TraiSki:${encodeURIComponent(accountName)}?secret=${secret}&issuer=TraiSki&algorithm=SHA1&digits=6&period=${stepSeconds}`;
