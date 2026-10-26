import { useEffect, useRef, useState } from "react";
import { ArrowLeft, KeyRound, MessageSquareText, Phone, Smartphone, X } from "lucide-react";
import API from "../utils/api";
import { localMobile } from "../utils/phone";
import { messages } from "../utils/messages.js";

const fieldClass =
  "mt-2 w-full rounded-xl border border-[#d6d3d1] bg-[#ffffff] px-4 py-3.5 text-base text-[#292524] outline-none focus:border-school-red focus:ring-2 focus:ring-school-red/10";
const primaryButton =
  "w-full rounded-xl bg-school-red px-5 py-4 text-base font-black text-white shadow-lg shadow-school-red/20 transition hover:-translate-y-0.5 hover:bg-school-red-dark disabled:cursor-not-allowed disabled:opacity-70";

const otherWayButton =
  "flex w-full items-center gap-3 rounded-xl border border-[#e7e5e4] px-3 py-2.5 text-left transition hover:border-school-red hover:bg-[#fef2f2] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-[#e7e5e4] disabled:hover:bg-transparent";

// Second login step (OTP_CHANNEL): the code from the authenticator app or a
// backup code (step.method "app"), or a 6-digit code texted to the saved
// number; without a mobile number they enter one. With text codes, "Other
// ways to get your code" lists Text, Call and a linked authenticator app.
// `onSignedIn(user)` finishes logging in.
export default function SignInCodeStep({ step: initialStep, onSignedIn, onBack }) {
  const [step, setStep] = useState(initialStep);
  const [showOtherWays, setShowOtherWays] = useState(false);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  // "app": the authenticator app's code (or, with useBackup, a backup code).
  const [useApp, setUseApp] = useState(initialStep.method === "app");
  const [useBackup, setUseBackup] = useState(false);
  // Saves texts: no code on this device for the next 30 days. Untick on a shared computer.
  const [rememberDevice, setRememberDevice] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [waitUntil, setWaitUntil] = useState(() => Date.now() + (initialStep.resend_after ?? 0) * 1000);
  const [now, setNow] = useState(() => Date.now());
  const codeRef = useRef(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!step.needs_phone) codeRef.current?.focus();
  }, [step.needs_phone, step.phone_hint]);

  const secondsLeft = Math.max(0, Math.ceil((waitUntil - now) / 1000));

  // Runs a request for this sign-in; an expired sign-in goes back to the password.
  const call = async (path, body) => {
    setBusy(true);
    setError("");
    try {
      return (await API.post(path, { challenge: step.challenge, ...body })).data;
    } catch (requestError) {
      const data = requestError.response?.data;
      if (data?.code === "CHALLENGE_EXPIRED") {
        onBack(data.message);
        return null;
      }
      setError(data?.message || messages.connection);
      return null;
    } finally {
      setBusy(false);
    }
  };

  // The heading already names the number; only a resent code gets a note.
  const newCodeSent = (answer, resent = false) => {
    setStep(answer.data);
    setInfo(resent ? answer.message : "");
    setShowOtherWays(false);
    setCode("");
    setWaitUntil(Date.now() + (answer.data.resend_after ?? 60) * 1000);
  };

  const sendToPhone = async (event) => {
    event.preventDefault();
    if (!/^9\d{9}$/.test(phone)) {
      setError("Invalid mobile number.");
      return;
    }
    const answer = await call("/auth/login/phone", { phone: `+63${phone}` });
    if (answer) newCodeSent(answer);
  };

  const verify = async (event) => {
    event.preventDefault();
    if (useBackup ? code.replace(/[^a-z0-9]/gi, "").length !== 8 : !/^\d{6}$/.test(code)) {
      setError("Code is required.");
      return;
    }
    const answer = await call("/auth/login/verify", {
      code,
      ...(useApp ? { method: "app" } : {}),
      remember_device: Boolean(step.trust_days) && rememberDevice,
    });
    if (answer?.data?.user) await onSignedIn(answer.data.user);
  };

  const sendByText = async () => {
    const answer = await call("/auth/login/send");
    if (answer) newCodeSent(answer);
  };

  const resend = async () => {
    const answer = await call("/auth/login/resend");
    if (answer) newCodeSent(answer, true);
  };

  const closeOtherWays = () => {
    setShowOtherWays(false);
    setError("");
  };
  const ways = step.ways ?? {};
  // [key, icon, label, detail, onPick, or the message shown when it cannot be used]
  const methods = [
    ["sms", MessageSquareText, "Text", ways.text ?? "Mobile number", sendByText],
    // Semaphore and PhilSMS only send texts; calls need a voice service.
    ["call", Phone, "Call", ways.text ?? "Mobile number", "Calls not available."],
    // Only when the account has linked one.
    ...(ways.app ? [["app", KeyRound, "Authenticator app", "Code from the app", () => { setUseApp(true); setUseBackup(false); setCode(""); closeOtherWays(); }]] : []),
  ];
  const otherWays = (
    <div className="text-center">
      <button
        type="button"
        onClick={() => {
          setError("");
          setShowOtherWays(true);
        }}
        aria-haspopup="dialog"
        className="text-sm font-bold text-school-red hover:underline"
      >
        Other ways to get your code
      </button>
      {showOtherWays && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#1c1917]/40 p-4"
          onClick={(event) => event.target === event.currentTarget && closeOtherWays()}
          onKeyDown={(event) => event.key === "Escape" && closeOtherWays()}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="other-ways-title" className="w-full max-w-sm rounded-2xl bg-[#ffffff] p-5 text-left shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <p id="other-ways-title" className="text-lg font-black text-[#292524]">Get your code by</p>
              <button type="button" autoFocus onClick={closeOtherWays} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-lg text-[#78716c] hover:bg-[#f5f5f4]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {methods.map(([key, Icon, label, detail, onPick]) => {
                // The method in use sends a new code the normal way, after the wait.
                const current = (key === "app" ? useApp : key === "sms" && !useApp) && !step.needs_phone;
                const waiting = current && secondsLeft > 0;
                const pick = waiting
                  ? () => setError(`Try again in ${secondsLeft} seconds.`)
                  : typeof onPick === "string" ? () => setError(onPick) : current ? resend : onPick;
                return (
                  <button key={key} type="button" disabled={busy} onClick={pick} className={otherWayButton}>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fef2f2] text-school-red"><Icon className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <b className="block text-[#292524]">{label}{current && <span className="ml-2 text-xs font-semibold text-[#78716c]">Current</span>}</b>
                      <span className="text-sm text-[#57534e]">{detail}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {busy && <p className="mt-3 text-sm font-semibold text-[#57534e]">Sending...</p>}
            {error && <p className="mt-3 rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-bold text-[#b91c1c]">{error}</p>}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="mt-6 space-y-5">
      <button type="button" onClick={() => onBack()} className="flex items-center gap-2 text-sm font-bold text-school-red hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to log in
      </button>

      {step.needs_phone ? (
        <form onSubmit={sendToPhone} className="space-y-5">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#fef2f2] text-school-red">
              <Smartphone className="h-5 w-5" />
            </span>
            <div>
              <p className="text-lg font-black text-[#292524]">Add your mobile number</p>
              <p className="mt-1 text-sm text-[#57534e]">
                For your account&apos;s safety, TraiSki texts a login code to your phone when you log in on a new device.
              </p>
            </div>
          </div>
          <label htmlFor="sign-in-phone" className="block text-sm font-black text-[#292524]">
            Mobile number
            <span className="mt-2 flex overflow-hidden rounded-xl border border-[#d6d3d1] bg-[#ffffff] focus-within:border-school-red focus-within:ring-2 focus-within:ring-school-red/10">
              <span className="grid place-items-center border-r border-[#d6d3d1] bg-[#f5f5f4] px-3 text-base font-bold text-[#57534e]">+63</span>
              <input maxLength={20}
                id="sign-in-phone"
                inputMode="numeric"
                autoComplete="off"
                value={phone}
                onChange={(event) => setPhone(localMobile(event.target.value))}
                placeholder="917 123 4567"
                className="min-w-0 flex-1 bg-transparent px-4 py-3.5 text-base text-[#292524] outline-none"
              />
            </span>
            <span className="mt-1.5 block text-xs font-semibold text-[#78716c]">{phone.length} of 10 digits{phone && !phone.startsWith("9") ? " · it starts with 9" : ""}</span>
          </label>
          {error && !showOtherWays && <p className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-bold text-[#b91c1c]">{error}</p>}
          <button type="submit" disabled={busy || !/^9\d{9}$/.test(phone)} className={primaryButton}>
            {busy ? "Sending..." : "Send code"}
          </button>
          {otherWays}
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-5">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#fef2f2] text-school-red">
              {useApp ? <KeyRound className="h-5 w-5" /> : <MessageSquareText className="h-5 w-5" />}
            </span>
            <div>
              <p className="text-lg font-black text-[#292524]">{useBackup ? "Enter a backup code" : "Enter your login code"}</p>
              <p className="mt-1 text-sm text-[#57534e]">
                {useBackup
                  ? "Each backup code works once."
                  : useApp
                    ? "Open your authenticator app and enter the 6-digit code for TraiSki."
                    : <>Code sent to <b>{step.phone_hint}</b>. Expires in 5 minutes.</>}
              </p>
            </div>
          </div>
          {!useApp && step.demo && step.demo_code && (
            <p className="rounded-xl border border-[#fcd34d] bg-[#fffbeb] px-4 py-3 text-sm text-[#92400e]">
              <b>Demo mode:</b> no SMS service is set up, so no text was sent. Your code is{" "}
              <b className="font-mono text-base tracking-widest">{step.demo_code}</b>.
            </p>
          )}
          <label htmlFor="sign-in-code" className="block text-sm font-black text-[#292524]">
            {useBackup ? "Backup code" : "6-digit code"}
            <input
              id="sign-in-code"
              ref={codeRef}
              inputMode={useBackup ? "text" : "numeric"}
              autoComplete="one-time-code"
              maxLength={useBackup ? 9 : 6}
              value={code}
              onChange={(event) => setCode(useBackup ? event.target.value.replace(/[^a-z0-9-]/gi, "").toLowerCase().slice(0, 9) : event.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder={useBackup ? "xxxx-xxxx" : "••••••"}
              className={`${fieldClass} text-center font-mono text-2xl ${useBackup ? "tracking-[0.2em]" : "tracking-[0.5em]"}`}
            />
          </label>
          {step.trust_days > 0 && (
            <label className="flex items-start gap-3 text-sm text-[#44403c]">
              <input type="checkbox" checked={rememberDevice} onChange={(event) => setRememberDevice(event.target.checked)} className="login-check mt-0.5" />
              <span>
                <b className="text-[#292524]">Remember this device for {step.trust_days} days</b>
                <span className="block text-xs text-[#78716c]">No code needed here until then. Untick on a shared or school computer.</span>
              </span>
            </label>
          )}
          {info && !error && <p className="text-sm font-semibold text-[#166534]">{info}</p>}
          {error && !showOtherWays && <p className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-bold text-[#b91c1c]">{error}</p>}
          <button type="submit" disabled={busy} className={primaryButton}>
            {busy ? "Checking..." : "Verify and log in"}
          </button>
          {useApp ? (
            // Lost phone: a backup code instead (only while some are left).
            (step.backup_codes_left > 0 || useBackup || step.method !== "app") && (
              <p className="text-center text-sm">
                <button
                  type="button"
                  onClick={() => { setUseBackup((current) => !current); setCode(""); setError(""); }}
                  className="font-bold text-school-red hover:underline"
                >
                  {useBackup ? "Use the authenticator app" : "Use a backup code"}
                </button>
              </p>
            )
          ) : (
            <p className="text-center text-sm text-[#57534e]">
              Didn&apos;t get it?{" "}
              <button
                type="button"
                onClick={resend}
                disabled={busy || secondsLeft > 0}
                className="font-bold text-school-red hover:underline disabled:cursor-not-allowed disabled:text-[#a8a29e] disabled:no-underline"
              >
                {secondsLeft > 0 ? `Send a new code in ${secondsLeft}s` : "Send a new code"}
              </button>
            </p>
          )}
          {/* Text codes only: the authenticator mode has no other ways. */}
          {step.method !== "app" && otherWays}
        </form>
      )}
    </div>
  );
}
