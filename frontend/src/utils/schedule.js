import { useEffect, useState } from "react";
import API from "./api";

// The weekly class schedule (students and teachers) and the sections the
// school has (EDISON, ARISTOTLE), loaded with the person's classes. Slots:
// { id, section, room, weekday (1 = Monday), start "07:00", end "09:00",
// kind "class" | "asynchronous" | "break", label, subject, code, teacher }.
export const schedule = { slots: [], sections: [], range: { from: "2026-11-01", to: "2027-01-31" } };
const listeners = new Set();

// Never fails: without an answer the last schedule is kept.
export function loadSchedule() {
  return API.get("/schedule").then(
    (response) => {
      Object.assign(schedule, response.data.data);
      listeners.forEach((listener) => listener());
    },
    () => {},
  );
}

// Re-renders the component when the schedule has loaded.
export function useSchedule() {
  const [, setVersion] = useState(0);
  useEffect(() => {
    const listener = () => setVersion((version) => version + 1);
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);
  return schedule;
}

// "EDISON" -> "Grade 11 STEM · EDISON"; a name that is not a known section stays as it is.
export function sectionLabel(name) {
  const section = schedule.sections.find((item) => item.name === name);
  return section ? `${section.grade_level} · ${section.name}` : name;
}

// "EDISON" -> "Grade 11" (null when it is not a known section).
export function sectionGrade(name) {
  const grade = schedule.sections.find((item) => item.name === name)?.grade_level;
  return grade ? /^Grade \d+/.exec(grade)?.[0] ?? null : null;
}

export const weekdayNames = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

// "13:00" -> "1:00 PM"
export function clock(hhmm) {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

// "13:30" -> 810 (minutes since midnight), for laying a day out to scale.
export function toMinutes(hhmm) {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return hours * 60 + minutes;
}

// Is this calendar date (local year, month index, day) inside the dates
// weekly classes repeat between (the 2nd Term)?
export function inClassRange(year, monthIndex, day) {
  const iso = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return iso >= schedule.range.from && iso <= schedule.range.to;
}
