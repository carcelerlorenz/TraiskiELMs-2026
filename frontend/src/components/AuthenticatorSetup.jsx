import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { ShieldCheck, Smartphone } from "lucide-react";
import API from "../utils/api";
import { formatSchoolDate } from "../utils/dateTime";
import { AdminModal, adminFieldClass, adminPrimaryButton, adminSecondaryButton } from "./admin/AdminUI";

const errorText = (error, fallback) => error.response?.data?.message || fallback;

// "Authenticator app" in the profile: link Google or Microsoft Authenticator
// once, then "Can't access your account?" can verify with its code (no load
// or signal needed) instead of a text message.
export default function AuthenticatorSetup() {
  const [status, setStatus] = useState(null);
  const [setup, setSetup] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [notice, setNotice] = useState("");

  const load = () =>
    API.get("/auth/authenticator")
      .then((response) => setStatus(response.data.data))
      .catch(() => setStatus({ enabled: false, unavailable: true }));

  useEffect(() => {
    load();
  }, []);

  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Login security</p>
      <div className="mt-3 flex items-start gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${status?.enabled ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-school-red"}`}>
          {status?.enabled ? <ShieldCheck className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}
        </span>
        <div className="min-w-0">
          <h2 className="font-semibold text-stone-900">Authenticator app</h2>
          <p className="mt-1 text-sm leading-6 text-stone-600">
            {status?.enabled
              ? `Linked${status.enabled_at ? ` since ${formatSchoolDate(new Date(status.enabled_at), { month: "short", day: "numeric", year: "numeric" })}` : ""}. If you forget your password, you can get back in with the code from your app.`
              : "Link Google Authenticator or Microsoft Authenticator. If you forget your password, the app's code gets you back in, even without mobile load or signal."}
          </p>
        </div>
      </div>
      {notice && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">{notice}</p>}
      {status && !status.unavailable && (
        <div className="mt-4">
          {status.enabled ? (
            <button type="button" onClick={() => setRemoving(true)} className={adminSecondaryButton}>Remove app</button>
          ) : (
            <button type="button" onClick={() => setSetup({})} className={adminPrimaryButton}>Set up</button>
          )}
        </div>
      )}
      {setup && (
        <SetupDialog
          onClose={() => setSetup(null)}
          onLinked={() => {
            setSetup(null);
            setNotice("Your authenticator app is linked.");
            load();
          }}
        />
      )}
      {removing && (
        <RemoveDialog
          onClose={() => setRemoving(false)}
          onRemoved={() => {
            setRemoving(false);
            setNotice("Your authenticator app was removed.");
            load();
          }}
        />
      )}
    </article>
  );
}

function SetupDialog({ onClose, onLinked }) {
  const [key, setKey] = useState(null);
  const [qr, setQr] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    API.post("/auth/authenticator/setup")
      .then(async (response) => {
        const data = response.data.data;
        const image = await QRCode.toDataURL(data.url, { width: 220, margin: 1, color: { dark: "#292524", light: "#ffffff" } });
        if (!active) return;
        setKey(data.secret);
        setQr(image);
      })
      .catch((problem) => active && setError(errorText(problem, "Could not start the setup. Please try again.")));
    return () => {
      active = false;
    };
  }, []);

  const confirm = async () => {
    if (code.length !== 6) return setError("Type the 6-digit code your app shows.");
    setBusy(true);
    setError("");
    try {
      await API.post("/auth/authenticator/confirm", { code });
      onLinked();
    } catch (problem) {
      setError(errorText(problem, "Could not link the app."));
      setBusy(false);
    }
  };

  return (
    <AdminModal
      eyebrow="Login security"
      title="Set up an authenticator app"
      onClose={onClose}
      footer={<><button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button><button type="button" onClick={confirm} disabled={busy || !key} className={adminPrimaryButton}>{busy ? "Checking..." : "Link app"}</button></>}
    >
      <ol className="space-y-5 text-sm text-stone-700">
        <li>
          <b className="text-stone-900">1. Get the app.</b> Install <b>Google Authenticator</b> or <b>Microsoft Authenticator</b> from the Play Store or App Store (free).
        </li>
        <li>
          <b className="text-stone-900">2. Scan this code</b> in the app (tap + or "Add account", then "Scan a QR code").
          <div className="mt-3 flex flex-col items-center gap-3 rounded-xl bg-stone-50 p-4 sm:flex-row">
            <div className="grid h-[220px] w-[220px] shrink-0 place-items-center rounded-lg bg-[#ffffff]">
              {qr ? <img src={qr} alt="QR code for your authenticator app" className="h-[220px] w-[220px]" /> : <span className="text-xs text-stone-400">Making the code...</span>}
            </div>
            {key && (
              <p className="text-xs leading-5 text-stone-500">
                Can&apos;t scan? In the app choose &quot;Enter a setup key&quot; and type:
                <span className="mt-1 block break-all font-mono text-sm font-bold tracking-wider text-stone-800">{key.match(/.{1,4}/g).join(" ")}</span>
              </p>
            )}
          </div>
        </li>
        <li>
          <b className="text-stone-900">3. Type the 6-digit code</b> the app now shows for TraiSki.
          <input maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label="Code from the app"
            placeholder="••••••"
            className={`${adminFieldClass} text-center font-mono text-xl tracking-[0.5em]`}
          />
        </li>
      </ol>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{error}</p>}
    </AdminModal>
  );
}

function RemoveDialog({ onClose, onRemoved }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      await API.post("/auth/authenticator/remove", { password });
      onRemoved();
    } catch (problem) {
      setError(errorText(problem, "Could not remove the app."));
      setBusy(false);
    }
  };

  return (
    <AdminModal
      eyebrow="Login security"
      title="Remove the authenticator app?"
      onClose={onClose}
      footer={<><button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button><button type="button" onClick={remove} disabled={busy || !password} className={adminPrimaryButton}>{busy ? "Removing..." : "Remove app"}</button></>}
    >
      <p className="text-sm text-stone-600">You will no longer be able to use the app's code to get back into your account. Type your password to confirm.</p>
      <label className="mt-4 block text-sm font-semibold text-stone-700">
        Password
        <input maxLength={128} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className={adminFieldClass} />
      </label>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{error}</p>}
    </AdminModal>
  );
}
