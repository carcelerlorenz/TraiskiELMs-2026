import { useEffect, useState } from "react";
import { ArrowLeft, BookOpenCheck } from "lucide-react";
import schoolLogo from "../../../PHOTO/optimized/logo.webp";
import API from "../../utils/api";
import { defaultRetention, legalDocuments, noticeDate, retentionBullets } from "../../utils/legalDocuments";


function LegalInformationPage({ documentKey, onBack, publicAccess = false }) {
  const document = legalDocuments[documentKey] ?? legalDocuments["Privacy Notice"];
  const Icon = document.icon;
  const [retention, setRetention] = useState(defaultRetention);

  useEffect(() => {
    API.get("/auth/privacy")
      .then((response) => setRetention({ ...defaultRetention, ...response.data.data.retention }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [documentKey]);

  return (
    <div
      className={
        publicAccess
          ? "min-h-screen bg-[#f5f0e9] px-3 py-4 text-stone-800 sm:px-6 sm:py-8"
          : "text-stone-800"
      }
    >
      <div className="mx-auto w-full max-w-5xl space-y-5">
        {publicAccess && (
          <header className="flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={schoolLogo}
                alt="SRTVHS logo"
                className="h-12 w-12 shrink-0 object-contain"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold uppercase tracking-[0.16em] text-school-red">
                  TraiSki Learning Management System
                </p>
                <p className="truncate text-sm font-semibold text-stone-700">
                  San Rafael Technological and Vocational High School
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="flex shrink-0 items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm font-semibold text-stone-600 hover:bg-amber-50 hover:text-school-red"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back to login</span>
            </button>
          </header>
        )}

        <section className="relative overflow-hidden rounded-2xl bg-school-red text-white shadow-lg">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-school-gold/20" />
          <div className="relative px-5 py-6 sm:px-8 sm:py-8">
            {!publicAccess && (
              <button
                type="button"
                onClick={onBack}
                className="mb-5 flex items-center gap-2 text-sm font-semibold text-red-100 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" /> Back to Help & Support
              </button>
            )}
            <div className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15 text-amber-100">
                <Icon className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-100">
                  {document.eyebrow}
                </p>
                <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
                  {document.title}
                </h1>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-red-100">
                  {document.description}
                </p>
                <p className="mt-3 text-xs font-medium text-red-100/90">
                  Last updated: {noticeDate}
                </p>
              </div>
            </div>
          </div>
          <div className="h-1.5 bg-school-gold" />
        </section>

        <main className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="border-b border-amber-200 bg-amber-50 px-5 py-4 sm:px-8">
            <div className="flex gap-3 text-sm leading-6 text-stone-700">
              <BookOpenCheck className="mt-0.5 h-5 w-5 shrink-0 text-school-red" />
              <p>
                These guidelines support responsible use of the TraiSki
                Learning Management System. The school administration may
                update official information when policies or services change.
              </p>
            </div>
          </div>
          <div className="divide-y divide-stone-100 px-5 sm:px-8">
            {document.sections.map((section, index) => (
              <section
                key={section.title}
                id={`section-${index + 1}`}
                className="scroll-mt-24 py-6 sm:py-7"
              >
                <h2 className="text-lg font-semibold text-stone-900 sm:text-xl">
                  {index + 1}. {section.title}
                </h2>
                {section.paragraphs?.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="mt-3 max-w-4xl text-sm leading-7 text-stone-600 sm:text-[0.975rem]"
                  >
                    {paragraph}
                  </p>
                ))}
                {(section.bullets || section.retention) && (
                  <ul className="mt-3 max-w-4xl space-y-2.5 pl-5 text-sm leading-6 text-stone-600 sm:text-[0.975rem]">
                    {(section.retention ? retentionBullets(retention) : section.bullets).map((bullet) => (
                      <li key={bullet} className="list-disc pl-1 marker:text-school-red">
                        {bullet}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

export default LegalInformationPage;
