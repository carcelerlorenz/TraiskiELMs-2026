import { Video } from "lucide-react";
import { isMeetingLink, meetingPlatform } from "../utils/meetingLink";

// "Join online class" for a class whose teacher (or the admin) added an
// online class link. Opens in a new tab; nothing shows without a link.
export default function JoinClassButton({ link, compact = false, className = "" }) {
  if (!isMeetingLink(link)) return null;
  const platform = meetingPlatform(link);
  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      title={platform ? `Join on ${platform}` : "Join the online class"}
      className={`inline-flex items-center gap-2 rounded-xl font-semibold transition ${compact ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm"} ${className}`}
    >
      <Video className={compact ? "h-4 w-4" : "h-5 w-5"} />
      {compact ? "Join" : platform ? `Join online class (${platform})` : "Join online class"}
    </a>
  );
}
