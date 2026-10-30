import { useEffect, useState } from "react";
import { AtSign, CheckCircle2 } from "lucide-react";
import API from "../utils/api";
import { messages } from "../utils/messages";

// My Profile > Personal Gmail: for someone who chose "Set up later" on the
// "Add your Gmail" login step (components/AddGmailPage.jsx). The same check
// as at login: a code goes to the Gmail typed and the right code saves it;
// login codes can then be sent there ("Use another method"). A Gmail already
// saved is only shown: it is the account's way back in and is not changed
// from here (backend auth.controller.js mayAddGmail).
export default function ProfileGmail() {
  // { gmail (masked) | null, available }
  const [status, setStatus] = useState(null);
  const [gmail, setGmail] = useState("");
  const [sent, setSent] = useState(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [waitUntil, setWaitUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const secondsLeft = Math.max(0, Math.ceil((waitUntil - now) / 1000));

  useEffect(() => {
    let active = true;
    API.get("/auth/gmail").then(
      (response) => { if (active) setStatus(response.data.data); },
      () => { if (active) setStatus({ gmail: null, available: false }); },
    );
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!waitUntil) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [waitUntil]);

  const request = async (path, body) => {
    setBusy(true);
    setError("");
    try {
      return (await API.post(path, body)).data;
    } catch (problem) {
      const data = problem.response?.data;
      if (data?.code === "CHALLENGE_EXPIRED") setSent(null);
      setError(data?.message || messages.connection);
      return null;
    } finally {
      setBusy(false);
    }
  };

  const sendCode = async (event) => {
    event?.preventDefault();
    const address = (sent?.gmail ?? gmail).trim().toLowerCase();
    if (!/^[^\s@]+@gmail\.com$/.test(address)) {
      setError("Enter a Gmail address that ends in @gmail.com.");
      return;
    }
    const reply = await request("/auth/gmail/send", { gmail: address, challenge: sent?.challenge });
    if (!reply) return;
    setSent({ challenge: reply.data.challenge, gmail: address, sent_to: reply.data.sent_to });
    setCode("");
    setInfo(reply.message);
    setNow(Date.now());
    setWaitUntil(Date.now() + (reply.data.resend_after ?? 60) * 1000);
  };

  const verify = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Code is required.");
      return;
    }
    const reply = await request("/auth/gmail/verify", { challenge: sent.challenge, code });
    if (!reply) return;
    setStatus((current) => ({ ...current, gmail: reply.data?.gmail ?? sent.sent_to }));
    setSent(null);
    setInfo("");
  };

  // No mail service set up: nothing to add here.
  if (!status || (!status.gmail && !status.available)) return null;

  const field = "mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-800 outline-none focus:border-school-red focus:ring-2 focus:ring-school-red/10";
  const primary = "rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark disabled:opacity-60";
  const link = "text-sm font-semibold text-school-red hover:underline disabled:text-stone-400 disabled:no-underline";

  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm" aria-label="Personal Gmail">
      <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Login security</p>
      <h2 className="mt-1 flex items-center gap-2 text-lg font-semibold text-stone-900"><AtSign className="h-5 w-5 text-school-red" />Personal Gmail</h2>
      {status.gmail ? (
        <p className="mt-3 flex items-start gap-2 text-sm text-stone-600">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span><b className="text-stone-800">{status.gmail}</b> is saved. If your authenticator app is not at hand, choose <b>Use another method</b> at login and the code is sent there.</span>
        </p>
      ) : sent ? (
        <form onSubmit={verify} noValidate className="mt-3 space-y-3">
          <p className="break-words text-sm text-stone-600">Code sent to <b className="text-stone-800">{sent.sent_to}</b>. Expires in 5 minutes. Check Spam if it is not in your inbox.</p>
          <label htmlFor="profile-gmail-code" className="block text-sm font-semibold text-stone-700">
            6-digit code
            <input id="profile-gmail-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="••••••" className={`${field} text-center font-mono text-xl tracking-[0.5em]`} />
          </label>
          {info && !error && <p className="text-sm font-semibold text-emerald-700">{info}</p>}
          {error && <p role="alert" className="text-sm font-semibold text-school-red">{error}</p>}
          <button type="submit" disabled={busy} className={`w-full ${primary}`}>{busy ? "Checking..." : "Confirm Gmail"}</button>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={() => sendCode()} disabled={busy || secondsLeft > 0} className={link}>{secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : "Resend code"}</button>
            <button type="button" onClick={() => { setGmail(sent.gmail); setSent(null); setError(""); setInfo(""); }} className={link}>Use a different Gmail</button>
          </div>
        </form>
      ) : (
        <form onSubmit={sendCode} noValidate className="mt-3 space-y-3">
          <p className="text-sm leading-6 text-stone-600">Not set up yet. Add your Gmail so login codes can be sent there when your authenticator app is not at hand. We send a code to check that it is yours.</p>
          <label htmlFor="profile-gmail" className="block text-sm font-semibold text-stone-700">
            Your Gmail
            <input id="profile-gmail" type="email" autoComplete="email" maxLength={150} value={gmail} onChange={(event) => setGmail(event.target.value.replace(/\s/g, ""))} placeholder="e.g. juan.delacruz@gmail.com" className={field} />
          </label>
          {error && <p role="alert" className="text-sm font-semibold text-school-red">{error}</p>}
          <button type="submit" disabled={busy} className={`w-full ${primary}`}>{busy ? "Sending..." : "Send code"}</button>
        </form>
      )}
    </article>
  );
}
