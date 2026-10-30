import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Mail, MessageSquareText, Smartphone } from "lucide-react";
import API from "../utils/api";
import PasswordChecklist from "./PasswordChecklist";
import { meetsPasswordRules, passwordRuleMessage } from "../utils/passwordRules";
import { localMobile } from "../utils/phone";
import { messages } from "../utils/messages.js";
import { noPasteProps, typeAgainMessage } from "../utils/noPaste";
import HumanCheck from "./HumanCheck";
import { useHumanCheckRequired } from "../utils/humanCheck";

const fieldClass =
  "mt-2 w-full rounded-xl border border-[#d6d3d1] bg-[#ffffff] px-4 py-3.5 text-base text-[#292524] outline-none focus:border-school-red focus:ring-2 focus:ring-school-red/10";
const primaryButton =
  "rounded-xl bg-school-red px-6 py-3.5 text-base font-black text-white shadow-lg shadow-school-red/20 transition hover:bg-school-red-dark disabled:cursor-not-allowed disabled:opacity-70";
const linkButton = "text-sm font-bold text-school-red hover:underline";
const codeFieldClass = `${fieldClass} text-center font-mono text-2xl tracking-[0.5em]`;

const errorText = (error, fallback) => error.response?.data?.message || fallback;

// "Can't access your account?": 1. who are you, 2. verify it is you: type
// your full mobile number and then the code texted to it, or the code from
// your authenticator app, 3. a new password. No email: a locked-out person
// cannot open School Mail. The admin's password reset is the backup.
// `onDone(identifier)` returns to log in; so does `onCancel` (Back to log in).
export default function AccountRecovery({ initialIdentifier = "", onCancel, onDone }) {
  const [step, setStep] = useState("who");
  const [identifier, setIdentifier] = useState(initialIdentifier);
  const [recovery, setRecovery] = useState(null);
  const [method, setMethod] = useState("sms");
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(null);
  const [code, setCode] = useState("");
  // With the authenticator app: a backup code instead (lost phone).
  const [useBackup, setUseBackup] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // "Verify you are human" (HumanCheck.jsx) before an account is looked up.
  const humanCheckRequired = useHumanCheckRequired();
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);
  const [info, setInfo] = useState("");
  const [waitUntil, setWaitUntil] = useState(0);
  // When a code sent to the Gmail runs out.
  const [codeUntil, setCodeUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const secondsLeft = Math.max(0, Math.ceil((waitUntil - now) / 1000));
  // "4:59" until the code expires, then nothing.
  const codeSecondsLeft = codeUntil ? Math.max(0, Math.ceil((codeUntil - now) / 1000)) : null;
  const codeClock = codeSecondsLeft === null
    ? null
    : `${Math.floor(codeSecondsLeft / 60)}:${String(codeSecondsLeft % 60).padStart(2, "0")}`;

  const run = async (request, fallback) => {
    setBusy(true);
    setError("");
    setInfo("");
    try {
      return await request();
    } catch (requestError) {
      if (requestError.response?.data?.code === "CHALLENGE_EXPIRED") {
        setStep("who");
        setSent(null);
        setCode("");
      }
      setError(errorText(requestError, fallback));
      return null;
    } finally {
      setBusy(false);
    }
  };

  const start = async (event) => {
    event.preventDefault();
    if (!identifier.trim()) return setError("Email/username is required.");
    if (humanCheckRequired && !captchaToken) return setError("Please confirm you are human.");
    const data = await run(() => API.post("/auth/recover/start", { identifier: identifier.trim(), captcha_token: captchaToken }).then((r) => r.data.data), messages.connection);
    // The answer has been used: a fresh one for the next try.
    setCaptchaReset((count) => count + 1);
    if (!data) return;
    setRecovery(data);
    // The server lists only methods OTP_CHANNEL allows and the account has set up.
    setMethod(data.methods.sms ? "sms" : data.methods.app ? "app" : data.methods.gmail ? "gmail" : null);
    setSent(null);
    setPhone("");
    setCode("");
    setStep("verify");
  };

  const chooseMethod = (next) => {
    setMethod(next);
    setSent(null);
    setCode("");
    setCodeUntil(0);
    setError("");
    setInfo("");
  };

  const textCode = async (event) => {
    event.preventDefault();
    if (!/^9\d{9}$/.test(phone)) return setError("Invalid mobile number.");
    const data = await run(() => API.post("/auth/recover/text", { challenge: recovery.challenge, phone: `+63${phone}` }).then((r) => r.data.data), messages.connection);
    if (!data) return;
    setSent(data);
    setWaitUntil(Date.now() + (data.resend_after ?? 60) * 1000);
  };

  const emailCode = async (event) => {
    event?.preventDefault();
    const data = await run(() => API.post("/auth/recover/gmail", { challenge: recovery.challenge }).then((r) => r.data.data), messages.connection);
    if (!data) return;
    setSent(data);
    setWaitUntil(Date.now() + (data.resend_after ?? 60) * 1000);
    // When the code itself stops working, counted down under the box.
    setCodeUntil(Date.now() + (data.expires_minutes ?? 5) * 60 * 1000);
  };

  const resend = async () => {
    const data = await run(() => API.post("/auth/recover/resend", { challenge: recovery.challenge }).then((r) => r.data.data), messages.connection);
    if (!data) return;
    setSent(data);
    setWaitUntil(Date.now() + (data.resend_after ?? 60) * 1000);
    if (method === "gmail") setCodeUntil(Date.now() + (data.expires_minutes ?? 5) * 60 * 1000);
    setInfo("Code sent.");
  };

  const verify = async (event) => {
    event.preventDefault();
    if (useBackup ? code.replace(/[^a-z0-9]/gi, "").length !== 8 : code.length !== 6) return setError("Code is required.");
    const ok = await run(() => API.post("/auth/recover/verify", { challenge: recovery.challenge, code, method: method === "app" ? "app" : "sms" }), messages.connection);
    if (ok) setStep("password");
  };

  const save = async (event) => {
    event.preventDefault();
    if (!meetsPasswordRules(password)) return setError(`Your new password is too weak. ${passwordRuleMessage}`);
    if (password !== confirm) return setError("Passwords do not match.");
    const ok = await run(() => API.post("/auth/recover/password", { challenge: recovery.challenge, password }), messages.connection);
    if (ok) setStep("done");
  };

  const header = (title, text) => (
    <div className="flex items-start gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#fef2f2] text-school-red">
        {step === "done" ? <CheckCircle2 className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
      </span>
      <div>
        <p className="text-lg font-black text-[#292524]">{title}</p>
        {text && <p className="mt-1 text-sm leading-6 text-[#57534e]">{text}</p>}
      </div>
    </div>
  );
  const errorBox = error && <p role="alert" className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-bold text-[#b91c1c]">{error}</p>;
  const codeInput = (label, backup = false) => (
    <label htmlFor="recover-code" className="block text-sm font-black text-[#292524]">
      {label}
      <input
        id="recover-code"
        inputMode={backup ? "text" : "numeric"}
        autoComplete="one-time-code"
        maxLength={backup ? 9 : 6}
        value={code}
        onChange={(event) => {
          setCode(backup ? event.target.value.replace(/[^a-z0-9-]/gi, "").toLowerCase().slice(0, 9) : event.target.value.replace(/\D/g, "").slice(0, 6));
          setError("");
        }}
        placeholder={backup ? "xxxx-xxxx" : "••••••"}
        className={backup ? `${fieldClass} text-center font-mono text-2xl tracking-[0.2em]` : codeFieldClass}
      />
    </label>
  );
  // Where the person is: verify it's you > choose a new password.
  const progress = (step === "verify" || step === "password") && (
    <ol className="flex items-center gap-2 border-b border-[#e7e5e4] pb-3 text-sm" aria-label="Steps">
      <li className={step === "verify" ? "font-black text-[#292524]" : "text-[#78716c]"}>1. Verify it's you</li>
      <li aria-hidden="true" className="text-[#a8a29e]">›</li>
      <li className={step === "password" ? "font-black text-[#292524]" : "text-[#78716c]"}>2. Choose a new password</li>
    </ol>
  );

  const methods = recovery?.methods ?? { sms: null, app: false, gmail: null };
  // Only the ways this account can use; nothing greyed out. An account with
  // no Gmail saved never sees that option.
  const methodOptions = [
    methods.sms && ["sms", MessageSquareText, "Text my mobile phone", `Number ending in ${methods.sms.slice(-2)}`],
    methods.app && ["app", Smartphone, "Enter a code from my authenticator app", "Google or Microsoft Authenticator"],
    methods.gmail && ["gmail", Mail, "Send to my registered email", methods.gmail],
  ].filter(Boolean);

  return (
    <div className="mt-6 space-y-5">
      {step !== "done" && (
        <button type="button" onClick={onCancel} className="flex items-center gap-2 text-sm font-bold text-school-red hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to log in
        </button>
      )}
      <div>
        <p className="text-xs font-black uppercase tracking-wider text-school-red">Account recovery</p>
      </div>
      {progress}

      {step === "who" && (
        <form onSubmit={start} className="space-y-5">
          {header("Find your account", "Enter the school email or username you use to log in to TraiSki.")}
          <label htmlFor="recover-identifier" className="block text-sm font-black text-[#292524]">
            Email or username
            <input maxLength={100} id="recover-identifier" value={identifier} onChange={(event) => { setIdentifier(event.target.value.replace(/\s/g, "")); setError(""); }} placeholder="e.g. juan.delacruz@srtvhs.edu.ph" autoComplete="username" className={fieldClass} />
          </label>
          <HumanCheck onToken={setCaptchaToken} resetKey={captchaReset} />
          {errorBox}
          <div className="flex items-center gap-4">
            <button type="submit" disabled={busy} className={primaryButton}>{busy ? "Checking..." : "Next"}</button>
          </div>
        </form>
      )}

      {/* Unknown account, or no way to verify: the same message, no fields. */}
      {step === "verify" && recovery && !methodOptions.length && (
        <p role="status" className="rounded-xl border border-[#e7e5e4] bg-[#fafaf9] px-4 py-3 text-sm font-semibold text-[#44403c]">
          Recovery unavailable. Contact your school administrator.
        </p>
      )}

      {step === "verify" && recovery && methodOptions.length > 0 && (
        <div className="space-y-5">
          <fieldset>
            <legend className="text-sm font-semibold text-[#57534e]">Verification method</legend>
            <div className="mt-2 space-y-2">
              {methodOptions.map(([key, Icon, label, hint]) => {
                const selected = method === key;
                return (
                  <label
                    key={key}
                    className={`flex items-center gap-3 rounded-xl border-2 px-3.5 py-3 transition ${selected ? "cursor-pointer border-school-red bg-[#fef2f2]" : "cursor-pointer border-[#e7e5e4] hover:border-[#d6d3d1]"}`}
                  >
                    <input type="radio" name="recover-method" value={key} checked={selected} disabled={busy} onChange={() => chooseMethod(key)} className="h-4 w-4 accent-school-red" />
                    <Icon className={`h-5 w-5 shrink-0 ${selected ? "text-school-red" : "text-[#78716c]"}`} />
                    <span className="min-w-0">
                      <span className="block text-sm font-black text-[#292524]">{label}</span>
                      <span className="block text-xs text-[#78716c]">{hint}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {method === "sms" && !sent && (
            <form onSubmit={textCode} className="space-y-4">
              <label htmlFor="recover-phone" className="block text-sm font-black text-[#292524]">
                Mobile number
                <span className="mt-2 flex overflow-hidden rounded-xl border border-[#d6d3d1] bg-[#ffffff] focus-within:border-school-red focus-within:ring-2 focus-within:ring-school-red/10">
                  <span className="grid place-items-center border-r border-[#d6d3d1] bg-[#f5f5f4] px-3 text-base font-bold text-[#57534e]">+63</span>
                  <input maxLength={20} id="recover-phone" value={phone} onChange={(event) => { setPhone(localMobile(event.target.value)); setError(""); }} inputMode="numeric" autoComplete="off" placeholder="917 123 4567" className="min-w-0 flex-1 bg-transparent px-4 py-3.5 text-base text-[#292524] outline-none" />
                </span>
                <span className="mt-1.5 block text-xs font-semibold text-[#78716c]">{phone.length} of 10 digits{phone && !phone.startsWith("9") ? " · it starts with 9" : ""}</span>
              </label>
              {errorBox}
              <div className="flex items-center gap-4">
                <button type="submit" disabled={busy || !/^9\d{9}$/.test(phone)} className={primaryButton}>{busy ? "Sending..." : "Send code"}</button>
              </div>
            </form>
          )}

          {method === "gmail" && !sent && (
            <form onSubmit={emailCode} className="space-y-4">
              <p className="text-sm leading-6 text-[#57534e]">
                We&apos;ll send a 6-digit code to <b className="whitespace-nowrap">{methods.gmail}</b>.
              </p>
              {errorBox}
              <div className="flex items-center gap-4">
                <button type="submit" disabled={busy} className={primaryButton}>{busy ? "Sending..." : "Send code"}</button>
              </div>
            </form>
          )}

          {method === "gmail" && sent && (
            <form onSubmit={verify} className="space-y-4">
              <p className="text-sm leading-6 text-[#57534e]">
                We sent a 6-digit code to <b className="whitespace-nowrap">{sent.sent_to}</b>. It expires in {sent.expires_minutes} minutes.
              </p>
              {codeInput("6-digit code")}
              {codeSecondsLeft !== null && (
                <p className={`text-sm font-semibold ${codeSecondsLeft > 0 ? "text-[#57534e]" : "text-school-red"}`}>
                  {codeSecondsLeft > 0 ? `Code expires in ${codeClock}` : "Code expired. Send a new code."}
                </p>
              )}
              {info && !error && <p className="text-sm font-semibold text-[#166534]">{info}</p>}
              {errorBox}
              <div className="flex flex-wrap items-center gap-4">
                <button type="submit" disabled={busy || codeSecondsLeft === 0} className={primaryButton}>{busy ? "Checking..." : "Next"}</button>
                <button type="button" onClick={resend} disabled={busy || secondsLeft > 0} className={`${linkButton} disabled:cursor-not-allowed disabled:text-[#a8a29e] disabled:no-underline`}>
                  {secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Resend code"}
                </button>
              </div>
            </form>
          )}

          {method === "sms" && sent && (
            <form onSubmit={verify} className="space-y-4">
              <p className="text-sm leading-6 text-[#57534e]">Code sent to <b className="whitespace-nowrap">{sent.sent_to}</b>. Expires in {sent.expires_minutes} minutes.</p>
              {sent.demo && sent.demo_code && (
                <p className="rounded-xl border border-[#fcd34d] bg-[#fffbeb] px-4 py-3 text-sm text-[#92400e]">
                  <b>Demo mode:</b> no SMS service is set up, so no text was sent. Your code is{" "}
                  <b className="font-mono text-base tracking-widest">{sent.demo_code}</b>.
                </p>
              )}
              {codeInput("6-digit code")}
              {info && !error && <p className="text-sm font-semibold text-[#166534]">{info}</p>}
              {errorBox}
              <div className="flex flex-wrap items-center gap-4">
                <button type="submit" disabled={busy} className={primaryButton}>{busy ? "Checking..." : "Next"}</button>
                <button type="button" onClick={resend} disabled={busy || secondsLeft > 0} className={`${linkButton} disabled:cursor-not-allowed disabled:text-[#a8a29e] disabled:no-underline`}>
                  {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : "Resend code"}
                </button>
              </div>
            </form>
          )}

          {method === "app" && (
            <form onSubmit={verify} className="space-y-4">
              <p className="text-sm leading-6 text-[#57534e]">
                {useBackup ? "Each backup code works once." : <>Open your authenticator app and enter the 6-digit code for <b>TraiSki</b>.</>}
              </p>
              {codeInput(useBackup ? "Backup code" : "Code from the app", useBackup)}
              {errorBox}
              <div className="flex flex-wrap items-center gap-4">
                <button type="submit" disabled={busy} className={primaryButton}>{busy ? "Checking..." : "Next"}</button>
                <button type="button" onClick={() => { setUseBackup((current) => !current); setCode(""); setError(""); }} className={linkButton}>
                  {useBackup ? "Use the authenticator app" : "Use a backup code"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {step === "password" && (
        <form onSubmit={save} className="space-y-5">
          {header("Choose a new password", "Choose one that only you know. Other devices logged in to your account will be logged out.")}
          <label htmlFor="recover-password" className="block text-sm font-black text-[#292524]">
            New password
            {/* The margin is on the wrapper, so the eye centers on the input itself. */}
            <span className="relative mt-2 block">
              <input maxLength={128} id="recover-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => { setPassword(event.target.value); setError(""); }} autoComplete="new-password" className={`${fieldClass.replace("mt-2 ", "")} pr-12`} />
              <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-school-red hover:bg-red-50">
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </span>
          </label>
          <PasswordChecklist value={password} />
          <label htmlFor="recover-confirm" className="block text-sm font-black text-[#292524]">
            Confirm new password
            <input maxLength={128} id="recover-confirm" type={showPassword ? "text" : "password"} value={confirm} onChange={(event) => { setConfirm(event.target.value); setError(""); }} autoComplete="new-password" className={fieldClass} {...noPasteProps(() => setError(typeAgainMessage))} />
          </label>
          {errorBox}
          <div className="flex items-center gap-4">
            <button type="submit" disabled={busy} className={primaryButton}>{busy ? "Saving..." : "Save new password"}</button>
          </div>
        </form>
      )}

      {step === "done" && (
        <div className="space-y-5">
          {header("Your password was changed", "Log in with your new password.")}
          <button type="button" onClick={() => onDone(identifier.trim())} className={`${primaryButton} flex items-center gap-2`}>
            <ArrowLeft className="h-4 w-4" /> Back to log in
          </button>
        </div>
      )}
      {step !== "done" && !(step === "verify" && recovery && !methodOptions.length) && (
        <p className="text-sm text-[#6b625f]">Contact your school administrator for help.</p>
      )}
    </div>
  );
}
