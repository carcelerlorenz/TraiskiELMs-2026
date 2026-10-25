import { useEffect, useState } from "react";
import { apiErrorMessage, calendarNoteRequests } from "../utils/sharedApi";

// The signed-in teacher's or student's own calendar notes (the server only
// ever returns their own).
export default function useCalendarNotes() {
  const [notes, setNotes] = useState([]);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    calendarNoteRequests
      .list()
      .then((rows) => active && setNotes(rows))
      .catch((error) => active && setLoadError(apiErrorMessage(error, "Your notes could not be loaded.")));
    return () => {
      active = false;
    };
  }, []);

  // note: { title, description, date, time, tag }; noteId to edit an existing one.
  const saveNote = async (note, noteId = null) => {
    const saved = noteId ? await calendarNoteRequests.update(noteId, note) : await calendarNoteRequests.create(note);
    setNotes((current) => [...current.filter((item) => item.note_id !== saved.note_id), saved]);
    return saved;
  };

  const deleteNote = async (noteId) => {
    await calendarNoteRequests.remove(noteId);
    setNotes((current) => current.filter((item) => item.note_id !== noteId));
  };

  return { notes, loadError, saveNote, deleteNote };
}
