import { useEffect, useRef, useState } from "react";

// The 3 wall lights in the login photo (PHOTO/optimized/LogInBG.webp,
// 1400 x 2489), as fractions of the image so any image size works:
//   1  left pillar, lower middle   (303, 1323)
//   2  upper right pillar          (866, 1133)
//   3  lower right pillar, below 2 (875, 1478)
const lights = [
  { x: 303 / 1400, y: 1323 / 2489 },
  { x: 866 / 1400, y: 1133 / 2489 },
  { x: 875 / 1400, y: 1478 / 2489 },
];
// Light 1, 2, 3, then 1, 2, 3 again: within 6 seconds, at most 2 seconds
// between clicks. A wrong light or a pause starts over.
const sequence = [0, 1, 2, 0, 1, 2];
const totalMs = 6000;
const pauseMs = 2000;
// The photo is the side panel from this width (lg); smaller screens use the
// flame in the logo instead.
const desktopQuery = "(min-width: 1024px)";

// Invisible spots over the lights of the photo `photo` (an <img> with
// object-cover, centered). Only a shortcut to the "System owner login"
// pop-up: the server decides who may log in. onUsableChange(false) when the
// lights are not on screen (small screens, photo hidden or cropped away).
export default function LoginLights({ photo, onOpen, onUsableChange }) {
  const [spots, setSpots] = useState(null);
  const progress = useRef({ step: 0, start: 0, last: 0 });

  useEffect(() => {
    const image = photo.current;
    if (!image) return undefined;
    const media = window.matchMedia(desktopQuery);
    // Where object-cover puts each light: the image is scaled to cover the
    // box and centered, so part of it is cut off on two sides.
    const place = () => {
      const width = image.clientWidth;
      const height = image.clientHeight;
      const naturalWidth = image.naturalWidth;
      const naturalHeight = image.naturalHeight;
      if (!media.matches || !naturalWidth || !width || !height || image.offsetParent === null) {
        setSpots(null);
        return;
      }
      const scale = Math.max(width / naturalWidth, height / naturalHeight);
      const left = (width - naturalWidth * scale) / 2;
      const top = (height - naturalHeight * scale) / 2;
      const size = Math.max(24, naturalWidth * scale * 0.05);
      const placed = lights.map(({ x, y }) => ({ x: left + x * naturalWidth * scale, y: top + y * naturalHeight * scale }));
      const onScreen = placed.every(({ x, y }) => x - size / 2 >= 0 && x + size / 2 <= width && y - size / 2 >= 0 && y + size / 2 <= height);
      setSpots(onScreen ? { placed, size } : null);
    };
    const observer = new ResizeObserver(place);
    observer.observe(image);
    image.addEventListener("load", place);
    media.addEventListener("change", place);
    place();
    return () => {
      observer.disconnect();
      image.removeEventListener("load", place);
      media.removeEventListener("change", place);
    };
  }, [photo]);

  useEffect(() => {
    onUsableChange(Boolean(spots));
  }, [spots, onUsableChange]);

  // now: the click's timeStamp (milliseconds since the page opened).
  const press = (index, now) => {
    const state = progress.current;
    if (state.step && (now - state.last > pauseMs || now - state.start > totalMs)) state.step = 0;
    if (index !== sequence[state.step]) {
      state.step = 0;
      // A wrong light ends the try; light 1 also starts a new one.
      if (index !== sequence[0]) return;
    }
    if (state.step === 0) state.start = now;
    state.step += 1;
    state.last = now;
    if (state.step === sequence.length) {
      state.step = 0;
      onOpen();
    }
  };

  if (!spots) return null;
  // No cursor change, hover, outline or tooltip; not focusable.
  return spots.placed.map(({ x, y }, index) => (
    <span
      key={index}
      aria-hidden="true"
      onClick={(event) => press(index, event.timeStamp)}
      className="absolute z-10 select-none"
      style={{ left: x - spots.size / 2, top: y - spots.size / 2, width: spots.size, height: spots.size }}
    />
  ));
}
