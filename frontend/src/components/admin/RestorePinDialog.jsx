import { KeyRound, LockKeyhole } from "lucide-react";
import { useEffect, useState } from "react";
import { AdminModal, adminFieldClass, adminPrimaryButton, adminSecondaryButton } from "./AdminUI";
import { adminRequests, apiErrorMessage } from "../../utils/adminApi";

// Restoring something archived asks for the admin's own 6-digit restore PIN,
// like the PIN that unlocks Messenger's encrypted chats (backend
// utils/restorePin.js). The first time, the admin creates it here with their
// password; after that only the PIN is asked. 5 wrong PINs lock restoring for
// 15 minutes. "Forgot your PIN?" makes a new one with the password.
//
// onRestore(pin) does the restore and should throw the request's error; the
// dialog stays open on a wrong PIN and shows why. The page closes it on success.
const pinField = `${adminFieldClass} text-center font-mono text-2xl tracking-[0.5em]`;
const onlyDigits = (value) => value.replace(/\D/g, "").slice(0, 6);

export default function RestorePinDialog({ title, message, onRestore, onCancel }) {
  // "loading" | "enter" | "create" | "locked"
  const [mode, setMode] = useState("loading");
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminRequests.restorePinStatus().then(
      (status) => setMode(status.locked_until ? "locked" : status.set ? "enter" : "create"),
      (problem) => { setMode("enter"); setError(apiErrorMessage(problem)); },
    );
  }, []);

  const restoreWith = async (value) => {
    setBusy(true);
    setError("");
    try {
      await onRestore(value);
    } catch (problem) {
      const code = problem.response?.data?.code;
      if (code === "RESTORE_PIN_NOT_SET") setMode("create");
      if (code === "RESTORE_PIN_LOCKED") setMode("locked");
      setPin("");
      setError(apiErrorMessage(problem, "Failed to restore."));
      setBusy(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (mode === "enter") {
      if (pin.length !== 6) return setError("Enter your 6-digit PIN.");
      return restoreWith(pin);
    }
    if (pin.length !== 6) return setError("The PIN must be exactly 6 digits.");
    if (pin !== again) return setError("The two PINs do not match.");
    if (!password) return setError("Enter your account password.");
    setBusy(true);
    setError("");
    try {
      await adminRequests.setRestorePin(pin, password);
    } catch (problem) {
      setError(apiErrorMessage(problem, "Failed to save the PIN."));
      setBusy(false);
      return;
    }
    // The new PIN restores right away.
    setPassword("");
    setAgain("");
    setMode("enter");
    await restoreWith(pin);
  };

  const creating = mode === "create";
  return (
    <AdminModal
      eyebrow={creating ? "Create your restore PIN" : "Restore PIN required"}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button type="button" onClick={onCancel} className={adminSecondaryButton}>Cancel</button>
          {mode !== "locked" && mode !== "loading" && (
            <button type="submit" form="restore-pin-form" disabled={busy} className={adminPrimaryButton}>
              {busy ? "Restoring..." : creating ? "Save PIN and restore" : "Restore"}
            </button>
          )}
        </>
      }
    >
      <form id="restore-pin-form" onSubmit={submit} noValidate className="space-y-4">
        <p className="text-sm text-stone-600">{message}</p>
        {mode === "loading" && <p className="text-sm text-stone-500">Checking...</p>}
        {mode === "locked" && (
          <p className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
            <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" />
            {error || "Too many wrong PINs. Restoring is locked for 15 minutes."}
          </p>
        )}
        {mode === "enter" && (
          <label className="block text-sm font-semibold text-stone-700">
            Your 6-digit restore PIN
            <input id="restore-pin" type="password" inputMode="numeric" autoComplete="off" autoFocus maxLength={6} value={pin} onChange={(event) => setPin(onlyDigits(event.target.value))} placeholder="••••••" className={pinField} />
          </label>
        )}
        {creating && (
          <>
            <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-stone-700">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-school-red" />
              Make a 6-digit PIN and keep it safe, like a password. It is asked every time something archived is restored.
            </p>
            <label className="block text-sm font-semibold text-stone-700">
              New 6-digit PIN
              <input id="restore-pin-new" type="password" inputMode="numeric" autoComplete="off" autoFocus maxLength={6} value={pin} onChange={(event) => setPin(onlyDigits(event.target.value))} placeholder="••••••" className={pinField} />
            </label>
            <label className="block text-sm font-semibold text-stone-700">
              Type the PIN again
              <input id="restore-pin-again" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={again} onChange={(event) => setAgain(onlyDigits(event.target.value))} placeholder="••••••" className={pinField} />
            </label>
            <label className="block text-sm font-semibold text-stone-700">
              Your account password
              <input id="restore-pin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className={adminFieldClass} />
            </label>
          </>
        )}
        {error && mode !== "locked" && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</p>}
        {(mode === "enter" || mode === "locked") && (
          <button type="button" onClick={() => { setMode("create"); setPin(""); setError(""); }} className="text-sm font-semibold text-school-red hover:underline">
            Forgot your PIN? Make a new one with your password
          </button>
        )}
      </form>
    </AdminModal>
  );
}
