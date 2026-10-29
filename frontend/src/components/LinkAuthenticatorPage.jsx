import { useEffect, useState } from "react";
import { AtSign, CheckCircle2, Clock, Mail, MessageSquareText, ShieldCheck } from "lucide-react";
import API from "../utils/api";
import { messages } from "../utils/messages";
import loginBackground from "../../PHOTO/optimized/LogInBG.webp";
import schoolLogo from "../../PHOTO/optimized/logo.webp";
import { BackupCodes, LinkSteps } from "./AuthenticatorSetup";
import FirstLoginSteps from "./FirstLoginSteps";

// After the password (and the first password change), an account without an
// authenticator app links one before the portal opens (OTP_CHANNEL=
// authenticator). Until then the server allows only this setup.
// "Use another method": a code by text or email (only where one can really be
// delivered: account.authenticatorAlternatives), or "Set up later" while the
// grace lasts (7 days or 5 logins). Hidden when there are none.
// onDone(answer) moves on to whatever the server says follows this step (the
// portal, usually); onLogout() goes back to the login page.
export default function LinkAuthenticatorPage({ account, onDone, onLogout }) {
  const [codes, setCodes] = useState(null);
  // The server's answer to the step, used once the backup codes are saved.
  const [answer, setAnswer] = useState(null);
  // The last screen, once the app is linked and the backup codes are kept.
  const [finished, setFinished] = useState(false);
  const [showOthers, setShowOthers] = useState(false);
  const [grace, setGrace] = useState(account?.authenticatorGrace ?? null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // A text or email code instead of the app: { challenge, method, sent_to }.
  const [alt, setAlt] = useState(null);
  const [altCode, setAltCode] = useState("");
  const [info, setInfo] = useState("");
  const [waitUntil, setWaitUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const alternatives = account?.authenticatorAlternatives ?? {};
  const portalName = `${(account?.role ?? "student").toLowerCase() === "teacher" ? "teacher" : "student"} portal`;
  const secondsLeft = Math.max(0, Math.ceil((waitUntil - now) / 1000));

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const request = async (path, body) => {
    setBusy(true);
    setError("");
    try {
      return (await API.post(path, body)).data;
    } catch (problem) {
      const data = problem.response?.data;
      if (data?.code === "CHALLENGE_EXPIRED") setAlt(null);
      setError(data?.message || messages.connection);
      return null;
    } finally {
      setBusy(false);
    }
  };
  const sendAltCode = async (method) => {
    const answer = await request("/auth/authenticator/alt/send", { method, challenge: alt?.method === method ? alt.challenge : undefined });
    if (!answer) return;
    setAlt({ challenge: answer.data.challenge, method, sent_to: answer.data.sent_to, demo_code: answer.data.demo_code });
    setAltCode("");
    setInfo(answer.message);
    setShowOthers(false);
    setWaitUntil(Date.now() + (answer.data.resend_after ?? 60) * 1000);
  };
  const verifyAltCode = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(altCode)) {
      setError("Code is required.");
      return;
    }
    const accepted = await request("/auth/authenticator/alt/verify", { challenge: alt.challenge, code: altCode });
    if (accepted) onDone(accepted.data ?? null);
  };

  // "Set up later": the password only, while the grace lasts.
  const setUpLater = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await API.post("/auth/authenticator/skip");
      onDone(response.data?.data ?? null);
    } catch (problem) {
      const data = problem.response?.data;
      if (data?.data) setGrace(data.data);
      setError(data?.message || messages.connection);
      setBusy(false);
    }
  };
  const left = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
  // Other ways than linking the app now. Hidden when there are none.
  const otherMethods = [
    alternatives.sms && { key: "sms", icon: MessageSquareText, label: `Text code to ${alternatives.sms}`, detail: "6-digit code by SMS", pick: () => sendAltCode("sms") },
    alternatives.email && { key: "email", icon: Mail, label: `Email code to ${alternatives.email}`, detail: "6-digit code to your school email", pick: () => sendAltCode("email") },
    alternatives.gmail && { key: "gmail", icon: AtSign, label: `Email code to ${alternatives.gmail}`, detail: "6-digit code to your personal Gmail", pick: () => sendAltCode("gmail") },
    grace?.available && {
      key: "later",
      icon: Clock,
      label: "Set up later",
      detail: `Setup required in ${left(grace.days_left, "day")} or ${left(grace.logins_left, "login")}.`,
      pick: setUpLater,
    },
  ].filter(Boolean);
  const anotherMethod = otherMethods.length > 0 && (
    <div className="mt-3">
      <button type="button" onClick={() => setShowOthers((current) => !current)} aria-expanded={showOthers} className="text-sm font-semibold text-[#861f2d] hover:underline">
        Use another method
      </button>
      {showOthers && (
        <ul className="mt-2 space-y-2">
          {otherMethods.map(({ key, icon: Icon, label, detail, pick }) => (
            <li key={key}>
              <button type="button" disabled={busy} onClick={pick} className="flex w-full items-center gap-3 rounded-xl border border-[#d6d3d1] bg-[#ffffff] px-3 py-2.5 text-left hover:border-[#861f2d] hover:bg-[#fef2f2] disabled:opacity-60">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#fef2f2] text-[#861f2d]"><Icon className="h-5 w-5" /></span>
                <span className="min-w-0">
                  <b className="block break-words text-sm text-[#292524]">{label}</b>
                  <span className="block text-xs text-[#57534e]">{detail}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" className="mt-2 rounded-xl bg-[#fef2f2] px-3 py-2 text-sm font-semibold text-[#b91c1c]">{error}</p>}
    </div>
  );
  // The code sent by text or email, entered instead of linking the app.
  const altPanel = alt && (
    <form onSubmit={verifyAltCode} noValidate className="space-y-4">
      <p className="break-words text-sm text-[#57534e]">Code sent to <b className="text-[#292524]">{alt.sent_to}</b>. Expires in 5 minutes.</p>
      {alt.demo_code && (
        <p className="rounded-xl border border-[#fcd34d] bg-[#fffbeb] px-4 py-3 text-sm text-[#92400e]">
          <b>Demo mode:</b> no text was sent. Your code is <b className="font-mono text-base tracking-widest">{alt.demo_code}</b>.
        </p>
      )}
      <label htmlFor="link-alt-code" className="block text-sm font-semibold text-[#292524]">
        6-digit code
        <input
          id="link-alt-code"
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={altCode}
          onChange={(event) => setAltCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="••••••"
          className="mt-2 w-full rounded-xl border border-[#d6d3d1] bg-[#ffffff] px-4 py-3 text-center font-mono text-2xl tracking-[0.5em] text-[#292524] outline-none focus:border-[#861f2d]"
        />
      </label>
      {info && !error && <p className="text-sm font-semibold text-[#166534]">{info}</p>}
      {error && <p role="alert" className="rounded-xl bg-[#fef2f2] px-3 py-2 text-sm font-semibold text-[#b91c1c]">{error}</p>}
      <button type="submit" disabled={busy} className="w-full rounded-xl bg-school-red px-4 py-3 text-sm font-semibold text-[#ffffff] hover:bg-school-red-dark disabled:opacity-60">
        {busy ? "Checking..." : "Verify and log in"}
      </button>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <button type="button" onClick={() => sendAltCode(alt.method)} disabled={busy || secondsLeft > 0} className="font-semibold text-[#861f2d] hover:underline disabled:text-[#a8a29e] disabled:no-underline">
          {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : "Resend code"}
        </button>
        <button type="button" onClick={() => { setAlt(null); setError(""); setInfo(""); }} className="font-semibold text-[#861f2d] hover:underline">
          Link the app instead
        </button>
      </div>
    </form>
  );

  return (
    <main className="login-viewport min-h-screen bg-[#f7f2eb] text-[#292524]">
      <div className="login-screen login-layout grid min-h-screen w-full grid-cols-1 overflow-hidden bg-[#fffdf9] lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden min-h-full overflow-hidden lg:block">
          <img src={loginBackground} alt="San Rafael Technological and Vocational High School campus" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#6e0715]/95 via-school-red/30 to-[#12233d]/20" />
          <div className="relative flex h-full flex-col justify-between p-8 text-white xl:p-12">
            <div className="flex items-center gap-3">
              <img src={schoolLogo} alt="SRTVHS logo" className="h-20 w-20 object-contain" />
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-200">TraiSki Learning Management System</p>
            </div>
            <div className="max-w-2xl">
              <ShieldCheck className="h-10 w-10 text-amber-200" />
              <h1 className="mt-5 text-4xl font-bold leading-tight xl:text-5xl">Authenticator app required</h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-white/85">A code from your phone is needed at each login.</p>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-16">
          {/* Fixed light colors like the login page: the dark theme must not change them. */}
          <div className="w-full max-w-xl rounded-2xl border border-[#e7e5e4] bg-[#ffffff] p-6 shadow-lg sm:p-8">
            <FirstLoginSteps current={finished ? 3 : 2} />
            {finished ? (
              <>
                <span className="mt-6 grid h-14 w-14 place-items-center rounded-full bg-[#ecfdf5] text-[#047857]">
                  <CheckCircle2 className="h-7 w-7" />
                </span>
                <h1 className="mt-5 text-2xl font-bold text-[#292524] sm:text-3xl">Your account is ready</h1>
                <p className="mt-3 text-sm leading-6 text-[#57534e]">
                  Your new password is saved and your authenticator app is linked.
                  You can now continue to your {portalName}.
                </p>
                <button
                  type="button"
                  onClick={() => onDone(answer)}
                  className="mt-6 w-full rounded-xl bg-school-red px-5 py-3.5 text-base font-semibold text-[#ffffff] shadow-lg shadow-school-red/20 hover:bg-school-red-dark"
                >
                  Continue to Portal
                </button>
              </>
            ) : (
            <>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#861f2d]">{codes ? "Step 2 of 2" : "Step 1 of 2"}</p>
            <h1 className="mt-1 text-2xl font-bold text-[#292524]">{codes ? "Backup codes" : "Link an authenticator app"}</h1>
            <p className="mt-1 text-sm text-[#57534e]">{account?.account}</p>
            <div className="mt-5">
              {altPanel ? altPanel : codes ? (
                <div className="space-y-5">
                  <BackupCodes codes={codes} username={account?.account} tone="login" />
                  <button type="button" onClick={() => setFinished(true)} className="w-full rounded-xl bg-school-red px-4 py-3 text-sm font-semibold text-[#ffffff] hover:bg-school-red-dark">I saved my backup codes</button>
                </div>
              ) : (
                <LinkSteps
                  tone="login"
                  afterCode={anotherMethod}
                  submitLabel="Link app"
                  extraButtons={<button type="button" onClick={onLogout} className="rounded-xl border border-[#a8a29e] bg-[#ffffff] px-4 py-2.5 text-sm font-semibold text-[#292524] hover:bg-[#f5f5f4]">Log out</button>}
                  onLinked={(backupCodes, stepAnswer) => {
                    setAnswer(stepAnswer);
                    setCodes(backupCodes);
                  }}
                />
              )}
            </div>
            </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
