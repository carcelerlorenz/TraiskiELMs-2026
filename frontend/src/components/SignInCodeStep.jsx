import { useEffect, useRef, useState } from "react";
import { ArrowLeft, AtSign, KeyRound, Mail, MessageSquareText, Smartphone, Ticket } from "lucide-react";
import API from "../utils/api";
import { localMobile } from "../utils/phone";
import { messages } from "../utils/messages.js";

const fieldClass =
  "mt-2 w-full rounded-xl border border-[#d6d3d1] bg-[#ffffff] px-4 py-3.5 text-base text-[#292524] outline-none focus:border-school-red focus:ring-2 focus:ring-school-red/10";
const primaryButton =
  "w-full rounded-xl bg-school-red px-5 py-4 text-base font-black text-white shadow-lg shadow-school-red/20 transition hover:-translate-y-0.5 hover:bg-school-red-dark disabled:cursor-not-allowed disabled:opacity-70";
const methodButton =
  "flex w-full items-center gap-3 rounded-xl border border-[#d6d3d1] bg-[#ffffff] px-3 py-2.5 text-left transition hover:border-school-red hover:bg-[#fef2f2] disabled:cursor-not-allowed disabled:opacity-60";

const methodIcons = { app: KeyRound, backup: Ticket, sms: MessageSquareText, sms_demo: MessageSquareText, email: Mail, gmail: AtSign };

