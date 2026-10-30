import { useEffect, useRef, useState } from "react";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import loginBackground from "../../PHOTO/optimized/LogInBG.webp";
import schoolLogo from "../../PHOTO/optimized/logo.webp";
import { clearSignOutNotice, readSignOutNotice } from "../utils/api";
import SignInCodeStep from "./SignInCodeStep";
import AccountRecovery from "./AccountRecovery";
import OwnerLoginModal from "./OwnerLoginModal";
import HumanCheck from "./HumanCheck";
import { useHumanCheckRequired } from "../utils/humanCheck";
import { messages } from "../utils/messages.js";

function LoginPage({ onAuthenticate, onCodeVerified, onLogin, onOpenLegal }) {
  // The second step (code texted to the phone) after a right password.
  const [codeStep, setCodeStep] = useState(null);
  // "Can't access your account?" (a texted code, then a new password).
  const [recovering, setRecovering] = useState(false);
  const [form, setForm] = useState({
    account: "",
    password: "",
    remember: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  // Why the last sign-in ended (another device, or no activity), shown once.
  const [notice] = useState(readSignOutNotice);
  useEffect(() => clearSignOutNotice(), []);
  const [errorField, setErrorField] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Blocks a second submit before the button turns disabled (double click).
  const submittingRef = useRef(false);
  // "Verify you are human" (HumanCheck.jsx): the answer, and a counter that
  // asks for a fresh one after each try.
  const humanCheckRequired = useHumanCheckRequired();
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);
  // "System owner login" pop-up (OwnerLoginModal.jsx): the bottom-right
  // corner of the window, tapped 6 times with no more than 3 seconds between
  // taps. The same corner on a phone and on a computer. It is only a
  // shortcut to the form: the server refuses the Super Admin on the normal
  // login and refuses everyone else on that one, so nothing here grants
  // anything on its own.
  const betweenTapsMs = 3000;
  const tapsNeeded = 6;
  const [ownerOpen, setOwnerOpen] = useState(false);
  const cornerTaps = useRef([]);

  const tapCorner = () => {
    const now = Date.now();
    // A tap more than 3 seconds after the last one starts the count over.
    const recent = cornerTaps.current.filter((time) => now - time <= betweenTapsMs);
    cornerTaps.current = [...recent, now];
    if (cornerTaps.current.length >= tapsNeeded) {
      cornerTaps.current = [];
      setOwnerOpen(true);
    }
  };

  // An invisible square in the bottom-right corner: no hint, no cursor, not
  // focusable, never read out. It sits under the pop-up it opens (z-50) and
  // over nothing that can be pressed. touch-manipulation keeps a phone from
  // waiting for a double-tap zoom, so six quick taps all arrive.
  const ownerSpot = (
    <span
      aria-hidden="true"
      onClick={tapCorner}
      className="fixed bottom-0 right-0 z-40 h-16 w-16 select-none [touch-action:manipulation]"
    />
  );

  // The code and recovery steps get their own history entry, so the browser's
  // Back button returns to the password form like "Back to log in" does.
  const openStep = (name) => window.history.pushState({ ...window.history.state, loginStep: name }, "");
  const leaveStep = () => {
    if (window.history.state?.loginStep) window.history.back();
  };
  useEffect(() => {
    const showStep = (event) => {
      const name = event.state?.loginStep;
      setRecovering(name === "recover");
      setCodeStep(null);
      setForm((current) => ({ ...current, password: "" }));
      // Forward into a finished code step: that sign-in is gone.
      if (name === "code") window.history.replaceState({ ...event.state, loginStep: null }, "");
    };
    window.addEventListener("popstate", showStep);
    return () => window.removeEventListener("popstate", showStep);
  }, []);

  const submitLogin = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;
    if (!form.account.trim() || !form.password.trim()) {
      if (!form.account.trim()) {
        setError("Email/username is required.");
        setErrorField("account");
      } else {
        setError("Password is required.");
        setErrorField("password");
      }
      return;
    }
    if (humanCheckRequired && !captchaToken) {
      setError("Please confirm you are human.");
      setErrorField("");
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const result = await Promise.resolve(onAuthenticate(form.account, form.password, form.remember, { captchaToken }));
      // The answer has been used: the check gives a fresh one for the next try.
      setCaptchaReset((count) => count + 1);

      const isSuccess = result && (result.ok || result.success || result.status === 200 || result.account);

      if (result?.twoStep) {
        setError("");
        setErrorField("");
        setCodeStep({ ...result.twoStep, message: result.message });
        openStep("code");
        return;
      }

      if (!isSuccess) {
        // The typed email/username stays; only the password is cleared.
        if (result?.silent) {
          setError("");
          setErrorField("");
          setForm((current) => ({ ...current, password: "" }));
          return;
        }
        setError(result?.message || "Incorrect username or password.");
        setErrorField(result?.field || "both");
        setForm((current) => ({ ...current, password: "" }));
        return;
      }

      setError("");
      setErrorField("");
      const authenticatedUser = result?.account || result?.user || result;
      await Promise.resolve(onLogin(authenticatedUser));
    } catch (err) {
      setCaptchaReset((count) => count + 1);
      setError(err?.response?.data?.message || messages.connection);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <main className="login-viewport min-h-screen bg-[#f7f2eb] text-[#292524]">
      <div className="login-screen login-layout grid grid-cols-1 min-h-screen w-full overflow-hidden bg-[#fffdf9] lg:grid-cols-[1.15fr_0.85fr]">
        <section className="relative min-h-64 overflow-hidden sm:min-h-80 lg:min-h-full">
          <img
            src={loginBackground}
            alt="San Rafael Technological and Vocational High School campus"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#6e0715]/95 via-school-red/25 to-[#12233d]/15" />
          <div className="login-photo-content relative flex h-full min-h-64 flex-col justify-between p-4 sm:min-h-80 sm:p-5 lg:p-4 xl:p-5">
            <div className="login-photo-brand flex items-center gap-2 text-white">
              <span className="relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-full sm:h-28 sm:w-28">
                <img
                  src={schoolLogo}
                  alt="SRTVHS logo"
                  className="h-full w-full scale-150 object-contain"
                />
              </span>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-200 sm:text-sm">
                  TraiSki Learning Management System
                </p>
                <p className="mt-1 text-sm font-bold text-white/90 sm:text-base">
                  Official SRTVHS Learning Platform
                </p>
              </div>
            </div>
            <div className="login-photo-copy max-w-3xl text-white">
              <h1 className="text-3xl font-black leading-tight drop-shadow-lg sm:text-4xl lg:text-5xl">
                San Rafael Technological and
                <br className="hidden sm:block" /> Vocational High School
              </h1>
              <p className="mt-4 text-base font-medium text-white/90 sm:text-lg">
                Learn, collaborate, and grow through one connected student
                experience.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold backdrop-blur-sm">
                  Subjects & Modules
                </span>
                <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold backdrop-blur-sm">
                  Peer Learning
                </span>
                <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold backdrop-blur-sm">
                  Student Support
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center bg-[#fffdf9] px-5 py-10 sm:px-10 lg:px-16 xl:px-24">
          <div className="w-full max-w-xl">
            <div className="hidden items-center gap-2 lg:flex">
              <span className="relative grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-full">
                <img
                  src={schoolLogo}
                  alt=""
                  className="h-full w-full scale-150 object-contain"
                />
              </span>
              <div>
                <p className="max-w-xs text-xs font-semibold uppercase leading-4 tracking-[0.14em] text-school-red sm:text-sm sm:leading-5">
                  San Rafael Technological and
                  <span className="block">Vocational High School</span>
                </p>
                <p className="text-lg font-black text-[#292524]">
                  TraiSki Learning Management System
                </p>
              </div>
            </div>
            <h2 className="mt-7 text-3xl font-black text-school-red sm:text-4xl">
              Welcome to SRTVHS
            </h2>
            <p className="mt-2 text-base text-[#6b625f]">
              Log in to access the Learning Management System.
            </p>

            {codeStep ? (
              <SignInCodeStep
                step={codeStep}
                onBack={(message) => {
                  leaveStep();
                  setCodeStep(null);
                  setForm((current) => ({ ...current, password: "" }));
                  if (message) {
                    setError(message);
                    setErrorField("account");
                  }
                }}
                onSignedIn={async (user) => {
                  const account = onCodeVerified(user, form.account, form.remember);
                  await Promise.resolve(onLogin(account));
                }}
              />
            ) : recovering ? (
              <AccountRecovery
                initialIdentifier={form.account}
                onCancel={() => {
                  leaveStep();
                  setRecovering(false);
                }}
                onDone={(identifier) => {
                  leaveStep();
                  setRecovering(false);
                  setForm((current) => ({ ...current, account: identifier || current.account, password: "" }));
                }}
              />
            ) : (
            <>
            <form onSubmit={submitLogin} className="mt-6 space-y-5">
              <label className="block text-sm font-black text-[#292524]">
                Email or username
                <div
                  className={`mt-2 flex items-center gap-3 rounded-xl border bg-[#ffffff] px-4 focus-within:ring-2 focus-within:ring-school-red/10 ${errorField === "account" || errorField === "both" ? "border-[#dc2626]" : "border-[#d6d3d1] focus-within:border-school-red"}`}
                >
                  <Mail className="h-5 w-5 text-[#a8a29e]" />
                  <input maxLength={100}
                    value={form.account}
                    onChange={(event) => {
                      setError("");
                      setErrorField("");
                      setForm((current) => ({
                        ...current,
                        // usernames and emails have no spaces
                        account: event.target.value.replace(/\s/g, ""),
                      }));
                    }}
                    className="h-14 min-w-0 flex-1 bg-transparent text-base text-[#292524] outline-none placeholder:text-[#a8a29e]"
                    placeholder="Enter your school email or username"
                    autoComplete="username"
                    aria-invalid={errorField === "account" || errorField === "both"}
                  />
                </div>
              </label>
              <label className="block text-sm font-black text-[#292524]">
                Password
                <div
                  className={`mt-2 flex items-center gap-3 rounded-xl border bg-[#ffffff] px-4 focus-within:ring-2 focus-within:ring-school-red/10 ${errorField === "password" || errorField === "both" ? "border-[#dc2626]" : "border-[#d6d3d1] focus-within:border-school-red"}`}
                >
                  <LockKeyhole className="h-5 w-5 text-[#a8a29e]" />
                  <input maxLength={128}
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(event) => {
                      setError("");
                      setErrorField("");
                      setForm((current) => ({
                        ...current,
                        password: event.target.value,
                      }));
                    }}
                    className="h-14 min-w-0 flex-1 bg-transparent text-base text-[#292524] outline-none placeholder:text-[#a8a29e]"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    aria-invalid={errorField === "password" || errorField === "both"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="grid h-9 w-9 place-items-center rounded-lg text-school-red hover:bg-red-50"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label
                  className="flex cursor-pointer items-center gap-2 text-sm text-[#57534e]"
                  title="Stay logged in for 1 day, even after closing the browser. Do not use on a shared computer."
                >
                  <input
                    type="checkbox"
                    checked={form.remember}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        remember: event.target.checked,
                      }))
                    }
                    className="login-check"
                  />{" "}
                  Keep me logged in
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setRecovering(true);
                    openStep("recover");
                  }}
                  className="ml-auto text-sm font-semibold text-school-red hover:underline"
                >
                  Can&apos;t access your account?
                </button>
              </div>
              {notice && !error && (
                <p role="status" className="rounded-xl bg-[#fffbeb] px-4 py-3 text-sm font-bold text-[#92400e]">
                  {notice}
                </p>
              )}
              <HumanCheck onToken={setCaptchaToken} resetKey={captchaReset} />
              {error && (
                <p role="alert" className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-bold text-[#b91c1c]">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-school-red px-5 py-4 text-base font-black text-white shadow-lg shadow-school-red/20 transition hover:-translate-y-0.5 hover:bg-school-red-dark disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? "Logging in..." : "Log in"}
              </button>
            </form>

            </>
            )}

            <p className="mt-5 text-center text-xs leading-5 text-[#78716c]">
              By logging in, you agree to the{" "}
              <button
                type="button"
                onClick={() => onOpenLegal("Terms of Use")}
                className="font-semibold text-school-red hover:underline"
              >
                Terms of Use
              </button>{" "}
              and{" "}
              <button
                type="button"
                onClick={() => onOpenLegal("Community Guidelines")}
                className="font-semibold text-school-red hover:underline"
              >
                Community Guidelines
              </button>{" "}
              and acknowledge the{" "}
              <button
                type="button"
                onClick={() => onOpenLegal("Privacy Notice")}
                className="font-semibold text-school-red hover:underline"
              >
                Privacy Notice
              </button>
              .
            </p>

            <div className="mt-8 flex gap-3 rounded-xl border-l-4 border-school-gold bg-[#fff7d6] p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-school-red" />
              <p className="text-sm leading-6 text-[#5f4b16]">
                Students, teachers, and administrators use this login page.
                Use the account provided by your school.
              </p>
            </div>
            <p className="mt-8 text-center text-xs text-[#a8a29e]">
              © {new Date().getFullYear()} San Rafael Technological and
              Vocational High School
            </p>
          </div>
        </section>
      </div>
      {ownerOpen && (
        <OwnerLoginModal
          onClose={() => setOwnerOpen(false)}
          onAuthenticate={onAuthenticate}
          onCodeVerified={onCodeVerified}
          onLogin={onLogin}
        />
      )}
      {ownerSpot}
    </main>
  );
}

export default LoginPage;