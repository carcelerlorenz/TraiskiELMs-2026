import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import loginBackground from "../../PHOTO/optimized/LogInBG.webp";
import schoolLogo from "../../PHOTO/optimized/logo.webp";

const passwordRules = [
  ["At least 8 characters", (value) => value.length >= 8],
  ["At least one uppercase letter", (value) => /[A-Z]/.test(value)],
  ["At least one lowercase letter", (value) => /[a-z]/.test(value)],
  ["At least one number", (value) => /\d/.test(value)],
];

function PasswordField({
  label,
  value,
  onChange,
  visible,
  onToggleVisibility,
  invalid,
}) {
  return (
    <label className="block text-sm font-semibold text-[#292524]">
      {label}
      <div
        className={`mt-2 flex items-center gap-3 rounded-xl border bg-white px-4 focus-within:ring-2 focus-within:ring-school-red/10 ${invalid ? "border-[#dc2626]" : "border-[#d6d3d1] focus-within:border-school-red"}`}
      >
        <LockKeyhole className="h-5 w-5 shrink-0 text-[#a8a29e]" />
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          className="h-14 min-w-0 flex-1 bg-transparent text-base text-[#292524] outline-none placeholder:text-[#a8a29e]"
          placeholder={label}
          autoComplete="new-password"
          aria-invalid={invalid}
        />
        <button
          type="button"
          onClick={onToggleVisibility}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-school-red hover:bg-red-50"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
    </label>
  );
}

function ChangePasswordPage({ account, onPasswordChanged, onContinue }) {
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const ruleResults = useMemo(
    () => passwordRules.map(([label, test]) => [label, test(form.password)]),
    [form.password],
  );
  const meetsRequirements = ruleResults.every(([, passed]) => passed);
  const passwordsMatch =
    Boolean(form.confirmPassword) && form.password === form.confirmPassword;

  const submit = async (event) => {
    event.preventDefault();
    setSubmitted(true);
    if (!meetsRequirements || !passwordsMatch) return;

    setSaving(true);
    setSaveError("");
    try {
      await Promise.resolve(onPasswordChanged(form.password));
      setForm({ password: "", confirmPassword: "" });
      setSuccess(true);
    } catch (error) {
      setSaveError(error.message || "Could not change your password. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="login-viewport min-h-screen bg-[#f7f2eb] text-[#292524]">
      <div className="login-screen login-layout grid grid-cols-1 min-h-screen w-full overflow-hidden bg-[#fffdf9] lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden min-h-full overflow-hidden lg:block">
          <img
            src={loginBackground}
            alt="San Rafael Technological and Vocational High School campus"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#6e0715]/95 via-school-red/30 to-[#12233d]/20" />
          <div className="relative flex h-full flex-col justify-between p-8 text-white xl:p-12">
            <div className="flex items-center gap-3">
              <img src={schoolLogo} alt="SRTVHS logo" className="h-20 w-20 object-contain" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-200">
                  TraiSki Learning Management System
                </p>
                <p className="mt-1 text-sm font-semibold text-white/90">
                  San Rafael Technological and Vocational High School
                </p>
              </div>
            </div>
            <div className="max-w-2xl">
              <ShieldCheck className="h-10 w-10 text-amber-200" />
              <h1 className="mt-5 text-4xl font-bold leading-tight xl:text-5xl">
                Protect your school account
              </h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-white/85">
                A personal password helps keep academic records, submissions,
                and school conversations private.
              </p>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-16 xl:px-24">
          <div className="w-full max-w-xl">
            <div className="flex items-center gap-3 lg:hidden">
              <img src={schoolLogo} alt="SRTVHS logo" className="h-16 w-16 object-contain" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-school-red">
                  SRTVHS
                </p>
                <p className="font-semibold">TraiSki Learning Management System</p>
              </div>
            </div>

            {success ? (
              <section className="mt-8 rounded-2xl border border-emerald-200 bg-white p-6 shadow-lg sm:p-8">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="h-7 w-7" />
                </span>
                <h1 className="mt-5 text-2xl font-bold text-[#292524] sm:text-3xl">
                  Password changed successfully
                </h1>
                <p className="mt-3 text-sm leading-6 text-[#6b625f]">
                  Your temporary password has been replaced. You can now
                  continue to your {account.role} portal.
                </p>
                <button
                  type="button"
                  onClick={onContinue}
                  className="mt-6 w-full rounded-xl bg-school-red px-5 py-3.5 text-base font-semibold text-white shadow-lg shadow-school-red/20 hover:bg-school-red-dark"
                >
                  Continue to Portal
                </button>
              </section>
            ) : (
              <>
                <div className="mt-8 flex items-center gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red">
                    <KeyRound className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                      Account security
                    </p>
                    <h1 className="mt-1 text-3xl font-bold text-school-red sm:text-4xl">
                      Create a New Password
                    </h1>
                  </div>
                </div>
                <p className="mt-4 text-base leading-7 text-[#6b625f]">
                  Your account is currently using a temporary password provided
                  by the administrator. Create a new password before continuing.
                </p>

                <form onSubmit={submit} className="mt-7 space-y-5">
                  <PasswordField
                    label="New Password"
                    value={form.password}
                    onChange={(event) => {
                      setSubmitted(false);
                      setForm((current) => ({ ...current, password: event.target.value }));
                    }}
                    visible={showPassword}
                    onToggleVisibility={() => setShowPassword((current) => !current)}
                    invalid={submitted && !meetsRequirements}
                  />

                  <div className="grid grid-cols-1 gap-2 rounded-xl bg-[#f5f0e9] p-4 sm:grid-cols-2">
                    {ruleResults.map(([label, passed]) => (
                      <p
                        key={label}
                        className={`flex items-center gap-2 text-xs ${passed ? "font-semibold text-emerald-700" : "text-[#78716c]"}`}
                      >
                        <span
                          className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${passed ? "border-emerald-600 bg-emerald-600 text-white" : "border-[#a8a29e]"}`}
                        >
                          {passed && <Check className="h-3 w-3" />}
                        </span>
                        {label}
                      </p>
                    ))}
                  </div>

                  <PasswordField
                    label="Confirm New Password"
                    value={form.confirmPassword}
                    onChange={(event) => {
                      setSubmitted(false);
                      setForm((current) => ({
                        ...current,
                        confirmPassword: event.target.value,
                      }));
                    }}
                    visible={showConfirmation}
                    onToggleVisibility={() =>
                      setShowConfirmation((current) => !current)
                    }
                    invalid={submitted && !passwordsMatch}
                  />

                  {submitted && !form.confirmPassword && (
                    <p className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-semibold text-[#b91c1c]">
                      Confirm your new password.
                    </p>
                  )}
                  {submitted && form.confirmPassword && !passwordsMatch && (
                    <p className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-semibold text-[#b91c1c]">
                      The passwords do not match.
                    </p>
                  )}
                  {submitted && !meetsRequirements && (
                    <p className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-semibold text-[#b91c1c]">
                      Your new password must meet all requirements.
                    </p>
                  )}
                  {saveError && (
                    <p className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-semibold text-[#b91c1c]">
                      {saveError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-xl bg-school-red px-5 py-4 text-base font-semibold text-white shadow-lg shadow-school-red/20 transition hover:-translate-y-0.5 hover:bg-school-red-dark"
                  >
                    {saving ? "Saving password..." : "Change Password"}
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

export default ChangePasswordPage;
