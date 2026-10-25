import { ImageUp, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { adminRequests, apiErrorMessage } from "../../utils/adminApi";

const maxBytes = 2 * 1024 * 1024;

// The person's ID photo, which only the admin adds (an ID-style picture the
// school takes). Shown in the account profile; students and teachers see it
// on their portal and cannot change it.
export default function IdPhotoCard({ user }) {
  const fileInput = useRef(null);
  const [photo, setPhoto] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let active = true;
    adminRequests.getUser(user.dbId)
      .then((row) => active && setPhoto(row.photo ?? null))
      .catch(() => active && setPhoto(null));
    return () => {
      active = false;
    };
  }, [user.dbId]);

  const save = async (value) => {
    setBusy(true);
    setMessage(null);
    try {
      await adminRequests.setUserPhoto(user.dbId, value);
      setPhoto(value);
      setMessage({ type: "ok", text: value ? "ID photo saved. It now shows on their portal." : "ID photo removed." });
    } catch (error) {
      setMessage({ type: "error", text: apiErrorMessage(error, "Could not save the ID photo.") });
    } finally {
      setBusy(false);
    }
  };

  const choose = (file) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return setMessage({ type: "error", text: "Choose a JPG, PNG or WebP picture." });
    if (file.size > maxBytes) return setMessage({ type: "error", text: "Choose a picture smaller than 2 MB." });
    const reader = new FileReader();
    reader.onload = () => save(String(reader.result));
    reader.onerror = () => setMessage({ type: "error", text: "The picture could not be read. Try another file." });
    reader.readAsDataURL(file);
  };

  return (
    <section className="mt-5 flex flex-col gap-4 rounded-2xl border border-stone-200 p-4 sm:flex-row sm:items-center">
      <div className="grid h-32 w-32 shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-stone-200 bg-stone-50 text-center text-xs text-stone-400">
        {photo === undefined ? "Loading..." : photo ? <img src={photo} alt={`${user.name}'s ID photo`} className="h-full w-full object-cover" /> : "No ID photo yet"}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-stone-900">ID photo</h3>
        <p className="mt-1 text-sm leading-6 text-stone-600">
          Use their school ID picture (front-facing, plain background). Only the admin can add or change it.
        </p>
        <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label="ID photo file" onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ""; }} />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={busy || photo === undefined} onClick={() => fileInput.current?.click()} className="flex items-center gap-2 rounded-lg bg-school-red px-3 py-2 text-sm font-semibold text-white hover:bg-school-red-dark disabled:opacity-60">
            <ImageUp className="h-4 w-4" /> {photo ? "Replace photo" : "Upload ID photo"}
          </button>
          {photo && (
            <button type="button" disabled={busy} onClick={() => save(null)} className="flex items-center gap-2 rounded-lg border border-stone-200 px-3 py-2 text-sm font-semibold text-stone-600 hover:bg-red-50 hover:text-school-red">
              <Trash2 className="h-4 w-4" /> Remove
            </button>
          )}
        </div>
        {message && <p className={`mt-2 text-sm font-semibold ${message.type === "ok" ? "text-emerald-700" : "text-school-red"}`}>{message.text}</p>}
      </div>
    </section>
  );
}
