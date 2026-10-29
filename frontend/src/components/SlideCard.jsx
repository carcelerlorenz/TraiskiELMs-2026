import { ArrowUpRight, CalendarDays } from "lucide-react";
import { eventDateParts, formatEventDate } from "../utils/slidesApi";

// One school event or news slide, as students and teachers see it at the top
// of their dashboard (also the admin's live preview). With a picture, the text
// sits on a dark fade over it; without one, on the school colors. The white
// date block and button use written-out colors so dark mode keeps them white.
export default function SlideCard({ slide, imageUrl = slide.imageUrl }) {
  const date = eventDateParts(slide.eventDate);
  return (
    <section className="relative isolate flex min-h-[210px] overflow-hidden rounded-2xl bg-school-red text-white shadow-lg sm:min-h-[230px]">
      {imageUrl ? (
        <>
          <img src={imageUrl} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#3b0a12]/95 via-[#5b0f1c]/75 to-transparent" />
        </>
      ) : (
        <>
          <div className="absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full bg-school-gold/20" />
          <div className="absolute -bottom-24 right-40 -z-10 h-48 w-48 rounded-full bg-white/5" />
        </>
      )}
      <div className="flex w-full flex-col justify-between gap-5 px-4 pb-8 pt-5 sm:flex-row sm:items-center sm:px-8 sm:pb-9 sm:pt-7">
        <div className="flex min-w-0 items-start gap-4 sm:gap-5">
          {date && (
            <div className="hidden w-[4.5rem] shrink-0 overflow-hidden rounded-xl bg-[#ffffff] text-center text-[#861f2d] shadow-md sm:block">
              <p className="bg-school-gold py-1 text-xs font-bold tracking-widest text-[#3b0a12]">{date.month}</p>
              <p className="py-1.5 text-3xl font-black leading-none">{date.day}</p>
            </div>
          )}
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-100 backdrop-blur-sm">
              <CalendarDays className="h-3.5 w-3.5" /> {slide.eventDate ? "School event" : "School news"}
            </span>
            <h2 className="mt-3 text-2xl font-bold leading-tight sm:text-3xl">{slide.title || "Slide title"}</h2>
            {slide.eventDate && <p className="mt-1 text-sm font-semibold text-amber-100">{formatEventDate(slide.eventDate)}</p>}
            {slide.details && <p className="mt-2 max-w-2xl text-sm leading-6 text-red-50">{slide.details}</p>}
          </div>
        </div>
        {slide.link && (
          <a
            href={slide.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-[#ffffff] px-4 py-2.5 text-sm font-semibold text-[#861f2d] shadow-md transition hover:bg-[#fff7e6] sm:self-center"
          >
            Learn more <ArrowUpRight className="h-4 w-4" />
          </a>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1.5 bg-school-gold" />
    </section>
  );
}
