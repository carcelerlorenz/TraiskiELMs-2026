import { Check } from "lucide-react";

// What a new account still has to do before the portal opens: set its own
// password, link an authenticator app, add a Gmail, then it is done. Shown on
// the first password screen, the authenticator screen and the Gmail screen so
// the person can see how far along they are.
// Only the steps this login really asks are listed: with OTP_CHANNEL=sms or
// demo the app is not required, and "Add Gmail" comes only after an app, so
// a trail of all four would promise steps that never come.
// Fixed light colours like the login page: the dark theme must not change them.
const allSteps = [
  ["password", "New password"],
  ["authenticator", "Link authenticator"],
  ["gmail", "Add Gmail"],
  ["done", "Done"],
];

// `current`: "password", "authenticator", "gmail" or "done".
// linkApp / addGmail: whether those steps are part of this login.
function FirstLoginSteps({ current, linkApp = true, addGmail = true }) {
  const steps = allSteps.filter(([key]) => (key !== "authenticator" || linkApp) && (key !== "gmail" || addGmail));
  const here = Math.max(0, steps.findIndex(([key]) => key === current));
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold" aria-label="Setup steps">
      {steps.map(([key, label], index) => {
        const number = index + 1;
        const done = index < here;
        const isHere = index === here;
        return (
          <li key={key} className="flex items-center gap-2">
            <span
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 ${
                isHere
                  ? "bg-[#861f2d] text-[#ffffff]"
                  : done
                    ? "bg-[#ecfdf5] text-[#047857]"
                    : "bg-[#f5f5f4] text-[#78716c]"
              }`}
              aria-current={isHere ? "step" : undefined}
            >
              {done ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <span aria-hidden="true">{number}.</span>
              )}
              {label}
              {done && <span className="sr-only">(done)</span>}
            </span>
            {number < steps.length && <span aria-hidden="true" className="text-[#a8a29e]">›</span>}
          </li>
        );
      })}
    </ol>
  );
}

export default FirstLoginSteps;
