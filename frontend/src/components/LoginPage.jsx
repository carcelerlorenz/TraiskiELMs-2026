import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import loginBackground from "../../PHOTO/optimized/LogInBG.webp";
import schoolLogo from "../../PHOTO/optimized/logo.webp";
import API, { clearSignOutNotice, readSignOutNotice } from "../utils/api";
import SignInCodeStep from "./SignInCodeStep";

function LoginPage({ onAuthenticate, onCodeVerified, onLogin, onOpenLegal }) {
  // The second step (code texted to the phone) after a right password.
  const [codeStep, setCodeStep] = useState(null);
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
  // "Forgot password?": there is no email server, so the request goes to the
  // school's administrators, who reset the password.
  const [forgot, setForgot] = useState({ open: false, identifier: "", sending: false, message: "", error: "" });

  const requestReset = async (event) => {
    event.preventDefault();
    const identifier = forgot.identifier.trim();
    if (!identifier) {
      setForgot((current) => ({ ...current, error: "Enter your school email or username." }));
      return;
    }
    setForgot((current) => ({ ...current, sending: true, error: "", message: "" }));
    try {
      const response = await API.post("/auth/forgot-password", { identifier });
      setForgot((current) => ({ ...current, sending: false, message: response.data?.message ?? "Request sent." }));
    } catch (requestError) {
      setForgot((current) => ({
        ...current,
        sending: false,
        error: requestError.response?.data?.message || "Cannot connect to TraiSki right now. Please try again.",
      }));
    }
  };

  const submitLogin = async (event) => {
    event.preventDefault();
    if (!form.account.trim() || !form.password.trim()) {
      if (!form.account.trim()) {
        setError("Enter your school email or username.");
        setErrorField("account");
      } else {
        setError("Enter your password.");
        setErrorField("password");
      }
      return;
    }

    setSubmitting(true);
    try {
      const result = await Promise.resolve(onAuthenticate(form.account, form.password, form.remember));
      
      // Fixed crash check: Handles undefined or missing .ok properties gracefully
      const isSuccess = result && (result.ok || result.success || result.status === 200 || result.account);

      if (result?.twoStep) {
        setError("");
        setErrorField("");
        setCodeStep({ ...result.twoStep, message: result.message });
        return;
      }

      if (!isSuccess) {
        setError(result?.message || "Invalid credentials. Please try again.");
        setErrorField(result?.field || "account");
        setSubmitting(false);
        return;
      }

      setError("");
      setErrorField("");
      const authenticatedUser = result?.account || result?.user || result;
      await Promise.resolve(onLogin(authenticatedUser));
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Login failed. Please check your network.");
    } finally {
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
              <span className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-full sm:h-28 sm:w-28">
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
                  Courses & Modules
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
              <span className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-full">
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
              Sign in to access the Learning Management System.
            </p>

            {codeStep ? (
              <SignInCodeStep
                step={codeStep}
                onBack={(message) => {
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
            ) : (
            <>
            {forgot.open ? (
              <form onSubmit={requestReset} className="mt-6 space-y-5">
                <button
                  type="button"
                  onClick={() => setForgot((current) => ({ ...current, open: false, message: "", error: "" }))}
                  className="flex items-center gap-2 text-sm font-bold text-school-red hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" /> Back to sign in
                </button>
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#fef2f2] text-school-red">
                    <KeyRound className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-lg font-black text-[#292524]">Forgot your password?</p>
                    <p className="mt-1 text-sm leading-6 text-[#57534e]">
                      Enter your school email or username. Your school administrator will be notified and will give you a temporary password. You will set your own the next time you sign in.
                    </p>
                  </div>
                </div>
                {forgot.message ? (
                  <div className="space-y-4">
                    <p className="rounded-xl bg-[#f0fdf4] px-4 py-3 text-sm font-bold text-[#166534]">{forgot.message}</p>
                    <button
                      type="button"
                      onClick={() => setForgot((current) => ({ ...current, open: false, message: "" }))}
                      className="w-full rounded-xl bg-school-red px-5 py-4 text-base font-black text-white shadow-lg shadow-school-red/20 transition hover:bg-school-red-dark"
                    >
                      Back to sign in
                    </button>
                  </div>
                ) : (
                  <>
                    <label className="block text-sm font-black text-[#292524]" htmlFor="forgot-identifier">
                      Email or Username
                      <input
                        id="forgot-identifier"
                        value={forgot.identifier}
                        onChange={(event) => setForgot((current) => ({ ...current, identifier: event.target.value }))}
                        placeholder="Enter your school email or username"
                        className="mt-2 w-full rounded-xl border border-[#d6d3d1] bg-[#ffffff] px-4 py-3.5 text-base text-[#292524] outline-none focus:border-school-red focus:ring-2 focus:ring-school-red/10"
                        autoComplete="username"
                      />
                    </label>
                    {forgot.error && <p className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-bold text-[#b91c1c]">{forgot.error}</p>}
                    <button
                      type="submit"
                      disabled={forgot.sending}
                      className="w-full rounded-xl bg-school-red px-5 py-4 text-base font-black text-white shadow-lg shadow-school-red/20 transition hover:-translate-y-0.5 hover:bg-school-red-dark disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {forgot.sending ? "Sending..." : "Send request to the administrator"}
                    </button>
                  </>
                )}
              </form>
            ) : (
            <form onSubmit={submitLogin} className="mt-6 space-y-5">
              <label className="block text-sm font-black text-[#292524]">
                Email or Username
                <div
                  className={`mt-2 flex items-center gap-3 rounded-xl border bg-[#ffffff] px-4 focus-within:ring-2 focus-within:ring-school-red/10 ${errorField === "account" ? "border-[#dc2626]" : "border-[#d6d3d1] focus-within:border-school-red"}`}
                >
                  <Mail className="h-5 w-5 text-[#a8a29e]" />
                  <input
                    value={form.account}
                    onChange={(event) => {
                      setError("");
                      setErrorField("");
                      setForm((current) => ({
                        ...current,
                        account: event.target.value,
                      }));
                    }}
                    className="h-14 min-w-0 flex-1 bg-transparent text-base text-[#292524] outline-none placeholder:text-[#a8a29e]"
                    placeholder="Enter your school email or username"
                    autoComplete="username"
                    aria-invalid={errorField === "account"}
                  />
                </div>
              </label>
              <label className="block text-sm font-black text-[#292524]">
                Password
                <div
                  className={`mt-2 flex items-center gap-3 rounded-xl border bg-[#ffffff] px-4 focus-within:ring-2 focus-within:ring-school-red/10 ${errorField === "password" ? "border-[#dc2626]" : "border-[#d6d3d1] focus-within:border-school-red"}`}
                >
                  <LockKeyhole className="h-5 w-5 text-[#a8a29e]" />
                  <input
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
                    aria-invalid={errorField === "password"}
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
                <label className="flex cursor-pointer items-center gap-2 text-sm text-[#57534e]">
                  <input
                    type="checkbox"
                    checked={form.remember}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        remember: event.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-school-red"
                  />{" "}
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => setForgot((current) => ({ ...current, open: !current.open, identifier: current.identifier || form.account, message: "", error: "" }))}
                  className="ml-auto text-sm font-semibold text-school-red hover:underline"
                  aria-expanded={forgot.open}
                >
                  Forgot password?
                </button>
              </div>
              {notice && !error && (
                <p role="status" className="rounded-xl bg-[#fffbeb] px-4 py-3 text-sm font-bold text-[#92400e]">
                  {notice}
                </p>
              )}
              {error && (
                <p className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-bold text-[#b91c1c]">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-school-red px-5 py-4 text-base font-black text-white shadow-lg shadow-school-red/20 transition hover:-translate-y-0.5 hover:bg-school-red-dark disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? "Signing in..." : "Log In"}
              </button>
            </form>
            )}

            </>
            )}

            <p className="mt-5 text-center text-xs leading-5 text-[#78716c]">
              By accessing TraiSki, you agree to the{" "}
              <button
                type="button"
                onClick={() => onOpenLegal("Terms of Use")}
                className="font-semibold text-school-red hover:underline"
              >
                Terms of Use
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
                Students, teachers, and administrators use one secure login
                page. Sign in with the account provided by your school.
              </p>
            </div>
            <p className="mt-7 text-center text-sm text-[#6b625f]">
              Having trouble logging in? Contact an authorized{" "}
              <span className="font-black text-school-red">Administrator</span>
              {" "}for account assistance.
            </p>
            <nav
              className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-[#78716c]"
              aria-label="Legal information"
            >
              {["Privacy Notice", "Terms of Use", "Community Guidelines"].map(
                (label, index) => (
                  <span key={label} className="flex items-center gap-2">
                    {index > 0 && <span aria-hidden="true">{"\u2022"}</span>}
                    <button
                      type="button"
                      onClick={() => onOpenLegal(label)}
                      className="hover:text-school-red hover:underline"
                    >
                      {label}
                    </button>
                  </span>
                ),
              )}
            </nav>
            <p className="mt-8 text-center text-xs text-[#a8a29e]">
              © {new Date().getFullYear()} San Rafael Technological and
              Vocational High School
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default LoginPage;