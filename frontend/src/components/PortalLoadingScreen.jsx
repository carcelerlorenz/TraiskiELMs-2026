import schoolLogo from "../../PHOTO/optimized/logo.webp";

function PortalLoadingScreen({ message = "Getting things ready" }) {
  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-[#180f11]/70 p-5 backdrop-blur-md"
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      <section className="relative w-full max-w-md px-6 py-8 text-center">
        <div className="relative mx-auto h-32 w-32">
          <span className="absolute inset-5 rounded-full bg-school-red/50 blur-2xl motion-safe:animate-pulse" />
          <span className="absolute inset-0 rounded-full border-[3px] border-school-gold/25 border-t-school-gold motion-safe:animate-spin motion-reduce:border-school-gold" />
          <span className="absolute inset-3 rounded-full border border-white/15 motion-safe:animate-pulse" />
          <span className="absolute inset-4 grid place-items-center overflow-hidden rounded-full bg-white/95 shadow-2xl shadow-black/30">
            <img
              src={schoolLogo}
              alt=""
              className="h-full w-full scale-150 object-contain"
            />
          </span>
        </div>

        <p className="mt-6 text-xs font-black uppercase tracking-[0.24em] text-amber-300">
          TraiSki LMS
        </p>
        <h2 className="mt-2 text-2xl font-black text-white">{message}</h2>
        <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-white/70">
          Just a moment—we’re getting everything ready for you.
        </p>

        <div className="mt-6 flex items-center justify-center gap-2" aria-hidden="true">
          {[0, 150, 300].map((delay) => (
            <span
              key={delay}
              className="h-2.5 w-2.5 rounded-full bg-school-gold motion-safe:animate-bounce"
              style={{ animationDelay: `${delay}ms` }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

export default PortalLoadingScreen;
