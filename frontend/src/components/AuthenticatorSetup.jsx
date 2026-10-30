import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Copy, Download, ShieldCheck, Smartphone } from "lucide-react";
import API from "../utils/api";
import { formatSchoolDate } from "../utils/dateTime";
import { copyText } from "../utils/accountHelpers";
import { AdminModal, adminFieldClass, adminPrimaryButton, adminSecondaryButton } from "./admin/AdminUI";

const errorText = (error, fallback) => error.response?.data?.message || fallback;

// Linking an authenticator app (Google Authenticator, Microsoft Authenticator
// or Authy): scan the QR code (or type the setup key), confirm with one code,
// then save the 8 one-time backup codes. Used at login (LinkAuthenticatorPage)
// and in My Profile (below).

// Colors: "portal" follows the light/dark theme (My Profile); "login" stays
// light like the login page (the theme's dark text colors must not apply on
// its white card).
const tones = {
  portal: {
    heading: "text-stone-900",
    text: "text-stone-700",
    muted: "text-stone-500",
    panel: "bg-stone-50",
    field: adminFieldClass,
    primary: adminPrimaryButton,
    secondary: adminSecondaryButton,
    link: "text-school-red",
    codes: "border-stone-200 bg-stone-50 text-stone-800",
  },
  login: {
    heading: "text-[#292524]",
    text: "text-[#44403c]",
    muted: "text-[#57534e]",
    panel: "bg-[#f5f5f4]",
    field: "mt-2 w-full rounded-xl border border-[#d6d3d1] bg-[#ffffff] px-3 py-2.5 text-[#292524] outline-none placeholder:text-[#78716c] focus:border-school-red focus:ring-2 focus:ring-school-red/10",
    primary: "rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-[#ffffff] hover:bg-school-red-dark disabled:cursor-not-allowed disabled:opacity-60",
    secondary: "rounded-xl border border-[#a8a29e] bg-[#ffffff] px-4 py-2.5 text-sm font-semibold text-[#292524] hover:bg-[#f5f5f4]",
    link: "text-[#861f2d]",
    codes: "border-[#d6d3d1] bg-[#f5f5f4] text-[#292524]",
  },
};

// Phones and tablets: the app is on this device, so the QR code cannot be scanned.
const onTouchDevice = () => typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;

