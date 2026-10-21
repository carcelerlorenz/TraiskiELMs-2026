import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { copyText } from "../../utils/accountHelpers";

function CopyRow({ label, value }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>
        <p className="mt-0.5 break-all font-mono text-base font-semibold text-stone-900">{value}</p>
      </div>
      <button
        type="button"
        onClick={async () => setCopied(await copyText(value))}
        className="flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-sm font-semibold text-stone-600 hover:bg-amber-50 hover:text-school-red"
      >
        {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

// The sign-in details to hand to a person after their account is made or
// their password is reset. The password is shown only here, once.
export default function SignInDetails({ name, username, password, mustChange = true }) {
  return (
    <div className="space-y-3">
      <p className="text-sm leading-6 text-stone-600">
        Give these to <b className="text-stone-900">{name}</b> privately.
        {mustChange ? " They choose their own password the first time they sign in." : ""}
      </p>
      <CopyRow label="Username" value={username} />
      <CopyRow label="Temporary password" value={password} />
      <p className="text-xs leading-5 text-stone-500">This password is not shown again. If it is lost, reset it again.</p>
    </div>
  );
}
