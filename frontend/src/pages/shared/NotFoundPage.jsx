import { ArrowLeft, LayoutDashboard, MapPinOff } from "lucide-react";

function NotFoundPage({ isAuthenticated = true, onReturn }) {
  return (
    <section className="mx-auto flex min-h-[calc(100dvh-9rem)] max-w-3xl items-center justify-center px-2 py-8">
      <div className="w-full overflow-hidden rounded-2xl border border-stone-200 bg-white text-center shadow-sm">
        <div className="h-1.5 bg-school-gold" />
        <div className="px-5 py-10 sm:px-10 sm:py-14">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-red-50 text-school-red">
            <MapPinOff className="h-8 w-8" aria-hidden="true" />
          </span>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-school-red">
            404 · Page not found
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-stone-900 sm:text-3xl">
            This page is not available
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-stone-600">
            The page may have moved, the address may be invalid, or it may not
            be available for your account role.
          </p>
          <button
            type="button"
            onClick={onReturn}
            className="mx-auto mt-6 flex items-center gap-2 rounded-xl bg-school-red px-5 py-3 text-sm font-semibold text-white transition hover:bg-school-red-dark"
          >
            {isAuthenticated ? (
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            )}
            {isAuthenticated ? "Return to Dashboard" : "Return to Login"}
          </button>
        </div>
      </div>
    </section>
  );
}

export default NotFoundPage;
