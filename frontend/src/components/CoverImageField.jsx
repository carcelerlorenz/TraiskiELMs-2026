import { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import ModuleCover from "./ModuleCover";

const maxCoverBytes = 5 * 1024 * 1024;
const coverTypes = ["image/jpeg", "image/png", "image/webp"];
// 3:2, same as the card. The server resizes it again.
const outputWidth = 1200;
const outputHeight = 800;

// x and y go from 0 to 1 across the part of the picture outside the frame.
function layout(image, zoom, x, y) {
  const scale = Math.max(outputWidth / image.naturalWidth, outputHeight / image.naturalHeight) * zoom;
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  return { width, height, left: (outputWidth - width) * x, top: (outputHeight - height) * y };
}

// value: undefined = keep, null = remove, data URL = new cropped picture.
export default function CoverImageField({ value, onChange, currentSrc, stockSrc, hasUploadedCover, label }) {
  const fileRef = useRef(null);
  const frameRef = useRef(null);
  const [picked, setPicked] = useState(null); // { image, zoom, x, y }
  const [error, setError] = useState("");
  const drag = useRef(null);

  useEffect(() => {
    if (!picked) return;
    const canvas = document.createElement("canvas");
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const box = layout(picked.image, picked.zoom, picked.x, picked.y);
    canvas.getContext("2d").drawImage(picked.image, box.left, box.top, box.width, box.height);
    onChange(canvas.toDataURL("image/webp", 0.9));
  }, [picked, onChange]);

  const choose = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!coverTypes.includes(file.type)) return setError("Choose a JPG, PNG or WebP picture.");
    if (file.size > maxCoverBytes) return setError("Pictures must be 5 MB or smaller.");
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      setError("");
      setPicked({ image, zoom: 1, x: 0.5, y: 0.5 });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      setError("This picture could not be opened. Try another one.");
    };
    image.src = url;
  };

  const move = (dx, dy) =>
    setPicked((current) => {
      const box = layout(current.image, current.zoom, current.x, current.y);
      const spareX = box.width - outputWidth;
      const spareY = box.height - outputHeight;
      const clamp = (value) => Math.min(1, Math.max(0, value));
      return {
        ...current,
        x: spareX > 0 ? clamp(current.x - dx / spareX) : 0.5,
        y: spareY > 0 ? clamp(current.y - dy / spareY) : 0.5,
      };
    });

  const onPointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerMove = (event) => {
    if (!drag.current) return;
    // Screen pixels to picture pixels.
    const ratio = outputWidth / frameRef.current.clientWidth;
    move((event.clientX - drag.current.x) * ratio, (event.clientY - drag.current.y) * ratio);
    drag.current = { x: event.clientX, y: event.clientY };
  };
  const onKeyDown = (event) => {
    const step = 40;
    const moves = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (!moves[event.key]) return;
    event.preventDefault();
    move(...moves[event.key]);
  };

  const removed = value === null;
  const box = picked && layout(picked.image, picked.zoom, picked.x, picked.y);
  const percent = (part, whole) => `${(part / whole) * 100}%`;

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-stone-700">
        Cover image <span className="font-normal text-stone-500">(JPG, PNG or WebP, up to 5 MB)</span>
      </p>
      {picked ? (
        <>
          <div
            ref={frameRef}
            role="img"
            tabIndex={0}
            aria-label="Cover preview. Drag the picture, or use the arrow keys, to choose the part that shows."
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onKeyDown={onKeyDown}
            className="relative aspect-[3/2] w-full max-w-sm cursor-move touch-none overflow-hidden rounded-xl border border-stone-200 bg-stone-100 focus-visible:outline-2 focus-visible:outline-school-red"
          >
            <img
              src={picked.image.src}
              alt=""
              draggable={false}
              className="pointer-events-none absolute max-w-none select-none"
              style={{
                width: percent(box.width, outputWidth),
                height: percent(box.height, outputHeight),
                left: percent(box.left, outputWidth),
                top: percent(box.top, outputHeight),
              }}
            />
          </div>
          <label className="flex max-w-sm items-center gap-3 text-xs font-semibold text-stone-600">
            Zoom
            <input
              type="range"
              min="1"
              max="3"
              step="0.05"
              value={picked.zoom}
              onChange={(event) => setPicked((current) => ({ ...current, zoom: Number(event.target.value) }))}
              className="flex-1 accent-school-red"
            />
          </label>
          <p className="text-xs text-stone-500">Drag the picture to choose the part that shows on the module card.</p>
        </>
      ) : (
        <ModuleCover
          src={removed ? stockSrc : currentSrc}
          label={label}
          className="block aspect-[3/2] h-auto w-full max-w-sm"
        />
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-lg border border-stone-200 px-3 py-2 text-xs font-bold text-stone-700 hover:border-school-red/40 hover:text-school-red"
        >
          <ImagePlus className="h-4 w-4" /> {picked || hasUploadedCover ? "Choose another picture" : "Upload a picture"}
        </button>
        {(picked || (hasUploadedCover && !removed)) && (
          <button
            type="button"
            onClick={() => {
              setPicked(null);
              onChange(hasUploadedCover ? null : undefined);
            }}
            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-school-red hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" /> Remove image
          </button>
        )}
        <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={choose} className="hidden" />
      </div>
      {!picked && !hasUploadedCover && (
        <p className="text-xs text-stone-500">Until you upload one, the module shows the school's stock picture.</p>
      )}
      {removed && <p className="text-xs text-stone-500">The uploaded picture will be removed when you save. The stock picture shows instead.</p>}
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-school-red">{error}</p>}
    </div>
  );
}
