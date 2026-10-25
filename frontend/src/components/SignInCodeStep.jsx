import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Mail, MessageSquareText, Smartphone } from "lucide-react";
import API from "../utils/api";
import { localMobile } from "../utils/phone";

const fieldClass =
  "mt-2 w-full rounded-xl border border-[#d6d3d1] bg-[#ffffff] px-4 py-3.5 text-base text-[#292524] outline-none focus:border-school-red focus:ring-2 focus:ring-school-red/10";
const primaryButton =
  "w-full rounded-xl bg-school-red px-5 py-4 text-base font-black text-white shadow-lg shadow-school-red/20 transition hover:-translate-y-0.5 hover:bg-school-red-dark disabled:cursor-not-allowed disabled:opacity-70";

const choiceButton =
  "flex w-full items-center gap-3 rounded-xl border border-[#d6d3d1] bg-[#ffffff] px-4 py-3.5 text-left transition hover:border-school-red hover:bg-[#fef2f2] disabled:cursor-not-allowed disabled:opacity-70";

// Second login step: a 6-digit code by text or email. When email codes are
// set up the person chooses first (step.choose); without a mobile number they
// enter one. `onSignedIn(user)` finishes logging in.
export default function SignInCodeStep({ step: initialStep, onSignedIn, onBack }) {
  const [step, setStep] = useState(initialStep);
  // The text/email choice, kept so "Use another way" can go back to it.
  const [choice] = useState(initialStep.choose ? initialStep : null);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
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
    if (!step.needs_phone && !step.choose) codeRef.current?.focus();
  }, [step.needs_phone, step.choose, step.phone_hint, step.email_hint]);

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
      setError(data?.message || "Cannot connect to TraiSki right now. Please try again.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  // The heading already names the number; only a resent code gets a note.
  const newCodeSent = (answer, resent = false) => {
    setStep(answer.data);
    setInfo(resent ? answer.message : "");
    setCode("");
    setWaitUntil(Date.now() + (answer.data.resend_after ?? 60) * 1000);
  };

  const sendToPhone = async (event) => {
    event.preventDefault();
    if (!/^9\d{9}$/.test(phone)) {
      setError("Enter 10 digits starting with 9, like 917 123 4567.");
      return;
    }
    const answer = await call("/auth/login/phone", { phone: `+63${phone}` });
    if (answer) newCodeSent(answer);
  };

  const verify = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code.");
      return;
    }
    const answer = await call("/auth/login/verify", { code, remember_device: Boolean(step.trust_days) && rememberDevice });
    if (answer?.data?.user) await onSignedIn(answer.data.user);
  };

  const sendBy = async (method) => {
    const answer = await call("/auth/login/send", { method });
    if (answer) newCodeSent(answer);
  };

  const resend = async () => {
    const answer = await call("/auth/login/resend", { method: step.method });
    if (answer) newCodeSent(answer, true);
  };

  const chooseAgain = () => {
    setStep(choice);
    setError("");
    setInfo("");
    setCode("");
  };
  const otherWay = choice && (
    <button type="button" onClick={chooseAgain} className="w-full text-center text-sm font-bold text-school-red hover:underline">
      Use another way
    </button>
  );
  const byEmail = step.method === "email";

  return (
    <div className="mt-6 space-y-5">
      <button type="button" onClick={() => onBack()} className="flex items-center gap-2 text-sm font-bold text-school-red hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to log in
      </button>

      {step.choose ? (
        <div className="space-y-4">
          <div>
            <p className="text-lg font-black text-[#292524]">Where should we send your login code?</p>
            <p className="mt-1 text-sm text-[#57534e]">For your account&apos;s safety, TraiSki sends a 6-digit code when you log in on a new device.</p>
          </div>
          <button type="button" disabled={busy} onClick={() => sendBy("email")} className={choiceButton}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fef2f2] text-school-red"><Mail className="h-5 w-5" /></span>
            <span>
              <b className="block text-[#292524]">Email me</b>
              <span className="text-sm text-[#57534e]">{step.email_hint}</span>
            </span>
          </button>
          <button type="button" disabled={busy} onClick={() => sendBy("sms")} className={choiceButton}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fef2f2] text-school-red"><Smartphone className="h-5 w-5" /></span>
            <span>
              <b className="block text-[#292524]">Text me</b>
              <span className="text-sm text-[#57534e]">{step.phone_hint ?? "Add your mobile number"}</span>
            </span>
          </button>
          {busy && <p className="text-center text-sm font-semibold text-[#57534e]">Sending...</p>}
          {error && <p className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-bold text-[#b91c1c]">{error}</p>}
        </div>
      ) : step.needs_phone ? (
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
          {error && <p className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-bold text-[#b91c1c]">{error}</p>}
          <button type="submit" disabled={busy || !/^9\d{9}$/.test(phone)} className={primaryButton}>
            {busy ? "Sending..." : "Send code"}
          </button>
          {otherWay}
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-5">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#fef2f2] text-school-red">
              {byEmail ? <Mail className="h-5 w-5" /> : <MessageSquareText className="h-5 w-5" />}
            </span>
            <div>
              <p className="text-lg font-black text-[#292524]">Enter your login code</p>
              <p className="mt-1 text-sm text-[#57534e]">
                {byEmail ? "We emailed" : "We texted"} a 6-digit code to <b>{byEmail ? step.email_hint : step.phone_hint}</b>. It expires in 5 minutes.
                {byEmail && " Check your Spam folder if you don't see it."}
              </p>
            </div>
          </div>
          {step.demo && step.demo_code && (
            <p className="rounded-xl border border-[#fcd34d] bg-[#fffbeb] px-4 py-3 text-sm text-[#92400e]">
              <b>Demo mode:</b> no SMS service is set up, so no text was sent. Your code is{" "}
              <b className="font-mono text-base tracking-widest">{step.demo_code}</b>.
            </p>
          )}
          <label htmlFor="sign-in-code" className="block text-sm font-black text-[#292524]">
            6-digit code
            <input
              id="sign-in-code"
              ref={codeRef}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="••••••"
              className={`${fieldClass} text-center font-mono text-2xl tracking-[0.5em]`}
            />
          </label>
          {step.trust_days > 0 && (
            <label className="flex items-start gap-3 text-sm text-[#44403c]">
              <input type="checkbox" checked={rememberDevice} onChange={(event) => setRememberDevice(event.target.checked)} className="mt-0.5 h-4 w-4 accent-school-red" />
              <span>
                <b className="text-[#292524]">Remember this device for {step.trust_days} days</b>
                <span className="block text-xs text-[#78716c]">No code needed here until then. Untick on a shared or school computer.</span>
              </span>
            </label>
          )}
          {info && !error && <p className="text-sm font-semibold text-[#166534]">{info}</p>}
          {error && <p className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-bold text-[#b91c1c]">{error}</p>}
          <button type="submit" disabled={busy} className={primaryButton}>
            {busy ? "Checking..." : "Verify and log in"}
          </button>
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
          {otherWay}
        </form>
      )}
    </div>
  );
}
