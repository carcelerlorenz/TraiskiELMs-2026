import { useCallback, useSyncExternalStore } from "react";

// True while the screen matches the CSS media query (e.g. "(min-width: 1440px)"),
// updating when the window is resized, rotated or zoomed.
export default function useMediaQuery(query) {
  const subscribe = useCallback(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
