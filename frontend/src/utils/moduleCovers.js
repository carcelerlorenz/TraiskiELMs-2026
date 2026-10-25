import cover1 from "../../PHOTO/optimized/Cover (1).webp";
import cover2 from "../../PHOTO/optimized/Cover1 (2).webp";
import cover3 from "../../PHOTO/Cover1 (3).jpg";
import cover4 from "../../PHOTO/optimized/Cover1 (4).webp";
import cover5 from "../../PHOTO/optimized/Cover1 (5).webp";
import cover6 from "../../PHOTO/optimized/Cover1 (6).webp";
import cover7 from "../../PHOTO/optimized/Cover1 (7).webp";
import cover8 from "../../PHOTO/optimized/Cover1 (8).webp";
import { API_BASE_URL } from "./api";
import { gradingPeriods } from "./teacherApi";

const stockCovers = [cover1, cover2, cover3, cover4, cover5, cover6, cover7, cover8];

// Uploaded cover, or a stock picture picked by subject and position so the
// teacher and students see the same one.
export function moduleCoverSrc(module, subjectId) {
  if (module.coverVersion) {
    return `${API_BASE_URL}/student/modules/${module.id}/cover?v=${module.coverVersion}`;
  }
  const subject = Math.abs(Number(subjectId) || 0);
  const step = [1, 3, 5, 7][subject % 4];
  const position = Math.max(0, (Number(module.position) || 1) - 1);
  return stockCovers[(position * step + subject) % stockCovers.length];
}

// "Earth and Life Science" -> "ELS"
export function subjectInitials(name = "") {
  const words = String(name).split(/\s+/).filter((word) => /^[A-Z0-9]/.test(word));
  return (words.length ? words : String(name).split(/\s+/)).slice(0, 3).map((word) => word[0] ?? "").join("").toUpperCase();
}

export function groupByPeriod(modules, periodOf) {
  const groups = new Map(gradingPeriods.map((period) => [period, []]));
  modules.forEach((module, index) => {
    const period = periodOf(module) || gradingPeriods[0];
    if (!groups.has(period)) groups.set(period, []);
    groups.get(period).push({ module, index });
  });
  return [...groups].filter(([, items]) => items.length).map(([period, items]) => ({ period, items }));
}
