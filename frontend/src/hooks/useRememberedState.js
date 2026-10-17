import { useEffect, useState } from "react";
import { savedUser } from "../utils/savedUser";

// Like useState, but the value survives leaving the page and coming back (and
// a refresh) until the tab is closed. Kept per signed-in user, so another
// account in the same tab starts fresh. Used for filters and dropdowns.
function storageKey(name) {
  return `traiski-view:${savedUser()?.user_id ?? "guest"}:${name}`;
}

export default function useRememberedState(name, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = sessionStorage.getItem(storageKey(name));
      return stored === null ? initialValue : JSON.parse(stored);
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey(name), JSON.stringify(value));
    } catch {
      // Without storage the filter still works; it just resets next time.
    }
  }, [name, value]);

  return [value, setValue];
}
