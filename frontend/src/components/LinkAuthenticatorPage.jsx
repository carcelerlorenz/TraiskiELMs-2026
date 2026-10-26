import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import loginBackground from "../../PHOTO/optimized/LogInBG.webp";
import schoolLogo from "../../PHOTO/optimized/logo.webp";
import { BackupCodes, LinkSteps } from "./AuthenticatorSetup";

// After the password (and the first password change), an account without an
// authenticator app links one before the portal opens (OTP_CHANNEL=
// authenticator). Until then the server allows only this setup.
// onDone() opens the portal; onLogout() goes back to the login page.
export default function LinkAuthenticatorPage({ account, onDone, onLogout }) {
  const [codes, setCodes] = useState(null);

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
            <p className="text-xs font-semibold uppercase tracking-wider text-[#861f2d]">{codes ? "Step 2 of 2" : "Step 1 of 2"}</p>
            <h1 className="mt-1 text-2xl font-bold text-[#292524]">{codes ? "Backup codes" : "Link an authenticator app"}</h1>
            <p className="mt-1 text-sm text-[#57534e]">{account?.account}</p>
            <div className="mt-5">
              {codes ? (
                <div className="space-y-5">
                  <BackupCodes codes={codes} username={account?.account} tone="login" />
                  <button type="button" onClick={onDone} className="w-full rounded-xl bg-school-red px-4 py-3 text-sm font-semibold text-[#ffffff] hover:bg-school-red-dark">I saved my backup codes</button>
                </div>
              ) : (
                <LinkSteps
                  tone="login"
                  submitLabel="Link app"
                  extraButtons={<button type="button" onClick={onLogout} className="rounded-xl border border-[#a8a29e] bg-[#ffffff] px-4 py-2.5 text-sm font-semibold text-[#292524] hover:bg-[#f5f5f4]">Log out</button>}
                  onLinked={setCodes}
                />
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
