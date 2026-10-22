import { useState } from "react";
import { Lock, ShieldCheck, Smartphone } from "lucide-react";
import { adminSecondaryButton } from "../../components/admin/AdminUI";
import { formatSchoolDate } from "../../utils/dateTime";

// In the account profile: a lock from 3 wrong passwords (with Unlock) and the
// authenticator app (with Remove, for a lost or replaced phone).
export default function AccountSecurityCard({ user, store }) {
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState(null);
  const locked = user.lockedUntil && new Date(user.lockedUntil) > new Date();

  const run = async (key, action, done) => {
    setBusy(key);
    setMessage(null);
    try {
      await action();
      setMessage({ type: "ok", text: done });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setBusy("");
    }
  };

  return (
    <section className="mt-5 space-y-3 rounded-2xl border border-stone-200 p-4">
      <h3 className="font-semibold text-stone-900">Sign-in security</h3>
      <div className={`flex flex-wrap items-center gap-3 rounded-xl px-3 py-2.5 ${locked ? "bg-amber-50" : "bg-stone-50"}`}>
        <Lock className={`h-5 w-5 shrink-0 ${locked ? "text-amber-700" : "text-stone-400"}`} />
        <p className="min-w-0 flex-1 text-sm text-stone-700">
          {locked
            ? <>Locked after 3 wrong passwords until <b>{formatSchoolDate(new Date(user.lockedUntil), { hour: "numeric", minute: "2-digit" })}</b>. Unlock if the person remembers their password; reset it if they forgot.</>
            : "Not locked. Accounts lock for 5 minutes after 3 wrong passwords."}
        </p>
        {locked && (
          <button type="button" disabled={Boolean(busy)} onClick={() => run("unlock", () => store.actions.unlockUser(user.id), "Account unlocked. They can sign in now.")} className={adminSecondaryButton}>
            {busy === "unlock" ? "Unlocking..." : "Unlock"}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-stone-50 px-3 py-2.5">
        {user.authenticatorLinked ? <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700" /> : <Smartphone className="h-5 w-5 shrink-0 text-stone-400" />}
        <p className="min-w-0 flex-1 text-sm text-stone-700">
          {user.authenticatorLinked ? "Authenticator app linked. Remove it if they lost or changed their phone; they can link the new one from their profile." : "No authenticator app linked."}
        </p>
        {user.authenticatorLinked && (
          <button type="button" disabled={Boolean(busy)} onClick={() => run("app", () => store.actions.removeAuthenticator(user.id), "Authenticator app removed.")} className={adminSecondaryButton}>
            {busy === "app" ? "Removing..." : "Remove app"}
          </button>
        )}
      </div>
      {message && <p className={`text-sm font-semibold ${message.type === "ok" ? "text-emerald-700" : "text-school-red"}`}>{message.text}</p>}
    </section>
  );
}
