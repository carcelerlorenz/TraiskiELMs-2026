import { Link2 } from "lucide-react";

// Web addresses (https://…, www.…) inside reported text.
const linkPattern = /((?:https?:\/\/|www\.)[^\s<>"']+)/gi;

// Reported text for moderators, with every web address highlighted so a
// "suspicious link" report shows exactly which link. The address is shown in
// full but is not clickable, so a moderator never opens it by accident.
export default function TextWithLinks({ text }) {
  const parts = String(text ?? "").split(linkPattern);
  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <span
        key={index}
        title="Link shown for review only; it is not opened"
        className="mx-0.5 inline-flex max-w-full items-center gap-1 break-all rounded-md bg-red-50 px-1.5 py-0.5 font-mono text-xs font-semibold text-school-red ring-1 ring-red-200"
      >
        <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
        {part}
      </span>
    ) : (
      part
    ),
  );
}
