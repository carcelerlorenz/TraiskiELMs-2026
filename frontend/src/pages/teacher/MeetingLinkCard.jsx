import { Video } from "lucide-react";
import { useState } from "react";
import { useTeacherData } from "../../contexts/teacherData";
import { FeedbackBanner } from "../../components/UIFeedback";
import { meetingPlatform } from "../../utils/meetingLink";

// The class's online class link on the Overview tab. Students of the class
// get a "Join online class" button and a notification when it changes.
export default function MeetingLinkCard({ section }) {
  const { actions } = useTeacherData();
  const saved = section.meetingLink ?? "";
  const [link, setLink] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const changed = link.trim() !== saved;
  const platform = meetingPlatform(saved);

  const save = async (value) => {
    setSaving(true);
    setNotice(null);
    try {
      await actions.saveMeetingLink(section.id, value);
      setLink(value);
      setNotice({ type: "success", text: value ? "Saved. Your students can now join from their subject page." : "The online class link was removed." });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-4 mt-4 rounded-2xl border border-stone-200 p-4 sm:mx-5 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red">
          <Video className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-stone-900">Online class link</h3>
          <p className="mt-0.5 text-sm text-stone-500">
            Paste your Google Meet, Zoom or Teams link. Students of {section.name} see a Join button.
          </p>
        </div>
      </div>
      {notice && (
        <div className="mt-3">
          <FeedbackBanner type={notice.type} onDismiss={() => setNotice(null)}>{notice.text}</FeedbackBanner>
        </div>
      )}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={link}
          onChange={(event) => setLink(event.target.value)}
          placeholder="https://meet.google.com/abc-defg-hij"
          aria-label="Online class link"
          inputMode="url"
          className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-school-red"
        />
        <button
          type="button"
          disabled={saving || !changed || !link.trim()}
          onClick={() => save(link.trim())}
          className="rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark disabled:cursor-not-allowed disabled:bg-stone-300"
        >
          {saving ? "Saving..." : "Save link"}
        </button>
        {saved && (
          <button
            type="button"
            disabled={saving}
            onClick={() => save("")}
            className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-red-50 hover:text-school-red"
          >
            Remove
          </button>
        )}
      </div>
      {saved && (
        <a href={saved} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-school-red hover:underline">
          Open {platform || "the link"} →
        </a>
      )}
    </section>
  );
}
