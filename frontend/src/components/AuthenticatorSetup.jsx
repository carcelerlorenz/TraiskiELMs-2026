import { useEffect, useState } from "react";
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

// Steps 1-3: the QR code, the setup key and the first code.
// onLinked(backupCodes) after the server accepts the code.
export function LinkSteps({ onLinked, submitLabel = "Link app", extraButtons = null }) {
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
      .catch((problem) => active && setError(errorText(problem, "Setup failed.")));
    return () => {
      active = false;
    };
  }, []);

  const confirm = async (event) => {
    event.preventDefault();
    if (code.length !== 6) return setError("Code is required.");
    setBusy(true);
    setError("");
    try {
      const response = await API.post("/auth/authenticator/confirm", { code });
      onLinked(response.data.data?.backup_codes ?? []);
    } catch (problem) {
      setError(errorText(problem, "Failed to link the app."));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={confirm} className="space-y-5 text-sm text-stone-700">
      <ol className="space-y-5">
        <li>
          <b className="text-stone-900">1. Install an authenticator app</b> (free): Google Authenticator, Microsoft Authenticator or Authy.
        </li>
        <li>
          <b className="text-stone-900">2. Scan this QR code</b> in the app (tap + or &quot;Add account&quot;).
          <div className="mt-3 flex flex-col items-center gap-3 rounded-xl bg-stone-50 p-4 sm:flex-row">
            <div className="grid h-[220px] w-[220px] shrink-0 place-items-center rounded-lg bg-[#ffffff]">
              {qr ? <img src={qr} alt="QR code for your authenticator app" className="h-[220px] w-[220px]" /> : <span className="text-xs text-stone-400">Loading...</span>}
            </div>
            {key && (
              <p className="text-xs leading-5 text-stone-500">
                Setup key (if you cannot scan):
                <span className="mt-1 block break-all font-mono text-sm font-bold tracking-wider text-stone-800">{key.match(/.{1,4}/g).join(" ")}</span>
              </p>
            )}
          </div>
        </li>
        <li>
          <label htmlFor="link-code" className="block">
            <b className="text-stone-900">3. Enter the 6-digit code</b> shown in the app.
            <input
              id="link-code"
              maxLength={6}
              value={code}
              onChange={(event) => { setCode(event.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="••••••"
              className={`${adminFieldClass} text-center font-mono text-xl tracking-[0.5em]`}
            />
          </label>
        </li>
      </ol>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {extraButtons}
        <button type="submit" disabled={busy || !key} className={adminPrimaryButton}>{busy ? "Checking..." : submitLabel}</button>
      </div>
    </form>
  );
}

// The backup codes, shown once, with Copy and Download.
export function BackupCodes({ codes, username = "" }) {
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
      <p className="text-sm text-stone-600">Save these backup codes. Each works once if you lose your phone. They will not be shown again.</p>
      <ul className="grid grid-cols-2 gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3 font-mono text-sm font-bold tracking-wider text-stone-800" aria-label="Backup codes">
        {codes.map((code) => <li key={code}>{code}</li>)}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={async () => setCopied(await copyText(text))} className={adminSecondaryButton}>
          <span className="flex items-center gap-2"><Copy className="h-4 w-4" />{copied ? "Copied" : "Copy"}</span>
        </button>
        <button type="button" onClick={download} className={adminSecondaryButton}>
          <span className="flex items-center gap-2"><Download className="h-4 w-4" />Download</span>
        </button>
      </div>
    </div>
  );
}

// "Authenticator app" in My Profile: link, link a new app, new backup codes, remove.
export default function AuthenticatorSetup() {
  const [status, setStatus] = useState(null);
  const [linking, setLinking] = useState(false);
  const [newCodes, setNewCodes] = useState(null);
  const [asking, setAsking] = useState(null); // "remove" | "codes"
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
              ? `Linked${status.enabled_at ? ` since ${formatSchoolDate(new Date(status.enabled_at), { month: "short", day: "numeric", year: "numeric" })}` : ""}. Backup codes left: ${status.backup_codes_left}.`
              : "Not linked."}
          </p>
        </div>
      </div>
      {notice && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">{notice}</p>}
      {status && !status.unavailable && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => { setNotice(""); setLinking(true); }} className={adminPrimaryButton}>{status.enabled ? "Link a new app" : "Set up"}</button>
          {status.enabled && <button type="button" onClick={() => setAsking("codes")} className={adminSecondaryButton}>New backup codes</button>}
          {status.enabled && <button type="button" onClick={() => setAsking("remove")} className={adminSecondaryButton}>Remove app</button>}
        </div>
      )}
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
