import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import API from "../utils/api";
import { messages } from "../utils/messages";
import { AdminModal, adminFieldClass, adminPrimaryButton, adminSecondaryButton } from "./admin/AdminUI";

// The person's own inbox (e.g. Gmail) for login codes and "Can't access your
// account?". It is saved only after the 6-digit code sent to it is entered
// (backend/src/controllers/personalEmail.controller.js).

const errorText = (error) => error.response?.data?.message || messages.connection;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// The pop-up. firstLogin: shown once after the first login, with Skip
// (the server then does not ask again). onDone(email | null).
export function PersonalEmailDialog({ firstLogin = false, onDone }) {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [waitUntil, setWaitUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const secondsLeft = Math.max(0, Math.ceil((waitUntil - now) / 1000));

  const run = async (request) => {
    setBusy(true);
    setError("");
    try {
      return await request();
    } catch (requestError) {
      setError(errorText(requestError));
      return null;
    } finally {
      setBusy(false);
    }
  };

  const send = async (event) => {
    event?.preventDefault();
    const value = email.trim().toLowerCase();
    if (!value) return setError("Email is required.");
    if (!emailPattern.test(value)) return setError("Invalid email address.");
    const data = await run(() => API.post("/auth/personal-email/send", { email: value }).then((response) => response.data.data));
    if (!data) return;
    setSentTo(data);
    setCode("");
    setWaitUntil(Date.now() + (data.resend_after ?? 60) * 1000);
  };

  const verify = async (event) => {
    event.preventDefault();
    if (code.length !== 6) return setError("Code is required.");
    const data = await run(() => API.post("/auth/personal-email/verify", { code }).then((response) => response.data.data));
    if (data) onDone(data.email);
  };

  const close = async () => {
    // Skip (or closing) on the first-login pop-up: it is not shown again.
    if (firstLogin) await API.post("/auth/personal-email/skip").catch(() => {});
    onDone(null);
  };

  return (
    <AdminModal
      eyebrow={firstLogin ? "Welcome to TraiSki" : "My Profile"}
      title="Add personal email"
      onClose={close}
      footer={
        sentTo ? (
          <>
            <button type="button" onClick={() => { setSentTo(null); setError(""); }} className={adminSecondaryButton}>Back</button>
            <button type="submit" form="personal-email-code" disabled={busy} className={adminPrimaryButton}>{busy ? "Checking..." : "Save"}</button>
          </>
        ) : (
          <>
            <button type="button" onClick={close} className={adminSecondaryButton}>{firstLogin ? "Skip" : "Cancel"}</button>
            <button type="submit" form="personal-email-form" disabled={busy} className={adminPrimaryButton}>{busy ? "Sending..." : "Save"}</button>
          </>
        )
      }
    >
      {!sentTo ? (
        <form id="personal-email-form" onSubmit={send} noValidate className="space-y-3">
          <p className="text-sm text-stone-600">For login codes and account recovery.</p>
          <label htmlFor="personal-email" className="block text-sm font-semibold text-stone-700">
            Personal email
            <input
              id="personal-email"
              type="email"
              autoFocus
              maxLength={100}
              value={email}
              onChange={(event) => { setEmail(event.target.value.replace(/\s/g, "")); setError(""); }}
              placeholder="e.g. juan.delacruz@gmail.com"
              aria-invalid={Boolean(error)}
              className={`${adminFieldClass} ${error ? "!border-school-red" : ""}`}
            />
          </label>
          {error && <p role="alert" className="text-sm font-semibold text-school-red">{error}</p>}
        </form>
      ) : (
        <form id="personal-email-code" onSubmit={verify} className="space-y-3">
          <p className="text-sm text-stone-600">Code sent to <b className="text-stone-900">{sentTo.email}</b>. Expires in {sentTo.expires_minutes} minutes.</p>
          <label htmlFor="personal-email-code-input" className="block text-sm font-semibold text-stone-700">
            6-digit code
            <input
              id="personal-email-code-input"
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) => { setCode(event.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
              placeholder="••••••"
              className={`${adminFieldClass} text-center font-mono text-xl tracking-[0.5em] ${error ? "!border-school-red" : ""}`}
            />
          </label>
          {error && <p role="alert" className="text-sm font-semibold text-school-red">{error}</p>}
          <button type="button" onClick={() => send()} disabled={busy || secondsLeft > 0} className="text-sm font-semibold text-school-red hover:underline disabled:cursor-not-allowed disabled:text-stone-400 disabled:no-underline">
            {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : "Resend code"}
          </button>
        </form>
      )}
    </AdminModal>
  );
}

// "Personal email" in My Profile: add, change or remove it.
export function PersonalEmailCard() {
  const [email, setEmail] = useState(undefined);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    API.get("/auth/me")
      .then((response) => setEmail(response.data.data?.code_email ?? null))
      .catch(() => setEmail(null));
  }, []);

  const remove = async () => {
    setError("");
    try {
      await API.delete("/auth/personal-email");
      setEmail(null);
      setNotice("Personal email removed.");
    } catch (requestError) {
      setError(errorText(requestError));
    }
  };

  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Login security</p>
      <h2 className="mt-1 text-lg font-semibold text-stone-900">Personal email</h2>
      <p className="mt-1 text-sm text-stone-500">For login codes and account recovery.</p>
      {email === undefined ? (
        <p className="mt-3 text-sm text-stone-500">Loading...</p>
      ) : email ? (
        <p className="mt-3 flex items-center gap-2 break-all text-sm font-semibold text-stone-800"><Mail className="h-4 w-4 shrink-0 text-school-red" />{email}</p>
      ) : (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">No personal email.</p>
      )}
      {notice && <p className="mt-3 text-sm font-semibold text-emerald-700">{notice}</p>}
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-school-red">{error}</p>}
      {email !== undefined && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => { setNotice(""); setAdding(true); }} className={adminPrimaryButton}>{email ? "Change" : "Add personal email"}</button>
          {email && <button type="button" onClick={remove} className={adminSecondaryButton}>Remove</button>}
        </div>
      )}
      {adding && (
        <PersonalEmailDialog
          onDone={(saved) => {
            setAdding(false);
            if (saved) {
              setEmail(saved);
              setNotice("Personal email saved.");
            }
          }}
        />
      )}
    </article>
  );
}
