import { useEffect, useRef, useState } from "react";

// Signs out after an hour with no activity, so an account left open on a
// shared school computer does not stay logged in. A warning a minute before
// lets the user stay. Activity in any tab counts, and so does an open timed
// quiz (see holdAwake).
export const idleLimitMinutes = 60;
const idleLimitMs = idleLimitMinutes * 60 * 1000;
const warnBeforeMs = 60 * 1000;
const activityKey = "traiski-last-active";
const activityEvents = ["pointerdown", "pointermove", "keydown", "wheel", "scroll", "touchstart"];

let awakeHolds = 0;

// Keeps the sign-in from timing out while something must not be interrupted
// (a timed quiz in progress). Returns the function that releases the hold.
export function holdAwake() {
  awakeHolds += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    awakeHolds -= 1;
  };
}

function readLastActive() {
  try {
    return Number(localStorage.getItem(activityKey)) || 0;
  } catch {
    return 0;
  }
}

function writeLastActive(time) {
  try {
    localStorage.setItem(activityKey, String(time));
  } catch {
    // Without storage, this tab's own activity still counts.
  }
}

export default function useIdleSignOut(enabled, onTimeout) {
  const [warning, setWarning] = useState(false);
  const onTimeoutRef = useRef(onTimeout);
  const lastActiveRef = useRef(0);

  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  }, [onTimeout]);

  useEffect(() => {
    if (!enabled) return undefined;
    const markActive = (time = Date.now()) => {
      lastActiveRef.current = time;
      writeLastActive(time);
    };
    markActive();
    // Record activity at most every few seconds; mouse movement is constant.
    const onActivity = () => {
      const now = Date.now();
      if (now - lastActiveRef.current >= 5000) markActive(now);
    };
    const check = () => {
      const now = Date.now();
      if (awakeHolds > 0) markActive(now);
      const idle = now - Math.max(lastActiveRef.current, readLastActive());
      if (idle >= idleLimitMs) {
        setWarning(false);
        onTimeoutRef.current();
      } else {
        setWarning(idle >= idleLimitMs - warnBeforeMs);
      }
    };
    activityEvents.forEach((name) => window.addEventListener(name, onActivity, { capture: true, passive: true }));
    // A computer waking from sleep checks at once.
    document.addEventListener("visibilitychange", check);
    const timer = window.setInterval(check, 5000);
    return () => {
      activityEvents.forEach((name) => window.removeEventListener(name, onActivity, { capture: true }));
      document.removeEventListener("visibilitychange", check);
      window.clearInterval(timer);
    };
  }, [enabled]);

  const stay = () => {
    lastActiveRef.current = Date.now();
    writeLastActive(lastActiveRef.current);
    setWarning(false);
  };

  return { warning: enabled && warning, stay };
}
