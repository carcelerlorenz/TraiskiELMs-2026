import { useEffect, useState } from "react";
import { KeyRound, MessageSquareText, RefreshCw, ShieldCheck } from "lucide-react";
import { AdminPageHeader, AdminStatusBadge } from "../../components/admin/AdminUI";
import { FeedbackBanner } from "../../components/UIFeedback";
import API from "../../utils/api";
import { apiErrorMessage } from "../../utils/adminApi";

const peso = (value) => `₱${value.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function Row({ label, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-5 py-3.5 last:border-0">
      <dt className="text-sm text-stone-500">{label}</dt>
      <dd className="text-sm font-semibold text-stone-900">{children}</dd>
    </div>
  );
}

// System Owner only: SMS and billing (live from Semaphore) and the login
// security settings. These live in the server's .env file; the page shows
// them and explains where to change them.
export default function SystemSettings() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchSettings = () =>
    API.get("/admin/system")
      .then((response) => {
        setData(response.data.data);
        setError("");
      })
      .catch((problem) => setError(apiErrorMessage(problem, "Could not load the system settings.")))
      .finally(() => setLoading(false));
  const load = () => {
    setLoading(true);
    fetchSettings();
  };
  useEffect(() => {
    fetchSettings();
  }, []);

  const sms = data?.sms;
  const provider = sms?.provider;
  const security = data?.security;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow="System Owner"
        title="System Settings"
        description="SMS and billing, and the login security rules. Only the System Owner can see this page."
        action={<button type="button" onClick={load} disabled={loading} className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-school-red shadow-sm hover:bg-amber-50 disabled:opacity-60"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh</button>}
      />
      {error && <FeedbackBanner type="error">{error}</FeedbackBanner>}

      {data && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <section className="rounded-2xl border border-stone-200 bg-white shadow-sm">
            <header className="flex items-center gap-3 border-b border-stone-100 px-5 py-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-red-50 text-school-red"><MessageSquareText className="h-5 w-5" /></span>
              <div>
                <h2 className="font-semibold text-stone-900">SMS and billing</h2>
                <p className="text-xs text-stone-500">
                  {sms.order?.length > 1 ? `${sms.order[0]} first, ${sms.order[1]} as backup` : `Provider: ${sms.order?.[0] ?? "none"}`}
                </p>
              </div>
              <span className="ml-auto"><AdminStatusBadge value={sms.live ? "Live" : "Demo mode"} /></span>
            </header>
            <dl>
              <Row label="Texts">{sms.live ? "Sent for real" : "Not sent; the code shows on screen"}</Row>
              {provider?.connected ? (
                <>
                  <Row label="Account">{provider.accountName} ({provider.accountStatus})</Row>
                  <Row label="Credits left">{provider.credits.toLocaleString()} (about {peso(provider.credits * sms.pesosPerCredit)})</Row>
                  <Row label="Codes left">about {Math.floor(provider.credits / sms.creditsPerText).toLocaleString()} at {sms.creditsPerText} credit each</Row>
                  <Row label="Sender names">
                    {provider.senderNames.length
                      ? provider.senderNames.map((sender) => `${sender.name} (${sender.status})`).join(", ")
                      : "None yet"}
                  </Row>
                </>
              ) : (
                <Row label="Semaphore">{provider?.error ?? "Not connected: the API key is switched off in the server's .env file"}</Row>
              )}
              <Row label="Sender name in use">{sms.senderName || "Not set"}</Row>
              <Row label="PhilSMS">
                {sms.philsms?.connected
                  ? `Connected · sender ID ${sms.philsms.senderId}${sms.philsms.balance ? ` · ${sms.philsms.balance} left` : ""}${sms.philsms.expiresOn ? ` (until ${sms.philsms.expiresOn})` : ""}`
                  : sms.philsms?.error ?? "Not set (PHILSMS_API_TOKEN in backend/.env)"}
              </Row>
            </dl>
            <p className="border-t border-stone-100 px-5 py-3 text-xs leading-5 text-stone-500">
              Credits: semaphore.co and philsms.com. Keys go in backend/.env (SEMAPHORE_API_KEY, PHILSMS_API_TOKEN, PHILSMS_SENDER_ID); restart the backend after changing them. When one service fails, the other sends the text.
            </p>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white shadow-sm">
            <header className="flex items-center gap-3 border-b border-stone-100 px-5 py-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-red-50 text-school-red"><ShieldCheck className="h-5 w-5" /></span>
              <div>
                <h2 className="font-semibold text-stone-900">Login security</h2>
                <p className="text-xs text-stone-500">Rules every account follows</p>
              </div>
            </header>
            <dl>
              <Row label="Code by text at login">{security.signInCodes ? "On" : "Off"}</Row>
              <Row label="Wrong passwords before lock">{security.triesBeforeLock}</Row>
              <Row label="Lock time">{security.lockMinutes} minutes</Row>
              <Row label="Remember this device">{security.rememberDeviceDays ? `${security.rememberDeviceDays} days` : "Off (code every login)"}</Row>
              <Row label="Password rule">{security.passwordRule}</Row>
            </dl>
            <p className="flex items-start gap-2 border-t border-stone-100 px-5 py-3 text-xs leading-5 text-stone-500">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0" />
              Admin accounts are created and changed only by the System Owner, in User Management.
            </p>
          </section>
        </div>
      )}
      {!data && !error && <p className="text-sm text-stone-500">Loading...</p>}
    </div>
  );
}
