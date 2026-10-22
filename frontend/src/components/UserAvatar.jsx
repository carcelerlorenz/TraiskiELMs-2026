import { useState } from "react";
import { API_BASE_URL } from "../utils/api";

const initialsOf = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "?";

// A person's ID photo, or their initials when they have none (the photo
// request answers 404) or no userId is given, e.g. for a group chat.
// className sets the size and the initials' colors; children (like a
// presence dot) are drawn on top.
export default function UserAvatar({ userId, name, className = "", children }) {
  const [failedId, setFailedId] = useState(null);
  const showPhoto = Boolean(userId) && failedId !== userId;
  return (
    <span className={`relative grid shrink-0 place-items-center rounded-full ${className}`}>
      {initialsOf(name)}
      {showPhoto && (
        // ID photos show head and shoulders; zoom in on the face for the small circle.
        <span className="absolute inset-0 overflow-hidden rounded-full bg-stone-100">
          <img
            src={`${API_BASE_URL}/users/${userId}/avatar`}
            alt=""
            loading="lazy"
            onError={() => setFailedId(userId)}
            className="h-full w-full origin-[50%_38%] scale-[1.4] object-cover"
          />
        </span>
      )}
      {children}
    </span>
  );
}
