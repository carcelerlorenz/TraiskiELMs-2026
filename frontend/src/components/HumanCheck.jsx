import { useEffect, useRef, useState } from "react";
import { loadSiteKey, loadTurnstile } from "../utils/humanCheck";

// "Verify you are human" (Cloudflare Turnstile) on the login, the Super
// Admin's login and "Can't access your account?" (backend utils/captcha.js).
// The server says whether it is on (GET /auth/captcha); when it is off this
// draws nothing and the forms work as before (useHumanCheckRequired, in
// utils/humanCheck.js, tells a form whether to wait for an answer).
//
// onToken(token) gets each answer ("" when it expires or fails). An answer
// works once: change resetKey after every try for a fresh one.
export default function HumanCheck({ onToken, resetKey = 0 }) {
  const boxRef = useRef(null);
  const widgetRef = useRef(null);
  const onTokenRef = useRef(onToken);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    let active = true;
    loadSiteKey().then(async (siteKey) => {
      if (!active || !siteKey) return;
      try {
        const turnstile = await loadTurnstile();
        if (!active || !boxRef.current || widgetRef.current !== null) return;
        widgetRef.current = turnstile.render(boxRef.current, {
          sitekey: siteKey,
          // The login page keeps fixed light colours in the dark theme too.
          theme: "light",
          size: "flexible",
          callback: (token) => onTokenRef.current?.(token),
          "expired-callback": () => onTokenRef.current?.(""),
          "error-callback": () => onTokenRef.current?.(""),
        });
      } catch {
        if (active) setFailed(true);
      }
    });
    return () => {
      active = false;
      if (widgetRef.current !== null) window.turnstile?.remove(widgetRef.current);
      widgetRef.current = null;
    };
  }, []);

  // A fresh answer after each try (an answer works once).
  useEffect(() => {
    if (!resetKey || widgetRef.current === null) return;
    onTokenRef.current?.("");
    window.turnstile?.reset(widgetRef.current);
  }, [resetKey]);

  if (failed) {
    return <p role="alert" className="rounded-xl bg-[#fff1f2] px-4 py-3 text-sm font-bold text-[#b91c1c]">The &quot;Verify you are human&quot; check could not load. Check your internet connection, then refresh the page.</p>;
  }
  return <div ref={boxRef} className="min-h-0 empty:hidden" />;
}
