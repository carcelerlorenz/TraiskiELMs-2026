import { useState } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import loginBackground from "../../PHOTO/optimized/LogInBG.webp";
import schoolLogo from "../../PHOTO/optimized/logo.webp";
import { BackupCodes, LinkSteps } from "./AuthenticatorSetup";
import FirstLoginSteps from "./FirstLoginSteps";

// After the password (and the first password change), an account without an
// authenticator app links one before the portal opens. It is required on
// every login-code setting (except off): there is no "Set up later" and no
// text or email code in its place, so a new account cannot get in with only
// a mobile number and a new password. Until then the server allows only this
// setup. onDone(answer) moves on to whatever the server says follows this
// step ("Add your Gmail", usually); onLogout() goes back to the login page.
export default function LinkAuthenticatorPage({ account, onDone, onLogout }) {
  const [codes, setCodes] = useState(null);
  // The server's answer to the step, used once the backup codes are saved.
  const [answer, setAnswer] = useState(null);
  // The last screen, once the app is linked and the backup codes are kept.
  // Not shown when a step still follows ("Add your Gmail"): that one ends it.
  const [finished, setFinished] = useState(false);
  const portalName = `${(account?.role ?? "student").toLowerCase() === "teacher" ? "teacher" : "student"} portal`;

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
              <h1 className="mt-5 text-4xl font-bold leading-tight xl:text-5xl">Authenticator app required</h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-white/85">A code from your phone is needed at each login.</p>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-16">
          {/* Fixed light colors like the login page: the dark theme must not change them. */}
          <div className="w-full max-w-xl rounded-2xl border border-[#e7e5e4] bg-[#ffffff] p-6 shadow-lg sm:p-8">
            <FirstLoginSteps current={finished ? "done" : "authenticator"} addGmail={Boolean(account?.willAddGmail)} />
            {finished ? (
              <>
                <span className="mt-6 grid h-14 w-14 place-items-center rounded-full bg-[#ecfdf5] text-[#047857]">
                  <CheckCircle2 className="h-7 w-7" />
                </span>
                <h1 className="mt-5 text-2xl font-bold text-[#292524] sm:text-3xl">Your account is ready</h1>
                <p className="mt-3 text-sm leading-6 text-[#57534e]">
                  Your new password is saved and your authenticator app is linked.
                  You can now continue to your {portalName}.
                </p>
                <button
                  type="button"
                  onClick={() => onDone(answer)}
                  className="mt-6 w-full rounded-xl bg-school-red px-5 py-3.5 text-base font-semibold text-[#ffffff] shadow-lg shadow-school-red/20 hover:bg-school-red-dark"
                >
                  Continue to Portal
                </button>
              </>
            ) : (
            <>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#861f2d]">{codes ? "Step 2 of 2" : "Step 1 of 2"}</p>
            <h1 className="mt-1 text-2xl font-bold text-[#292524]">{codes ? "Backup codes" : "Link an authenticator app"}</h1>
            <p className="mt-1 text-sm text-[#57534e]">{account?.account}</p>
            <div className="mt-5">
              {codes ? (
                <div className="space-y-5">
                  <BackupCodes codes={codes} username={account?.account} tone="login" />
                  <button type="button" onClick={() => (answer?.pending ? onDone(answer) : setFinished(true))} className="w-full rounded-xl bg-school-red px-4 py-3 text-sm font-semibold text-[#ffffff] hover:bg-school-red-dark">I saved my backup codes</button>
                </div>
              ) : (
                <LinkSteps
                  tone="login"
                  submitLabel="Link app"
                  extraButtons={<button type="button" onClick={onLogout} className="rounded-xl border border-[#a8a29e] bg-[#ffffff] px-4 py-2.5 text-sm font-semibold text-[#292524] hover:bg-[#f5f5f4]">Log out</button>}
                  onLinked={(backupCodes, stepAnswer) => {
                    setAnswer(stepAnswer);
                    setCodes(backupCodes);
                  }}
                />
              )}
            </div>
            </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
