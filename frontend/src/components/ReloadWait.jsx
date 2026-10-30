import { useEffect, useState } from "react";

// Shown instead of the app after too many page loads in a minute
// (utils/reloadGuard.js). Counts down, then loads the page by itself.
export default function ReloadWait({ seconds }) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    if (left <= 0) {
      window.location.reload();
      return undefined;
    }
    const timer = window.setTimeout(() => setLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [left]);

  return (
    <main className="grid min-h-screen place-items-center bg-stone-50 px-4">
      <section className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm" role="status" aria-live="polite">
        <p className="text-xs font-semibold uppercase tracking-wider text-school-red">TraiSki</p>
        <h1 className="mt-2 text-xl font-semibold text-stone-900">Please wait a moment</h1>
        <p className="mt-2 text-sm leading-6 text-stone-600">
          The page was refreshed many times in a short while. It will load by itself in <b className="text-stone-900">{Math.max(left, 0)}</b> {left === 1 ? "second" : "seconds"}.
        </p>
        <p className="mt-3 text-xs text-stone-500">Refreshing again does not make it faster.</p>
      </section>
    </main>
  );
}
