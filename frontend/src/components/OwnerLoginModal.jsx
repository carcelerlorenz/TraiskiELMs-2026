import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, X } from "lucide-react";
import schoolLogo from "../../PHOTO/optimized/logo.webp";
import SignInCodeStep from "./SignInCodeStep";
import HumanCheck from "./HumanCheck";
import { useHumanCheckRequired } from "../utils/humanCheck";
import { messages } from "../utils/messages.js";

// "System owner login": a pop-up over the login page, opened by clicking the
// 3 lights in the photo (desktop) or the flame in the logo (LoginPage.jsx).
// The only way the Super Admin logs in: it uses its own login
// (/auth/owner-login), and the server answers any other account, and the
// Super Admin on the normal form, like a wrong password.
// The code step, when required, stays inside the pop-up.
// onAuthenticate / onCodeVerified / onLogin: the same as the normal form's.
export default function OwnerLoginModal({ onClose, onAuthenticate, onCodeVerified, onLogin }) {
  const [shown, setShown] = useState(false);
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [codeStep, setCodeStep] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef(null);
  const firstFieldRef = useRef(null);
  // "Verify you are human" (HumanCheck.jsx), as on the normal login.
  const humanCheckRequired = useHumanCheckRequired();
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);

  // Fade and scale in; out again before closing (closing unmounts it, so both fields clear).
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setShown(true));
    const focus = window.setTimeout(() => firstFieldRef.current?.focus(), 60);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(focus);
    };
  }, []);
  const close = () => {
    setShown(false);
    window.setTimeout(onClose, 160);
  };

  // Escape closes; Tab stays inside the pop-up.
  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = [...dialogRef.current.querySelectorAll("button, input, [href], select, textarea")].filter((el) => !el.disabled && el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!account.trim()) return setError("Email/username is required.");
    if (!password) return setError("Password is required.");
    if (humanCheckRequired && !captchaToken) return setError("Please confirm you are human.");
    setBusy(true);
    setError("");
    try {
      const result = await Promise.resolve(onAuthenticate(account, password, false, { ownerOnly: true, captchaToken }));
      // The answer has been used: a fresh one for the next try.
      setCaptchaReset((count) => count + 1);
      if (result?.twoStep) {
        setCodeStep({ ...result.twoStep, message: result.message });
        return;
      }
      if (!(result?.ok || result?.account)) {
        setError(result?.message || "Incorrect username or password.");
        setPassword("");
        return;
      }
      await Promise.resolve(onLogin(result.account));
    } catch {
      setCaptchaReset((count) => count + 1);
      setError(messages.connection);
    } finally {
      setBusy(false);
    }
  };

  const fieldClass =
    "mt-2 w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-base text-white outline-none placeholder:text-white/40 focus:border-school-gold focus:ring-2 focus:ring-school-gold/30";

  return (
    <div
      className={`fixed inset-0 z-50 grid place-items-center bg-[#0c0a09]/70 p-4 backdrop-blur-md transition-opacity duration-150 ${shown ? "opacity-100" : "opacity-0"}`}
      onMouseDown={(event) => event.target === event.currentTarget && close()}
      onKeyDown={onKeyDown}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="owner-login-title"
        className={`relative max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border-2 border-school-gold/70 bg-[#1c1917] p-6 text-white shadow-2xl ring-1 ring-school-red/60 transition-transform duration-150 sm:p-8 ${shown ? "scale-100" : "scale-95"}`}
      >
        <button type="button" onClick={close} aria-label="Close" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white">
          <X className="h-5 w-5" />
        </button>
        <div className="flex flex-col items-center text-center">
          <span className="grid h-16 w-16 place-items-center overflow-hidden rounded-full ring-2 ring-school-gold/60">
            <img src={schoolLogo} alt="SRTVHS logo" className="h-full w-full scale-150 object-contain" />
          </span>
          <h2 id="owner-login-title" className="mt-4 text-2xl font-black">System owner login</h2>
          <span className="mt-2 rounded-full border border-school-gold/60 bg-school-red/30 px-3 py-1 text-xs font-bold uppercase tracking-wider text-school-gold">Super Admin</span>
        </div>

        {codeStep ? (
          // The login code, when SUPERADMIN_REQUIRE_OTP is on.
          <div className="mt-6 rounded-xl bg-[#fffdf9] p-4 text-[#292524]">
            <SignInCodeStep
              step={codeStep}
              onBack={(message) => {
                setCodeStep(null);
                setPassword("");
                if (message) setError(message);
              }}
              onSignedIn={async (user) => {
                const signedIn = onCodeVerified(user, account, false);
                await Promise.resolve(onLogin(signedIn));
              }}
            />
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="mt-6 space-y-4">
            <label htmlFor="owner-account" className="block text-sm font-bold text-white/90">
              Email or username
              <input
                id="owner-account"
                ref={firstFieldRef}
                maxLength={100}
                value={account}
                onChange={(event) => { setAccount(event.target.value.replace(/\s/g, "")); setError(""); }}
                autoComplete="username"
                className={fieldClass}
              />
            </label>
            <label htmlFor="owner-password" className="block text-sm font-bold text-white/90">
              Password
              {/* The margin is on the wrapper, so the eye centers on the input itself. */}
              <span className="relative mt-2 block">
                <input
                  id="owner-password"
                  maxLength={128}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => { setPassword(event.target.value); setError(""); }}
                  autoComplete="current-password"
                  className={`${fieldClass.replace("mt-2 ", "")} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-school-gold hover:bg-white/10"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </span>
            </label>
            <HumanCheck onToken={setCaptchaToken} resetKey={captchaReset} />
            {error && <p role="alert" className="rounded-xl bg-school-red/30 px-4 py-3 text-sm font-bold text-[#fecaca]">{error}</p>}
            <button type="submit" disabled={busy} className="w-full rounded-xl bg-school-gold px-5 py-3.5 text-base font-black text-[#1c1917] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70">
              {busy ? "Logging in..." : "Log in"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
