import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import API from "../utils/api";
import { messages } from "../utils/messages";
import loginBackground from "../../PHOTO/optimized/LogInBG.webp";
import schoolLogo from "../../PHOTO/optimized/logo.webp";

// First login (and after the notice changes): the person must agree to the
// Privacy Notice and Terms of Use before the portal opens. The server records
// the date and version (POST /auth/privacy/accept) and allows nothing else
// until then. onDone() continues; onOpenLegal(page) shows the full notice;
// onLogout() goes back to the login page.
export default function PrivacyConsentPage({ account, onDone, onOpenLegal, onLogout }) {
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const student = account?.role === "student";
  // The school's retention settings (GET /auth/privacy), with the defaults.
  const [kept, setKept] = useState({ loginActivityDays: 90, auditLogDays: 365, schoolMailDays: 365, messageExtraSchoolYears: 1 });
  useEffect(() => {
    API.get("/auth/privacy")
      .then((response) => setKept((current) => ({ ...current, ...response.data.data.retention })))
      .catch(() => {});
  }, []);
  const span = (count) => (count % 365 === 0 ? `${count / 365} ${count === 365 ? "year" : "years"}` : `${count} days`);

  const accept = async (event) => {
    event.preventDefault();
    if (!agreed) {
      setError("Agreement is required.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await API.post("/auth/privacy/accept", { agree: true });
      onDone();
    } catch (problem) {
      setError(problem.response?.data?.message || messages.connection);
      setBusy(false);
    }
  };

  const link = (page) => (
    <button type="button" onClick={() => onOpenLegal(page)} className="font-semibold text-[#861f2d] underline-offset-2 hover:underline">
      {page}
    </button>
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
              <h1 className="mt-5 text-4xl font-bold leading-tight xl:text-5xl">Your privacy</h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-white/85">Data Privacy Act of 2012 (Republic Act No. 10173)</p>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-16">
          {/* Fixed light colors like the login page: the dark theme must not change them. */}
          <form onSubmit={accept} noValidate className="w-full max-w-xl rounded-2xl border border-[#e7e5e4] bg-[#ffffff] p-6 shadow-lg sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#861f2d]">Before you continue</p>
            <h1 className="mt-1 text-2xl font-bold text-[#292524]">Privacy Notice and Terms of Use</h1>
            <p className="mt-1 text-sm text-[#57534e]">{account?.account}</p>

            <ul className="mt-5 list-disc space-y-2 pl-5 text-sm leading-6 text-[#44403c]">
              <li>TraiSki keeps your account details, class records, schoolwork, messages and login records (date, device, IP address) to run your classes and keep accounts safe.</li>
              <li>Teachers see only what they need for their classes; contact and guardian details are seen only by school administrators.</li>
              <li>
                Login records are kept {span(kept.loginActivityDays)}, audit records {span(kept.auditLogDays)}, School Mail {span(kept.schoolMailDays)}, and messages for the school year
                plus {kept.messageExtraSchoolYears} {kept.messageExtraSchoolYears === 1 ? "year" : "years"}. Grades and class records are kept as school records.
              </li>
              <li>You may ask the SRTVHS Data Protection Officer to see or correct your information.</li>
            </ul>
            <p className="mt-3 text-sm text-[#57534e]">Read the full {link("Privacy Notice")} and {link("Terms of Use")}.</p>
            {student && (
              <p className="mt-4 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-sm leading-6 text-[#78350f]">
                Your parent or guardian has been informed about how TraiSki uses your information, as provided by the school during enrollment.
              </p>
            )}

            <label className="mt-5 flex items-start gap-3 rounded-xl border border-[#d6d3d1] bg-[#ffffff] px-4 py-3 text-sm text-[#292524]">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(event) => {
                  setAgreed(event.target.checked);
                  setError("");
                }}
                className="login-check mt-0.5"
              />
              <span className="font-semibold">I have read and agree to the Privacy Notice and Terms of Use.</span>
            </label>
            {error && <p role="alert" className="mt-3 rounded-xl bg-[#fef2f2] px-3 py-2 text-sm font-semibold text-[#b91c1c]">{error}</p>}

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={onLogout} className="rounded-xl border border-[#a8a29e] bg-[#ffffff] px-4 py-2.5 text-sm font-semibold text-[#292524] hover:bg-[#f5f5f4]">Log out</button>
              <button type="submit" disabled={busy} className="rounded-xl bg-school-red px-5 py-2.5 text-sm font-semibold text-[#ffffff] hover:bg-school-red-dark disabled:opacity-60">
                {busy ? "Saving..." : "Continue"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