// Steps 1-3: the QR code (or the setup key behind "Can't scan?"), then the
// first code. onLinked(backupCodes) after the server accepts the code.
// afterCode: shown under the code field (the login's "Use another method").
// onLinked(backupCodes, answer): the codes to show, and, during a login,
// the server's answer saying which step follows.
export function LinkSteps({ onLinked, submitLabel = "Link app", extraButtons = null, tone = "portal", afterCode = null }) {
  const look = tones[tone];
  const [setup, setSetup] = useState(null);
  const [qr, setQr] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  useEffect(() => {
    let active = true;
    API.post("/auth/authenticator/setup")
      .then(async (response) => {
        const data = response.data.data;
        const image = await QRCode.toDataURL(data.url, { width: 220, margin: 1, color: { dark: "#292524", light: "#ffffff" } });
        if (!active) return;
        setSetup(data);
        setQr(image);
      })
      .catch((problem) => active && setError(errorText(problem, "Setup failed.")));
    return () => {
      active = false;
    };
  }, []);

  const confirm = async (value) => {
    if (busyRef.current) return;
    if (value.length !== 6) return setError("Code is required.");
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await API.post("/auth/authenticator/confirm", { code: value });
      // During a login the answer also says what follows (a step, or the portal).
      onLinked(response.data.data?.backup_codes ?? [], response.data?.data ?? null);
    } catch (problem) {
      setError(errorText(problem, "Failed to link the app."));
      setCode("");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  // Typing or pasting: digits only; 6 digits submit at once.
  const changeCode = (raw) => {
    const value = raw.replace(/\D/g, "").slice(0, 6);
    setCode(value);
    setError("");
    if (value.length === 6 && setup) confirm(value);
  };

  return (
    <form onSubmit={(event) => { event.preventDefault(); confirm(code); }} className={`space-y-5 text-sm ${look.text}`}>
      <ol className="space-y-5">
        <li>
          <b className={look.heading}>1. Install an authenticator app</b> (free): Google Authenticator, Microsoft Authenticator or Authy.
        </li>
        <li>
          <b className={look.heading}>2. Scan this QR code</b> in the app (tap + or &quot;Add account&quot;).
          <div className={`mt-3 flex flex-col items-center gap-3 rounded-xl p-4 sm:flex-row ${look.panel}`}>
            <div className="grid h-[220px] w-[220px] shrink-0 place-items-center rounded-lg bg-[#ffffff]">
              {qr ? <img src={qr} alt="QR code for your authenticator app" className="h-[220px] w-[220px]" /> : <span className="text-xs text-[#78716c]">Loading...</span>}
            </div>
            {setup && (
              <div className="flex min-w-0 flex-col items-center gap-2 sm:items-start">
                {/* On a phone the app is on the same screen: open it with the account ready to add. */}
                {onTouchDevice() && (
                  <a href={setup.url} className={look.primary}>Open in authenticator app</a>
                )}
                {showKey ? (
                  <div className={`text-xs leading-5 ${look.muted}`}>
                    Account: <b className={look.heading}>TraiSki: {setup.account}</b>
                    <span className={`mt-1 block break-all font-mono text-sm font-bold tracking-wider ${look.heading}`}>{setup.secret.match(/.{1,4}/g).join(" ")}</span>
                    <button type="button" onClick={async () => setCopied(await copyText(setup.secret))} className={`mt-2 ${look.secondary}`}>
                      <span className="flex items-center gap-2"><Copy className="h-4 w-4" />{copied ? "Copied" : "Copy key"}</span>
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setShowKey(true)} className={`text-xs font-semibold underline-offset-2 hover:underline ${look.link}`}>
                    Can&apos;t scan?
                  </button>
                )}
              </div>
            )}
          </div>
        </li>
        <li>
          <label htmlFor="link-code" className="block">
            <b className={look.heading}>3. Enter the 6-digit code</b> shown in the app.
            <input
              id="link-code"
              maxLength={6}
              value={code}
              onChange={(event) => changeCode(event.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6-digit code"
              className={`${look.field} text-center font-mono text-xl tracking-[0.3em]`}
            />
          </label>
          {afterCode}
        </li>
      </ol>
      {error && <p role="alert" className="rounded-xl bg-[#fef2f2] px-3 py-2.5 text-sm font-semibold text-[#b91c1c]">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {extraButtons}
        <button type="submit" disabled={busy || !setup} className={look.primary}>{busy ? "Checking..." : submitLabel}</button>
      </div>
    </form>
  );
}

// The backup codes, shown once, with Copy and Download.
export function BackupCodes({ codes, username = "", tone = "portal" }) {
  const look = tones[tone];
  const [copied, setCopied] = useState(false);
  const text = codes.join("\n");
  const download = () => {
    const blob = new Blob([`TraiSki backup codes${username ? ` for ${username}` : ""}\nEach code works once.\n\n${text}\n`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "traiski-backup-codes.txt";
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-3">
      <p className={`text-sm ${look.text}`}>Save these backup codes. Each works once if you lose your phone. They will not be shown again.</p>
      <ul className={`grid grid-cols-2 gap-2 rounded-xl border p-3 font-mono text-sm font-bold tracking-wider ${look.codes}`} aria-label="Backup codes">
        {codes.map((code) => <li key={code}>{code}</li>)}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={async () => setCopied(await copyText(text))} className={look.secondary}>
          <span className="flex items-center gap-2"><Copy className="h-4 w-4" />{copied ? "Copied" : "Copy"}</span>
        </button>
        <button type="button" onClick={download} className={look.secondary}>
          <span className="flex items-center gap-2"><Download className="h-4 w-4" />Download</span>
        </button>
      </div>
    </div>
  );
}

// "Authenticator app" in My Profile: link, link a new app, new backup codes, remove.
// optional: for admins and the Super Admin, who log in with the password
// alone; onClose: a Close button (the header menu's dialog).
export default function AuthenticatorSetup({ optional = false, onClose = null }) {
  const [status, setStatus] = useState(null);
  const [linking, setLinking] = useState(false);
  const [newCodes, setNewCodes] = useState(null);
  const [asking, setAsking] = useState(null); // "remove" | "codes"
  const [notice, setNotice] = useState("");
  // The login code method used first (students and teachers): { choices, preferred }.
  const [loginMethod, setLoginMethod] = useState(null);
  const [methodError, setMethodError] = useState("");
  const [savingMethod, setSavingMethod] = useState(false);

  const load = () => {
    API.get("/auth/authenticator")
      .then((response) => setStatus(response.data.data))
      .catch(() => setStatus({ enabled: false, unavailable: true }));
    if (!optional) {
      API.get("/auth/login-method")
        .then((response) => setLoginMethod(response.data.data))
        .catch(() => setLoginMethod(null));
    }
  };

  const chooseMethod = async (method) => {
    setSavingMethod(true);
    setMethodError("");
    setNotice("");
    try {
      const response = await API.post("/auth/login-method", { method });
      setLoginMethod(response.data.data);
      setNotice(response.data.message);
    } catch (error) {
      setMethodError(error.response?.data?.message || "Unable to save.");
    } finally {
      setSavingMethod(false);
    }
  };
  // Only with a real choice: one method needs no setting.
  const methodPicker = loginMethod && loginMethod.choices.length > 1 && (
    <fieldset className="mt-5 border-t border-stone-100 pt-4">
      <legend className="pt-4 text-sm font-semibold text-stone-900">Preferred login code</legend>
      <p className="mt-1 text-xs text-stone-500">Used first at login. &quot;Use another method&quot; still lists the others.</p>
      <div className="mt-3 space-y-2">
        {loginMethod.choices.map(({ method, label, detail }) => (
          // Plain classes (not has-[:checked]) so the dark theme recolors the chosen one.
          <label key={method} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm ${loginMethod.current === method ? "border-school-red bg-red-50" : "border-stone-200"}`}>
            <input
              type="radio"
              name="preferred-login-method"
              value={method}
              checked={loginMethod.current === method}
              disabled={savingMethod}
              onChange={() => chooseMethod(method)}
              className="h-4 w-4 accent-school-red"
            />
            <span className="min-w-0">
              <b className="block font-semibold text-stone-800">{label}</b>
              {detail && <span className="block break-words text-xs text-stone-500">{detail}</span>}
            </span>
          </label>
        ))}
      </div>
      {methodError && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{methodError}</p>}
    </fieldset>
  );

  useEffect(() => {
    load();
    // Loads once; load() runs again after each change on this card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
              ? `Linked${status.enabled_at ? ` since ${formatSchoolDate(new Date(status.enabled_at), { month: "short", day: "numeric", year: "numeric" })}` : ""}. Backup codes left: ${status.backup_codes_left}.`
              : "Not linked."}
          </p>
          {optional && status && !status.unavailable && (
            <p className="mt-1 text-xs text-stone-500">{status.required ? "Required: login asks for a code from this app." : "Optional. Not required at login."}</p>
          )}
        </div>
      </div>
      {notice && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">{notice}</p>}
      {status && !status.unavailable && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => { setNotice(""); setLinking(true); }} className={adminPrimaryButton}>{status.enabled ? "Link a new app" : "Set up"}</button>
          {status.enabled && <button type="button" onClick={() => setAsking("codes")} className={adminSecondaryButton}>New backup codes</button>}
          {status.enabled && <button type="button" onClick={() => setAsking("remove")} className={adminSecondaryButton}>Remove app</button>}
          {onClose && <button type="button" onClick={onClose} className={adminSecondaryButton}>Close</button>}
        </div>
      )}
      {methodPicker}
      {linking && (
        <AdminModal eyebrow="Login security" title={status?.enabled ? "Link a new authenticator app" : "Set up an authenticator app"} onClose={() => setLinking(false)}>
          <LinkSteps
            extraButtons={<button type="button" onClick={() => setLinking(false)} className={adminSecondaryButton}>Cancel</button>}
            onLinked={(codes) => {
              setLinking(false);
              setNewCodes(codes);
              setNotice("Authenticator app linked.");
              load();
            }}
          />
        </AdminModal>
      )}
      {newCodes && (
        <AdminModal
          eyebrow="Login security"
          title="Backup codes"
          onClose={() => setNewCodes(null)}
          footer={<button type="button" onClick={() => setNewCodes(null)} className={adminPrimaryButton}>I saved my backup codes</button>}
        >
          <BackupCodes codes={newCodes} />
        </AdminModal>
      )}
      {asking && (
        <PasswordDialog
          action={asking}
          onClose={() => setAsking(null)}
          onDone={(data) => {
            setAsking(null);
            if (asking === "codes") setNewCodes(data.backup_codes);
            else setNotice("Authenticator app removed.");
            load();
          }}
        />
      )}
    </article>
  );
}

// Remove the app, or make new backup codes: both ask for the password.
function PasswordDialog({ action, onClose, onDone }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const removing = action === "remove";

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await API.post(removing ? "/auth/authenticator/remove" : "/auth/authenticator/backup-codes", { password });
      onDone(response.data.data ?? {});
    } catch (problem) {
      setError(errorText(problem, removing ? "Failed to remove the app." : "Failed to create backup codes."));
      setBusy(false);
    }
  };

  return (
    <AdminModal
      eyebrow="Login security"
      title={removing ? "Remove the authenticator app?" : "Make new backup codes?"}
      onClose={onClose}
      footer={<><button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button><button type="button" onClick={submit} disabled={busy || !password} className={adminPrimaryButton}>{busy ? "Saving..." : removing ? "Remove app" : "Make new codes"}</button></>}
    >
      <p className="text-sm text-stone-600">{removing ? "The app and its backup codes will stop working." : "Your old backup codes will stop working."}</p>
      <label className="mt-4 block text-sm font-semibold text-stone-700">
        Password
        <input maxLength={128} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className={adminFieldClass} />
      </label>
      {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{error}</p>}
    </AdminModal>
  );
}
