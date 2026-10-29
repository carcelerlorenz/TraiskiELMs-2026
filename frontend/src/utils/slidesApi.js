import API, { API_BASE_URL } from "./api";

// Dashboard slides (school events and news). Students and teachers read the
// ones meant for them; the admin manages them on the Dashboard Slides page.

export function toSlide(row) {
  return {
    id: row.slide_id,
    title: row.title,
    details: row.details ?? "",
    eventDate: row.event_date ?? "",
    hasImage: Boolean(row.has_image),
    // The address changes when the slide is saved, so a new picture shows at once.
    imageUrl: row.has_image ? `${API_BASE_URL}/slides/${row.slide_id}/image?v=${encodeURIComponent(row.updated_at ?? "")}` : "",
    link: row.link_url ?? "",
    audience: row.audience,
    showFrom: row.show_from ?? "",
    showUntil: row.show_until ?? "",
    visible: Boolean(row.visible),
  };
}

const rows = (response) => response.data.data ?? [];

export const slideRequests = {
  mine: () => API.get("/slides").then((response) => rows(response).map(toSlide)),
  all: () => API.get("/slides/manage").then((response) => ({ slides: rows(response).map(toSlide), today: response.data.today })),
  // image: a data URL (new picture), null (remove it) or undefined (keep it).
  save: (slide, image) => {
    const body = {
      title: slide.title,
      details: slide.details,
      event_date: slide.eventDate,
      link_url: slide.link,
      audience: slide.audience,
      show_from: slide.showFrom,
      show_until: slide.showUntil,
      visible: slide.visible,
      ...(image === undefined ? {} : { image }),
    };
    return slide.id ? API.put(`/slides/${slide.id}`, body) : API.post("/slides", body);
  },
  move: (slideId, direction) => API.patch(`/slides/${slideId}/move`, { direction }),
  remove: (slideId) => API.delete(`/slides/${slideId}`),
};

// "Saturday, October 31, 2026" for a yyyy-mm-dd date.
export function formatEventDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00+08:00`);
  return new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(date);
}

// { day: "31", month: "OCT" } for the date block on a slide.
export function eventDateParts(value) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00+08:00`);
  const part = (options) => new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", ...options }).format(date);
  return { day: part({ day: "numeric" }), month: part({ month: "short" }).toUpperCase() };
}