// Second login step (OTP_CHANNEL, OTP_METHODS): the code from the
// authenticator app, a backup code, or a 6-digit code sent by text, to the
// school email or to the personal Gmail kept on the account.
// "Use another method" lists only what this account can use now (the server
// decides: step.methods); hidden when there is just one. Without a mobile
// number, texts first ask for one. `onSignedIn(user)` finishes logging in.
export default function SignInCodeStep({ step: initialStep, onSignedIn, onBack }) {
  const [step, setStep] = useState(initialStep);
  const [method, setMethod] = useState(initialStep.method);
  const [showMethods, setShowMethods] = useState(false);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  // Saves texts: no code on this device for the next days. Untick on a shared computer.
  const [rememberDevice, setRememberDevice] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  // "Text code (demo)" was picked: no SMS service yet, so it only says so.
  const [smsDemoPicked, setSmsDemoPicked] = useState(false);
  const [waitUntil, setWaitUntil] = useState(() => Date.now() + (initialStep.resend_after ?? 0) * 1000);
  const [now, setNow] = useState(() => Date.now());
  const codeRef = useRef(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const needsPhone = method === "sms" && step.needs_phone;
  useEffect(() => {
    if (!needsPhone) codeRef.current?.focus();
  }, [needsPhone, method, step.sent_to]);

  const hints = step.methods ?? {};
  const secondsLeft = Math.max(0, Math.ceil((waitUntil - now) / 1000));
  const sent = method === "sms" || method === "email" || method === "gmail";
  const backup = method === "backup";

  // Runs a request for this login; an expired login goes back to the password.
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

  const codeSent = (answer) => {
    setStep(answer.data);
    setMethod(answer.data.method);
    setInfo(answer.message);
    setShowMethods(false);
    setCode("");
    setWaitUntil(now + (answer.data.resend_after ?? 60) * 1000);
  };

  const sendToPhone = async (event) => {
    event.preventDefault();
    if (!/^9\d{9}$/.test(phone)) {
      setError("Invalid mobile number.");
      return;
    }
    const answer = await call("/auth/login/phone", { phone: `+63${phone}` });
    if (answer) codeSent(answer);
  };

  const verify = async (event) => {
    event.preventDefault();
    if (backup ? code.replace(/[^a-z0-9]/gi, "").length !== 8 : !/^\d{6}$/.test(code)) {
      setError("Code is required.");
      return;
    }
    const answer = await call("/auth/login/verify", {
      code,
      ...(method === "app" || backup ? { method: "app" } : {}),
      remember_device: Boolean(step.trust_days) && rememberDevice,
    });
    if (answer?.data?.user) await onSignedIn(answer.data.user);
  };

  const resend = async () => {
    const answer = await call("/auth/login/resend", { method });
    if (answer) codeSent(answer);
  };

  const pick = async (key) => {
    setError("");
    setInfo("");
    setSmsDemoPicked(key === "sms_demo");
    // Shown as an option only: nothing is sent and it cannot log anyone in.
    if (key === "sms_demo") return;
    setCode("");
    if (key === "app" || key === "backup") {
      setMethod(key);
      setShowMethods(false);
      return;
    }
    // No saved number yet: enter one first.
    if (key === "sms" && !hints.sms) {
      setMethod("sms");
      setStep((current) => ({ ...current, needs_phone: true }));
      setShowMethods(false);
      return;
    }
    const answer = await call("/auth/login/send", { method: key });
    if (answer) codeSent(answer);
  };

  const choices = [
    hints.app && { key: "app", label: "Authenticator app", detail: "Code from the app" },
    (hints.sms || step.needs_phone) && { key: "sms", label: hints.sms ? `Text code to ${hints.sms}` : "Text code", detail: hints.sms ? "6-digit code by SMS" : "Add a mobile number" },
    hints.sms_demo != null && { key: "sms_demo", label: hints.sms_demo ? `Text code to ${hints.sms_demo} (demo)` : "Text code (demo)", detail: "Demo only: SMS is not set up yet" },
    hints.email && { key: "email", label: `Email code to ${hints.email}`, detail: "6-digit code to your school email" },
    hints.gmail && { key: "gmail", label: "Send to your registered email", detail: `6-digit code to ${hints.gmail}` },
    hints.backup > 0 && { key: "backup", label: "Backup code", detail: `${hints.backup} left` },
  ].filter(Boolean);
  const others = choices.filter((choice) => choice.key !== method);

  const anotherMethod = choices.length > 1 && (
    <div>
      <p className="text-center">
        <button
          type="button"
          onClick={() => { setShowMethods((current) => !current); setError(""); }}
          aria-expanded={showMethods}
          className="text-sm font-bold text-school-red hover:underline"
        >
          Use another method
        </button>
      </p>
      {showMethods && (
        <ul className="mt-3 space-y-2">
          {others.map(({ key, label, detail }) => {
            const Icon = methodIcons[key];
            return (
              <li key={key}>
                <button type="button" disabled={busy} onClick={() => pick(key)} className={methodButton}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fef2f2] text-school-red"><Icon className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <b className="block break-words text-sm text-[#292524]">{label}</b>
                    <span className="block text-xs text-[#57534e]">{detail}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {showMethods && smsDemoPicked && (
        <p role="status" className="mt-3 rounded-xl border border-[#fcd34d] bg-[#fffbeb] px-4 py-3 text-sm text-[#92400e]">
          <b>Demo only:</b> text messages are not set up yet, so no code was sent. Choose another method to log in.
        </p>
      )}
    </div>
  );
  const errorBox = error && <p role="alert" className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-bold text-[#b91c1c]">{error}</p>;
  const HeadingIcon = methodIcons[method] ?? KeyRound;

  return (
    <div className="mt-6 space-y-5">
      <button type="button" onClick={() => onBack()} className="flex items-center gap-2 text-sm font-bold text-school-red hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to log in
      </button>

      {needsPhone ? (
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
          {errorBox}
          <button type="submit" disabled={busy || !/^9\d{9}$/.test(phone)} className={primaryButton}>
            {busy ? "Sending..." : "Send code"}
          </button>
          {anotherMethod}
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-5">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#fef2f2] text-school-red">
              <HeadingIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-lg font-black text-[#292524]">{backup ? "Enter a backup code" : "Enter your login code"}</p>
              <p className="mt-1 break-words text-sm text-[#57534e]">
                {backup
                  ? "Each backup code works once."
                  : sent
                    ? <>Code sent to <b>{step.sent_to ?? step.phone_hint}</b>. Expires in {step.expires_minutes ?? 5} minutes.</>
                    : "Open your authenticator app and enter the 6-digit code for TraiSki."}
              </p>
            </div>
          </div>
          {method === "sms" && step.demo && step.demo_code && (
            <p className="rounded-xl border border-[#fcd34d] bg-[#fffbeb] px-4 py-3 text-sm text-[#92400e]">
              <b>Demo mode:</b> no SMS service is set up, so no text was sent. Your code is{" "}
              <b className="font-mono text-base tracking-widest">{step.demo_code}</b>.
            </p>
          )}
          <label htmlFor="sign-in-code" className="block text-sm font-black text-[#292524]">
            {backup ? "Backup code" : "6-digit code"}
            <input
              id="sign-in-code"
              ref={codeRef}
              inputMode={backup ? "text" : "numeric"}
              autoComplete="one-time-code"
              maxLength={backup ? 9 : 6}
              value={code}
              onChange={(event) => setCode(backup ? event.target.value.replace(/[^a-z0-9-]/gi, "").toLowerCase().slice(0, 9) : event.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder={backup ? "xxxx-xxxx" : "••••••"}
              className={`${fieldClass} text-center font-mono text-2xl ${backup ? "tracking-[0.2em]" : "tracking-[0.5em]"}`}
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
          {errorBox}
          <button type="submit" disabled={busy} className={primaryButton}>
            {busy ? "Checking..." : "Verify and log in"}
          </button>
          {sent && (
            <p className="text-center text-sm text-[#57534e]">
              Didn&apos;t get it?{" "}
              <button
                type="button"
                onClick={resend}
                disabled={busy || secondsLeft > 0}
                className="font-bold text-school-red hover:underline disabled:cursor-not-allowed disabled:text-[#a8a29e] disabled:no-underline"
              >
                {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : "Resend code"}
              </button>
            </p>
          )}
          {anotherMethod}
        </form>
      )}
    </div>
  );
}
