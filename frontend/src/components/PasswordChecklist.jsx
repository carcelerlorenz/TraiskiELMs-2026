import { Check, X } from "lucide-react";
import { passwordStrength, rulesFor } from "../utils/passwordRules";

const levels = {
  weak: ["Weak password.", "w-1/3", "bg-[#dc2626]", "text-[#b91c1c]"],
  medium: ["Medium password.", "w-2/3", "bg-[#f59e0b]", "text-[#b45309]"],
  strong: ["Strong password.", "w-full", "bg-[#16a34a]", "text-[#15803d]"],
};

// Under a new-password field: a strength bar (weak, medium, strong) and the
// password rule as a live checklist. minLength: 12 for the Super Admin and admins.
export default function PasswordChecklist({ value, minLength = 8 }) {
  const strength = passwordStrength(value, minLength);
  const [label, width, barColor, textColor] = strength ? levels[strength.level] : ["", "w-0", "", ""];
  return (
    <div className="space-y-2.5" aria-label="Password requirements">
      <div className="h-1.5 overflow-hidden rounded-full bg-[#e7e5e4]" aria-hidden="true">
        <div className={`h-full rounded-full transition-all duration-300 ${width} ${barColor}`} />
      </div>
      <p className="text-sm text-[#44403c]" aria-live="polite">
        {strength ? (
          <>
            <b className={textColor}>{label}</b> {strength.hint}
          </>
        ) : (
          "Your password must contain:"
        )}
      </p>
      <ul className="space-y-1.5">
        {rulesFor(minLength).map(([ruleLabel, test]) => {
          const passed = test(value);
          return (
            <li key={ruleLabel} className={`flex items-center gap-2 text-sm ${passed ? "font-semibold text-[#15803d]" : "text-[#78716c]"}`}>
              {passed ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : <X className="h-4 w-4 shrink-0" aria-hidden="true" />}
              {ruleLabel}
              <span className="sr-only">{passed ? "(done)" : "(missing)"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
