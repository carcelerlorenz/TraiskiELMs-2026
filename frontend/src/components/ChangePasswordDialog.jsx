import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import API from "../utils/api";
import { AdminModal, adminFieldClass, adminPrimaryButton, adminSecondaryButton } from "./admin/AdminUI";
import PasswordChecklist from "./PasswordChecklist";
import { meetsPasswordRules } from "../utils/passwordRules";
import { savedUserMinPasswordLength } from "../utils/savedUser";
import { messages } from "../utils/messages.js";
import { noPasteProps, typeAgainMessage } from "../utils/noPaste";

// "Change password" from the profile menu, for every role. The current
// password is required; changing it signs out the account's other devices
// (this one keeps going with a fresh sign-in from the server).
export default function ChangePasswordDialog({ onClose, onChanged }) {
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [show, setShow] = useState(false);
  // The Super Admin needs a longer password.
  const minLength = savedUserMinPasswordLength();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    setError("");
  };

  const save = async () => {
    if (!form.current) return setError("Current password is required.");
    if (!meetsPasswordRules(form.next, minLength)) return setError("Password does not meet the requirements.");
    if (form.next === form.current) return setError("Choose a new password that is different from the current one.");
    if (form.next !== form.confirm) return setError("Passwords do not match.");
    setSaving(true);
    setError("");
    try {
      await API.post("/auth/change-password", {
        current_password: form.current,
        new_password: form.next,
        remember: localStorage.getItem("traiski-remember") === "1",
      });
      onChanged("Password changed. Other devices logged out.");
    } catch (problem) {
      setError(problem.response?.data?.message || messages.connection);
      setSaving(false);
    }
  };

  const field = (id, label, key, autoComplete, extra = {}) => (
    <label htmlFor={id} className="block text-sm font-semibold text-stone-700">
      {label}
      <input maxLength={128}
        id={id}
        type={show ? "text" : "password"}
        autoComplete={autoComplete}
        value={form[key]}
        onChange={set(key)}
        onKeyDown={(event) => {
          if (event.key === "Enter") save();
        }}
        className={adminFieldClass}
        {...extra}
      />
    </label>
  );

  return (
    <AdminModal
      eyebrow="Account security"
      title="Change password"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={adminSecondaryButton}>Cancel</button>
          <button type="button" onClick={save} disabled={saving} className={adminPrimaryButton}>
            {saving ? "Saving..." : "Change password"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {field("password-current", "Current password", "current", "current-password")}
        {field("password-new", "New password", "next", "new-password")}
        <PasswordChecklist value={form.next} minLength={minLength} />
        {field("password-confirm", "Confirm new password", "confirm", "new-password", noPasteProps(() => setError(typeAgainMessage)))}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-stone-500">Don&apos;t reuse a password from another site.</p>
          <button type="button" onClick={() => setShow((current) => !current)} className="flex items-center gap-1.5 text-xs font-semibold text-school-red hover:underline">
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {show ? "Hide passwords" : "Show passwords"}
          </button>
        </div>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm font-semibold text-school-red">{error}</p>}
      </div>
    </AdminModal>
  );
}
