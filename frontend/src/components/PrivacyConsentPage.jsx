import { useCallback, useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import API from "../utils/api";
import { messages } from "../utils/messages";
import { defaultRetention, legalDocuments, retentionBullets } from "../utils/legalDocuments";
import loginBackground from "../../PHOTO/optimized/LogInBG.webp";
import schoolLogo from "../../PHOTO/optimized/logo.webp";

// The two documents a person agrees to, in this order.
const agreedDocuments = ["Privacy Notice", "Terms of Use"];

// First login (and after the notice changes): the person must agree to the
// Privacy Notice and Terms of Use before the portal opens. The full text is
// in a scroll box; the agreement box can be ticked once the end is reached,
// and is then ticked for them (they can untick it). "Continue" records the
// date and version on the server (POST /auth/privacy/accept), which allows
// nothing else until then. onDone() continues; onOpenLegal(page) shows a
// document on its own page; onLogout() goes back to the login page.
export default function PrivacyConsentPage({ account, onDone, onOpenLegal, onLogout }) {
  const [agreed, setAgreed] = useState(false);
  const [readToEnd, setReadToEnd] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const student = account?.role === "student";
  const boxRef = useRef(null);
  // The school's retention settings (GET /auth/privacy), with the defaults.
  const [retention, setRetention] = useState(defaultRetention);
  useEffect(() => {
    API.get("/auth/privacy")
      .then((response) => setRetention((current) => ({ ...current, ...response.data.data.retention })))
      .catch(() => {});
  }, []);

  // The end of the text is reached (or the text fits without scrolling).
  const checkEnd = useCallback(() => {
    const box = boxRef.current;
    if (!box || readToEnd) return;
    if (box.scrollTop + box.clientHeight >= box.scrollHeight - 8) {
      setReadToEnd(true);
      setAgreed(true);
      setError("");
    }
  }, [readToEnd]);
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    const observer = new ResizeObserver(checkEnd);
    observer.observe(box);
    return () => observer.disconnect();
  }, [checkEnd]);

  const accept = async (event) => {
    event.preventDefault();
    if (!agreed) {
      setError(readToEnd ? "Agreement is required." : "Scroll to the end to continue.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      // The answer says which login step follows, or that the portal opens.
      const response = await API.post("/auth/privacy/accept", { agree: true });
      onDone(response.data?.data ?? null);
    } catch (problem) {
      setError(problem.response?.data?.message || messages.connection);
      setBusy(false);
    }
  };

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

            <div
              ref={boxRef}
              onScroll={checkEnd}
              tabIndex={0}
              aria-label="Privacy Notice and Terms of Use"
              className="mt-4 max-h-72 overflow-y-auto rounded-xl border border-[#d6d3d1] bg-[#fafaf9] px-4 py-3 text-sm leading-6 text-[#44403c] outline-none focus:border-[#861f2d]"
            >
              {agreedDocuments.map((key) => (
                <section key={key} className="mb-4">
                  <h2 className="text-base font-bold text-[#292524]">
                    {key}{" "}
                    <button type="button" onClick={() => onOpenLegal(key)} className="text-xs font-semibold text-[#861f2d] hover:underline">
                      Open full page
                    </button>
                  </h2>
                  {legalDocuments[key].sections.map((section) => (
                    <div key={section.title} className="mt-3">
                      <h3 className="font-semibold text-[#292524]">{section.title}</h3>
                      {section.paragraphs?.map((paragraph) => <p key={paragraph} className="mt-1">{paragraph}</p>)}
                      {(section.bullets || section.retention) && (
                        <ul className="mt-1 list-disc space-y-1 pl-5">
                          {(section.retention ? retentionBullets(retention) : section.bullets).map((bullet) => <li key={bullet}>{bullet}</li>)}
                        </ul>
                      )}
                    </div>
                  ))}
                </section>
              ))}
              <p className="border-t border-[#e7e5e4] pt-3 text-xs font-semibold text-[#57534e]">End of the Privacy Notice and Terms of Use.</p>
            </div>

            {student && (
              <p className="mt-4 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-sm leading-6 text-[#78350f]">
                Your parent or guardian has been informed about how TraiSki uses your information, as provided by the school during enrollment.
              </p>
            )}

            {!readToEnd && <p className="mt-4 text-xs font-semibold text-[#57534e]">Scroll to the end to continue.</p>}
            <label className={`mt-2 flex items-start gap-3 rounded-xl border bg-[#ffffff] px-4 py-3 text-sm text-[#292524] ${readToEnd ? "border-[#d6d3d1]" : "border-[#e7e5e4] opacity-60"}`}>
              <input
                type="checkbox"
                checked={agreed}
                disabled={!readToEnd}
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
