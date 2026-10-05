import { useEffect, useRef } from "react";

// Calls `callback` every `ms` while the page is visible. A hidden tab (another
// tab in front, a minimized window) makes no requests; when it becomes
// visible again it refreshes at once and resumes.
export default function useVisibleInterval(callback, ms, enabled = true) {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return undefined;
    let timer = null;
    const start = () => {
      if (!timer) timer = window.setInterval(() => callbackRef.current(), ms);
    };
    const stop = () => {
      window.clearInterval(timer);
      timer = null;
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        stop();
      } else if (!timer) {
        callbackRef.current();
        start();
      }
    };

    if (document.visibilityState !== "hidden") start();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [ms, enabled]);
}
