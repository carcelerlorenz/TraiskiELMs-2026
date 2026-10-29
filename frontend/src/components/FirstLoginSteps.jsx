import { Check } from "lucide-react";

// What a new account still has to do before the portal opens: set its own
// password, link an authenticator app, then it is done. Shown on the first
// password screen and on the authenticator screen so the person can see how
// far along they are.
// Fixed light colours like the login page: the dark theme must not change them.
const steps = ["New password", "Link authenticator", "Done"];

// `current` is 1, 2 or 3.
function FirstLoginSteps({ current }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold" aria-label="Setup steps">
      {steps.map((label, index) => {
        const number = index + 1;
        const done = number < current;
        const here = number === current;
        return (
          <li key={label} className="flex items-center gap-2">
            <span
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 ${
                here
                  ? "bg-[#861f2d] text-[#ffffff]"
                  : done
                    ? "bg-[#ecfdf5] text-[#047857]"
                    : "bg-[#f5f5f4] text-[#78716c]"
              }`}
              aria-current={here ? "step" : undefined}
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
