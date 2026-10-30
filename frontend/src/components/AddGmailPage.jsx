import { useEffect, useState } from "react";
import { AtSign, CheckCircle2 } from "lucide-react";
import API from "../utils/api";
import { messages } from "../utils/messages";
import loginBackground from "../../PHOTO/optimized/LogInBG.webp";
import schoolLogo from "../../PHOTO/optimized/logo.webp";
import FirstLoginSteps from "./FirstLoginSteps";

// "Add your Gmail", after the authenticator app is linked: the person types
// their own Gmail, a code goes to it, and the right code saves it. Login codes
// can then go there from "Use another method" ("Send to your registered
// email"), for a day the phone with the app is not at hand. The server asks
// for this step only when the account has the app and no Gmail yet.
// "Set up later" skips it: later logins do not ask again and the Gmail is
// added in My Profile instead (components/ProfileGmail.jsx).
// onDone(answer) moves on to whatever the server says follows (the portal,
// usually); onLogout() goes back to the login page.
export default function AddGmailPage({ account, onDone, onLogout }) {
  const [gmail, setGmail] = useState("");
  // The code sent: { challenge, gmail, sent_to }.
  const [sent, setSent] = useState(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  // The server's answer once the Gmail is saved, used by "Continue to Portal".
  const [answer, setAnswer] = useState(null);
  const [waitUntil, setWaitUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const secondsLeft = Math.max(0, Math.ceil((waitUntil - now) / 1000));
  const portalName = `${(account?.role ?? "student").toLowerCase() === "teacher" ? "teacher" : "student"} portal`;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const request = async (path, body) => {
    setBusy(true);
    setError("");
    try {
      return (await API.post(path, body)).data;
    } catch (problem) {
      const data = problem.response?.data;
      if (data?.code === "CHALLENGE_EXPIRED") setSent(null);
      setError(data?.message || messages.connection);
      return null;
    } finally {
      setBusy(false);
    }
  };

  const sendCode = async (event) => {
    event?.preventDefault();
    const address = (sent?.gmail ?? gmail).trim().toLowerCase();
    if (!/^[^\s@]+@gmail\.com$/.test(address)) {
      setError("Enter a Gmail address that ends in @gmail.com.");
      return;
    }
    const reply = await request("/auth/gmail/send", { gmail: address, challenge: sent?.challenge });
    if (!reply) return;
    setSent({ challenge: reply.data.challenge, gmail: address, sent_to: reply.data.sent_to });
    setCode("");
    setInfo(reply.message);
    setWaitUntil(Date.now() + (reply.data.resend_after ?? 60) * 1000);
  };

  const verify = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Code is required.");
      return;
    }
    const reply = await request("/auth/gmail/verify", { challenge: sent.challenge, code });
    if (!reply) return;
    // Another step still open goes straight on; otherwise the account is ready.
    if (reply.data?.pending) onDone(reply.data);
    else setAnswer(reply.data ?? {});
  };

  // The login goes on without a Gmail; the server answers like a confirmed one.
  const setUpLater = async () => {
    const reply = await request("/auth/gmail/later");
    if (reply) onDone(reply.data ?? {});
  };

  const field = "mt-2 w-full rounded-xl border border-[#d6d3d1] bg-[#ffffff] px-4 py-3 text-[#292524] outline-none focus:border-[#861f2d]";
  const primary = "w-full rounded-xl bg-school-red px-4 py-3 text-sm font-semibold text-[#ffffff] hover:bg-school-red-dark disabled:opacity-60";
  const link = "font-semibold text-[#861f2d] hover:underline disabled:text-[#a8a29e] disabled:no-underline";
  const alert = error && <p role="alert" className="rounded-xl bg-[#fef2f2] px-3 py-2 text-sm font-semibold text-[#b91c1c]">{error}</p>;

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
              <AtSign className="h-10 w-10 text-amber-200" />
              <h1 className="mt-5 text-4xl font-bold leading-tight xl:text-5xl">Add your Gmail</h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-white/85">A second way to get your login code when your phone is not with you.</p>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-16">
          {/* Fixed light colors like the login page: the dark theme must not change them. */}
          <div className="w-full max-w-xl rounded-2xl border border-[#e7e5e4] bg-[#ffffff] p-6 shadow-lg sm:p-8">
            <FirstLoginSteps current={answer ? "done" : "gmail"} />
            {answer ? (
              <>
                <span className="mt-6 grid h-14 w-14 place-items-center rounded-full bg-[#ecfdf5] text-[#047857]">
                  <CheckCircle2 className="h-7 w-7" />
                </span>
                <h1 className="mt-5 text-2xl font-bold text-[#292524] sm:text-3xl">Your account is ready</h1>
                <p className="mt-3 text-sm leading-6 text-[#57534e]">
                  Your Gmail is saved. If your authenticator app is not at hand, choose <b>Use another method</b> at login and
                  the code is sent to your registered email. You can now continue to your {portalName}.
                </p>
                <button type="button" onClick={() => onDone(answer)} className="mt-6 w-full rounded-xl bg-school-red px-5 py-3.5 text-base font-semibold text-[#ffffff] shadow-lg shadow-school-red/20 hover:bg-school-red-dark">
                  Continue to Portal
                </button>
              </>
            ) : (
              <>
                <h1 className="mt-4 text-2xl font-bold text-[#292524]">Insert your Gmail for authentication</h1>
                <p className="mt-1 text-sm text-[#57534e]">{account?.account}</p>
                <div className="mt-5">
                  {sent ? (
                    <form onSubmit={verify} noValidate className="space-y-4">
                      <p className="break-words text-sm text-[#57534e]">Code sent to <b className="text-[#292524]">{sent.sent_to}</b>. Expires in 5 minutes. Check Spam if it is not in your inbox.</p>
                      <label htmlFor="gmail-code" className="block text-sm font-semibold text-[#292524]">
                        6-digit code
                        <input
                          id="gmail-code"
                          autoFocus
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          value={code}
                          onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                          placeholder="••••••"
                          className={`${field} text-center font-mono text-2xl tracking-[0.5em]`}
                        />
                      </label>
                      {info && !error && <p className="text-sm font-semibold text-[#166534]">{info}</p>}
                      {alert}
                      <button type="submit" disabled={busy} className={primary}>{busy ? "Checking..." : "Confirm Gmail"}</button>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <button type="button" onClick={() => sendCode()} disabled={busy || secondsLeft > 0} className={link}>
                          {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : "Resend code"}
                        </button>
                        <button type="button" onClick={() => { setGmail(sent.gmail); setSent(null); setError(""); setInfo(""); }} className={link}>
                          Use a different Gmail
                        </button>
                      </div>
                    </form>
                  ) : (
                    <form onSubmit={sendCode} noValidate className="space-y-4">
                      <p className="text-sm leading-6 text-[#57534e]">
                        We send a 6-digit code to this Gmail to check that it is yours. Once it is confirmed, login codes can be sent
                        there when your authenticator app is not at hand.
                      </p>
                      <label htmlFor="gmail-address" className="block text-sm font-semibold text-[#292524]">
                        Your Gmail
                        <input
                          id="gmail-address"
                          type="email"
                          autoFocus
                          autoComplete="email"
                          maxLength={150}
                          value={gmail}
                          onChange={(event) => setGmail(event.target.value.replace(/\s/g, ""))}
                          placeholder="e.g. juan.delacruz@gmail.com"
                          className={field}
                        />
                      </label>
                      {alert}
                      <button type="submit" disabled={busy} className={primary}>{busy ? "Sending..." : "Send code"}</button>
                    </form>
                  )}
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#f5f5f4] pt-4 text-sm">
                  <span className="min-w-0">
                    <button type="button" onClick={setUpLater} disabled={busy} className={link}>Set up later</button>
                    <span className="block text-xs text-[#78716c]">You can add it anytime in My Profile.</span>
                  </span>
                  <button type="button" onClick={onLogout} className="rounded-xl border border-[#a8a29e] bg-[#ffffff] px-4 py-2.5 text-sm font-semibold text-[#292524] hover:bg-[#f5f5f4]">Log out</button>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
