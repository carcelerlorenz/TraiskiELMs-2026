import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Lock, LockOpen } from "lucide-react";
import API from "../../utils/api";
import { messages } from "../../utils/messages";
import { AdminModal, adminFieldClass, adminPrimaryButton, adminSecondaryButton } from "../../components/admin/AdminUI";
import { BackupCodes, LinkSteps } from "../../components/AuthenticatorSetup";

// System Settings is locked until the Super Admin verifies with their
// password and a code from their authenticator app (the server checks the
// unlock on every settings request: utils/settingsLock.js). It stays unlocked
// while the page is used and locks after 5 idle minutes, on leaving the page,
// or on logging out. Without an authenticator app, the app is linked first.
// children: the settings, shown only while unlocked.
const extendEveryMs = 60 * 1000;
const activityEvents = ["mousemove", "keydown", "click", "scroll", "touchstart"];
const clock = (ms) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

export default function SettingsLockGate({ children }) {
  const [status, setStatus] = useState(null);
  const [until, setUntil] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [asking, setAsking] = useState(false);
  const [form, setForm] = useState({ password: "", code: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [linkedCodes, setLinkedCodes] = useState(null);
  const lastExtend = useRef(0);
  const unlocked = Boolean(until) && until > now;

  // Is it already unlocked (a refresh within the 5 minutes)? If not, ask.
  useEffect(() => {
    API.get("/admin/system/lock")
      .then(async (response) => {
        const data = response.data.data;
        setStatus(data);
        if (data.unlocked) {
          const extended = await API.post("/admin/system/unlock/extend");
          setUntil(new Date(extended.data.data.unlockedUntil).getTime());
        } else {
          setAsking(true);
        }
      })
      .catch(() => setStatus({ unlocked: false, authenticatorLinked: true, minutes: 5 }));
    // Leaving the page locks it again.
    return () => {
      API.post("/admin/system/lock").catch(() => {});
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Use of the page keeps it unlocked (at most one request a minute).
  const extend = useCallback(() => {
    if (!until || Date.now() - lastExtend.current < extendEveryMs) return;
    lastExtend.current = Date.now();
    API.post("/admin/system/unlock/extend")
      .then((response) => setUntil(new Date(response.data.data.unlockedUntil).getTime()))
      .catch(() => setUntil(null));
  }, [until]);
  useEffect(() => {
    if (!unlocked) return undefined;
    activityEvents.forEach((name) => window.addEventListener(name, extend, { passive: true }));
    return () => activityEvents.forEach((name) => window.removeEventListener(name, extend));
  }, [unlocked, extend]);

  const unlock = async (event) => {
    event.preventDefault();
    if (!form.password || !/^\d{6}$/.test(form.code)) {
      setError("Password and 6-digit code are required.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await API.post("/admin/system/unlock", form);
      lastExtend.current = Date.now();
      setUntil(new Date(response.data.data.unlockedUntil).getTime());
      setAsking(false);
      setForm({ password: "", code: "" });
    } catch (problem) {
      const data = problem.response?.data;
      if (data?.code === "LINK_REQUIRED") setStatus((current) => ({ ...current, authenticatorLinked: false }));
      setError(data?.message || messages.connection);
      setForm((current) => ({ ...current, code: "" }));
    } finally {
      setBusy(false);
    }
  };

  const lockNow = () => {
    API.post("/admin/system/lock").catch(() => {});
    setUntil(null);
  };

  const needsApp = status && !status.authenticatorLinked;
  const indicator = (
    <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${unlocked ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-stone-200 bg-white text-stone-700"}`}>
      <span className="flex items-center gap-2 font-semibold" role="status">
        {unlocked ? <LockOpen className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
        {unlocked ? `Unlocked · locks in ${clock(until - now)} without activity` : "Locked"}
      </span>
      {unlocked
        ? <button type="button" onClick={lockNow} className={adminSecondaryButton}>Lock now</button>
        : <button type="button" onClick={() => { setError(""); setAsking(true); }} className={adminPrimaryButton}>Unlock</button>}
    </div>
  );

  return (
    <div className="space-y-5">
      {indicator}
      {unlocked ? children : (
        <section className="grid place-items-center rounded-2xl border border-stone-200 bg-white px-6 py-14 text-center shadow-sm">
          <Lock className="h-10 w-10 text-stone-300" />
          <p className="mt-3 text-lg font-semibold text-stone-900">System Settings locked</p>
          <p className="mt-1 max-w-md text-sm text-stone-500">Verify with your password and a code from your authenticator app to view or change these settings.</p>
        </section>
      )}

      {asking && (
        <AdminModal
          eyebrow="System Settings"
          title={needsApp ? "Link an authenticator app first" : "Verify to unlock System Settings"}
          onClose={() => setAsking(false)}
          footer={needsApp ? null : (
            <>
              <button type="button" onClick={() => setAsking(false)} className={adminSecondaryButton}>Cancel</button>
              <button type="submit" form="settings-unlock" disabled={busy} className={adminPrimaryButton}>{busy ? "Checking..." : "Unlock"}</button>
            </>
          )}
        >
          {needsApp ? (
            linkedCodes ? (
              <div className="space-y-4">
                <BackupCodes codes={linkedCodes} />
                <button type="button" onClick={() => { setLinkedCodes(null); setStatus((current) => ({ ...current, authenticatorLinked: true })); setError(""); }} className={adminPrimaryButton}>
                  I saved my backup codes
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-stone-600">System Settings needs a second check. Link an authenticator app, then unlock with its code.</p>
                <LinkSteps onLinked={setLinkedCodes} extraButtons={<button type="button" onClick={() => setAsking(false)} className={adminSecondaryButton}>Cancel</button>} />
              </div>
            )
          ) : (
            <form id="settings-unlock" onSubmit={unlock} noValidate className="space-y-4">
              <label htmlFor="settings-password" className="block text-sm font-semibold text-stone-700">
                Password
                <span className="relative mt-1.5 block">
                  <input
                    id="settings-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    maxLength={128}
                    autoFocus
                    value={form.password}
                    onChange={(event) => { setForm((current) => ({ ...current, password: event.target.value })); setError(""); }}
                    className={`${adminFieldClass.replace(/\bmt-\S+/g, "")} pr-12`}
                  />
                  <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-school-red hover:bg-red-50">
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </span>
              </label>
              <label htmlFor="settings-code" className="block text-sm font-semibold text-stone-700">
                6-digit authenticator code
                <input
                  id="settings-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={form.code}
                  onChange={(event) => { setForm((current) => ({ ...current, code: event.target.value.replace(/\D/g, "").slice(0, 6) })); setError(""); }}
                  placeholder="••••••"
                  className={`${adminFieldClass} text-center font-mono text-xl tracking-[0.4em]`}
                />
              </label>
              {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{error}</p>}
            </form>
          )}
        </AdminModal>
      )}
    </div>
  );
}
