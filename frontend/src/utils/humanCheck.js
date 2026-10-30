import { useEffect, useState } from "react";
import API from "./api";

// "Verify you are human" (Cloudflare Turnstile; components/HumanCheck.jsx and
// backend utils/captcha.js): the site key and the Turnstile script, each
// loaded once per page.
const scriptUrl = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let siteKeyRequest = null;
let scriptRequest = null;

// The site key, or null when the check is off.
export function loadSiteKey() {
  siteKeyRequest ??= API.get("/auth/captcha").then(
    (response) => response.data?.data?.site_key ?? null,
    () => { siteKeyRequest = null; return null; },
  );
  return siteKeyRequest;
}

export function loadTurnstile() {
  scriptRequest ??= new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const script = document.createElement("script");
    script.src = scriptUrl;
    script.async = true;
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => { scriptRequest = null; reject(new Error("Human check could not load.")); };
    document.head.appendChild(script);
  });
  return scriptRequest;
}

// Whether the forms must wait for an answer: undefined while asking, then true/false.
export function useHumanCheckRequired() {
  const [required, setRequired] = useState(undefined);
  useEffect(() => {
    let active = true;
    loadSiteKey().then((key) => { if (active) setRequired(Boolean(key)); });
    return () => { active = false; };
  }, []);
  return required;
}
