import { useState } from "react";
import { BookOpen } from "lucide-react";

// Falls back to a placeholder tile if there is no picture or it fails to load.
export default function ModuleCover({ src, label, className = "" }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const shape = `shrink-0 overflow-hidden rounded-lg shadow-sm sm:rounded-xl ${className}`;

  if (!src || failedSrc === src) {
    return (
      <span
        className={`${shape} flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-school-red to-[#5c1420] text-school-gold`}
        aria-hidden="true"
      >
        <BookOpen className="h-6 w-6" />
        {label && <span className="text-xs font-black tracking-widest">{label}</span>}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={`${shape} object-cover`}
    />
  );
}
