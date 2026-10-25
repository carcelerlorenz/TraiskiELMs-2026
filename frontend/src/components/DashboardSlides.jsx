import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import SlideCard from "./SlideCard";
import { slideRequests } from "../utils/slidesApi";

const slideSeconds = 6;

const prefersReducedMotion = () => {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
};

// The top of the student and teacher dashboards: the greeting first, then
// the school's events and news (added by the admin). They change every
// 6 seconds with a motion-blur slide; hovering or focusing pauses them, and
// the dots, arrows and pause button let anyone move at their own pace.
// With no slides, only the greeting shows, as before.
export default function DashboardSlides({ welcome }) {
  const [slides, setSlides] = useState([]);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [stopped, setStopped] = useState(prefersReducedMotion);
  const [hidden, setHidden] = useState(() => document.hidden);
  const touchStart = useRef(null);

  useEffect(() => {
    let active = true;
    slideRequests.mine().then((list) => active && setSlides(list)).catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const count = slides.length + 1;
  const current = index % count;
  const paused = stopped || hovered || hidden;
  const go = (next) => setIndex((next + count) % count);

  useEffect(() => {
    if (count < 2 || paused) return undefined;
    const timer = setTimeout(() => setIndex((value) => (value + 1) % count), slideSeconds * 1000);
    return () => clearTimeout(timer);
  }, [count, current, paused]);

  if (count < 2) return welcome;

  const items = [{ key: "welcome", node: welcome, label: "Welcome" }, ...slides.map((slide) => ({ key: slide.id, node: <SlideCard slide={slide} />, label: slide.title }))];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="School news and events"
      className="dashboard-slides relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHovered(false);
      }}
      onTouchStart={(event) => {
        touchStart.current = event.touches[0].clientX;
      }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const moved = event.changedTouches[0].clientX - touchStart.current;
        touchStart.current = null;
        if (Math.abs(moved) > 50) go(current + (moved < 0 ? 1 : -1));
      }}
    >
      {/* Clipped, so the slide leaving with a blur stays inside the banner. */}
      <div className="grid overflow-hidden rounded-2xl">
        {items.map((item, position) => {
          const state = position === current ? "active" : position < current ? "before" : "after";
          return (
            <div
              key={item.key}
              data-state={state}
              aria-roledescription="slide"
              aria-label={`${position + 1} of ${count}: ${item.label}`}
              aria-hidden={state !== "active"}
              inert={state !== "active"}
              className="dashboard-slide col-start-1 row-start-1 [&>section]:h-full [&>section]:pb-7"
            >
              {item.node}
            </div>
          );
        })}
      </div>

      {/* Controls sit inside the slide, at the bottom (slides keep room for them). */}
      <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-black/25 px-1 py-0.5 backdrop-blur-sm">
        <button type="button" onClick={() => go(current - 1)} aria-label="Previous slide" className="grid h-4 w-4 place-items-center rounded-full text-white/80 hover:text-white">
          <ChevronLeft className="h-3 w-3" />
        </button>
        {items.map((item, position) => (
          <button
            key={item.key}
            type="button"
            onClick={() => go(position)}
            aria-label={`Show slide ${position + 1}: ${item.label}`}
            aria-current={position === current}
            className={`relative h-1 overflow-hidden rounded-full transition-all ${position === current ? "w-6 bg-white/30" : "w-1 bg-white/50 hover:bg-white"}`}
          >
            {position === current && (
              <span
                key={`${current}-${paused}`}
                className="dashboard-slide-progress absolute inset-y-0 left-0 rounded-full bg-school-gold"
                style={{ animationDuration: `${slideSeconds}s`, animationPlayState: paused ? "paused" : "running" }}
              />
            )}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setStopped((value) => !value)}
          aria-label={stopped ? "Play slides" : "Pause slides"}
          className="grid h-4 w-4 place-items-center rounded-full text-white/80 hover:text-white"
        >
          {stopped ? <Play className="h-2.5 w-2.5" /> : <Pause className="h-2.5 w-2.5" />}
        </button>
        <button type="button" onClick={() => go(current + 1)} aria-label="Next slide" className="grid h-4 w-4 place-items-center rounded-full text-white/80 hover:text-white">
          <ChevronRight className="h-3 w-3" />
        </button>
      </div>
    </section>
  );
}
