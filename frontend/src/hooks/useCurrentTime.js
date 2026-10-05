import { useEffect, useState } from "react";

function useCurrentTime(refreshMs = 60_000) {
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date()), refreshMs);
    return () => window.clearInterval(timer);
  }, [refreshMs]);

  return currentTime;
}

export default useCurrentTime;
