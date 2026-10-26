import { loginLockMinutes, loginMaxTries } from "../middleware/rateLimit.js";
import { smsDemoMode, smsProviderNames } from "../utils/sms.js";
import { envOtpChannel, getOtpChannel, otpChannels, setOtpChannel } from "../utils/otpChannel.js";
import { logActivity } from "../utils/activityLog.js";

// SYSTEM SETTINGS (System Owner only): SMS and billing straight from
// Semaphore, and the sign-in security settings this server runs with.
// The API key itself is never sent to the page.
async function semaphoreStatus() {
    const key = process.env.SEMAPHORE_API_KEY;
    if (!key) return { connected: false };
    const get = (path) =>
        fetch(`https://api.semaphore.co/api/v4/${path}?apikey=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(10_000) })
            .then((response) => (response.ok ? response.json() : null))
            .catch(() => null);
    const [account, senderNames] = await Promise.all([get("account"), get("account/sendernames")]);
    if (!account) return { connected: false, error: "Semaphore did not answer. Check the API key and the internet connection." };
    return {
        connected: true,
        accountName: account.account_name,
        accountStatus: account.status,
        credits: Number(account.credit_balance ?? 0),
        senderNames: Array.isArray(senderNames) ? senderNames.map((row) => ({ name: row.name, status: row.status })) : [],
    };
}

async function philSmsStatus() {
    const token = process.env.PHILSMS_API_TOKEN;
    if (!token) return { connected: false };
    const answer = await fetch("https://dashboard.philsms.com/api/v3/balance", {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        signal: AbortSignal.timeout(10_000),
    })
        .then((response) => response.json())
        .catch(() => null);
    if (answer?.status !== "success") return { connected: false, error: answer?.message ?? "PhilSMS did not answer. Check the API token." };
    return {
        connected: true,
        senderId: process.env.PHILSMS_SENDER_ID || "PhilSMS",
        balance: answer.data?.remaining_balance ?? null,
        expiresOn: answer.data?.expired_on ?? null,
    };
}

export async function getSystemSettings(req, res) {
    try {
        const trustDays = Math.max(0, Math.min(90, Number.parseInt(process.env.SIGN_IN_TRUST_DAYS ?? "0", 10) || 0));
        res.json({
            success: true,
            data: {
                sms: {
                    live: !smsDemoMode,
                    senderName: process.env.SEMAPHORE_SENDER_NAME || "",
                    creditsPerText: 1,
                    pesosPerCredit: 0.56,
                    provider: await semaphoreStatus(),
                    order: smsProviderNames,
                    philsms: await philSmsStatus(),
                },
                security: {
                    otpChannel: await getOtpChannel(),
                    otpChannelFromEnv: envOtpChannel,
                    superAdminRequiresCode: String(process.env.SUPERADMIN_REQUIRE_OTP ?? "true").trim().toLowerCase() !== "false",
                    triesBeforeLock: loginMaxTries,
                    lockMinutes: loginLockMinutes,
                    rememberDeviceDays: trustDays,
                    passwordRule: "8+ characters with a capital letter, a small letter, a number and a special character, and no easy word (password, 12345, the school's name)",
                },
            },
        });
    } catch (error) {
        console.error("System settings error:", error);
        res.status(500).json({ success: false, message: "Failed to load system settings." });
    }
}

// PUT /admin/system/otp-channel  body: { channel: "authenticator" | "sms" | "demo" | "off" | null }
// null goes back to OTP_CHANNEL in .env. Applies to the next login.
export async function updateOtpChannel(req, res) {
    try {
        const channel = req.body.channel ?? null;
        if (channel !== null && !otpChannels.includes(channel)) return res.status(400).json({ success: false, message: "Invalid login code setting." });
        await setOtpChannel(channel, req.user.user_id);
        const now = await getOtpChannel();
        await logActivity(req, "Login code setting changed", channel === null ? `${now} (.env)` : now, "Security");
        res.json({ success: true, message: "Login code setting saved.", data: { otpChannel: now } });
    } catch (error) {
        console.error("OTP channel error:", error);
        res.status(500).json({ success: false, message: "Failed to save the setting." });
    }
}
