import { useMemo, useState } from "react";
import { CheckCircle2, ChevronRight, Eye, Search } from "lucide-react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import { useTeacherData } from "../../contexts/teacherData";

function TeacherModules({ onOpenClass }) {
  const { teacherSubjects, getClassModules } = useTeacherData();
  const [query, setQuery] = useState("");
  const visibleSubjects = useMemo(
    () =>
      teacherSubjects.filter(
        (subject) =>
          !query.trim() ||
          subject.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [query, teacherSubjects],
  );

  return (
    <div className="space-y-5">
      <TeacherPageHeader
        eyebrow="Teaching resources"
        title="Modules"
        description="Review module coverage and open the correct class workspace to manage published learning materials."
      />
      <label className="flex max-w-xl items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
        <Search className="h-5 w-5 text-stone-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search assigned subjects"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
      </label>
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {visibleSubjects.map((subject) => {
          const modules = subject.sections.flatMap((section) =>
            getClassModules(subject, section).map((module) => ({ ...module, sectionName: section.name })),
          );
          const published = modules.filter((module) => module.published).length;
          return (
            <article
              key={subject.id}
              className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
            >
              <div className="relative h-36 overflow-hidden">
                <img
                  src={subject.image}
                  alt=""
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 text-white">
                  <h2 className="text-xl font-black">{subject.name}</h2>
                  <p className="mt-1 text-xs font-semibold text-white/80">
                    {published} of {modules.length} modules published
                  </p>
                </div>
              </div>
              <div className="space-y-2 p-4">
                {modules.map((module) => (
                  <div
                    key={module.id}
                    className="flex items-center gap-3 rounded-xl bg-stone-50 px-4 py-3"
                  >
                    <span
                      className={`grid h-9 w-9 place-items-center rounded-lg ${module.published ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-500"}`}
                    >
                      {module.published ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-sm text-stone-800">
                        {module.number}. {module.title}
                      </b>
                      <span className="text-xs text-stone-500">
                        {module.gradingPeriod} • {module.sectionName} • {module.lessons.length} learning items
                      </span>
                    </span>
                    <span className="text-[10px] font-black uppercase text-stone-400">
                      {module.published ? "Published" : "Draft"}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-stone-100 px-4 py-4">
                <p className="mb-2 text-xs font-black uppercase tracking-wider text-school-red">
                  Manage by section
                </p>
                <div className="flex flex-wrap gap-2">
                  {subject.sections.map((section) => (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => onOpenClass(subject, section, "Modules")}
                      className="flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-2 text-xs font-black text-stone-700 hover:border-school-red/40 hover:bg-amber-50 hover:text-school-red"
                    >
                      {section.name}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}

export default TeacherModules;
