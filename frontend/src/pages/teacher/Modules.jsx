import { useEffect, useMemo, useState } from "react";
import { BookOpen, CheckCircle2, ChevronDown, ChevronRight, Eye, Search } from "lucide-react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import { EmptyState } from "../../components/UIFeedback";
import { useTeacherData } from "../../contexts/teacherData";
import { currentGradingPeriod, gradingPeriods } from "../../utils/teacherApi";
import useRememberedState from "../../hooks/useRememberedState";
import { plural } from "../../utils/plural";
import { savedUser } from "../../utils/savedUser";

const allValue = "all";

// open subject cards, saved per teacher
const openSubjectsKey = () => `traiski-modules-open:${savedUser()?.user_id ?? "guest"}`;
function readOpenSubjects() {
  try {
    const saved = JSON.parse(localStorage.getItem(openSubjectsKey()) ?? "[]");
    return Array.isArray(saved) ? saved.map(String) : [];
  } catch {
    return [];
  }
}

function TeacherModules({ onOpenClass }) {
  const { teacherSubjects, getClassModules, isTermHidden } = useTeacherData();
  // Remembered, so opening a class and coming back keeps the same view.
  const [query, setQuery] = useRememberedState("modules.query", "");
  const [savedSubject, setSubjectFilter] = useRememberedState("modules.subject", allValue);
  const [savedSection, setSectionFilter] = useRememberedState("modules.section", allValue);
  // Opens on today's quarter (the admin's dates); a period no longer in use falls back to it.
  const [savedPeriod, setPeriodFilter] = useRememberedState("modules.period", currentGradingPeriod());
  const periodFilter = savedPeriod === allValue || gradingPeriods.includes(savedPeriod) ? savedPeriod : currentGradingPeriod();
  const [statusFilter, setStatusFilter] = useRememberedState("modules.status", allValue);
  // A remembered subject or section the teacher no longer has shows everything.
  const subjectFilter = teacherSubjects.some((subject) => String(subject.id) === savedSubject) ? savedSubject : allValue;

  // Sections offered in the section dropdown: those of the chosen subject, or
  // every section the teacher handles.
  const sectionOptions = useMemo(() => {
    const subjects = subjectFilter === allValue
      ? teacherSubjects
      : teacherSubjects.filter((subject) => String(subject.id) === subjectFilter);
    return [...new Set(subjects.flatMap((subject) => subject.sections.map((section) => section.name)))].sort();
  }, [subjectFilter, teacherSubjects]);
  const sectionFilter = sectionOptions.includes(savedSection) ? savedSection : allValue;

  const search = query.trim().toLowerCase();
  const visibleSubjects = useMemo(
    () =>
      teacherSubjects
        .filter((subject) => subjectFilter === allValue || String(subject.id) === subjectFilter)
        .map((subject) => {
          const sections = subject.sections.filter(
            (section) => sectionFilter === allValue || section.name === sectionFilter,
          );
          const allModules = sections.flatMap((section) =>
            getClassModules(subject, section).map((module) => ({
              ...module,
              section,
              sectionName: section.name,
              termHidden: isTermHidden(section, module.gradingPeriod),
            })),
          );
          const subjectMatches = !search || subject.name.toLowerCase().includes(search);
          const modules = allModules.filter(
            (module) =>
              (periodFilter === allValue || module.gradingPeriod === periodFilter) &&
              (statusFilter === allValue || (statusFilter === "published") === Boolean(module.published)) &&
              (subjectMatches || module.title.toLowerCase().includes(search)),
          );
          return { subject, sections, modules, published: allModules.filter((module) => module.published).length, total: allModules.length };
        })
        .filter((entry) => entry.sections.length > 0 && entry.modules.length > 0),
    [getClassModules, isTermHidden, periodFilter, search, sectionFilter, statusFilter, subjectFilter, teacherSubjects],
  );
  const shownCount = visibleSubjects.reduce((total, entry) => total + entry.modules.length, 0);
  const filtered = search || [subjectFilter, sectionFilter, periodFilter, statusFilter].some((value) => value !== allValue);

  // While filtering, every matching subject is open unless closed by hand.
  const [openSubjects, setOpenSubjects] = useState(readOpenSubjects);
  useEffect(() => {
    try {
      localStorage.setItem(openSubjectsKey(), JSON.stringify(openSubjects));
    } catch {
      // storage blocked: cards just start closed next time
    }
  }, [openSubjects]);
  const filterKey = JSON.stringify([search, subjectFilter, sectionFilter, periodFilter, statusFilter]);
  const [closedWhileFiltered, setClosedWhileFiltered] = useState({ key: "", ids: [] });
  const closedNow = closedWhileFiltered.key === filterKey ? closedWhileFiltered.ids : [];
  const isOpen = (id) => (filtered ? !closedNow.includes(String(id)) : openSubjects.includes(String(id)));
  const toggleSubject = (id) => {
    const key = String(id);
    if (filtered) {
      setClosedWhileFiltered({
        key: filterKey,
        ids: closedNow.includes(key) ? closedNow.filter((item) => item !== key) : [...closedNow, key],
      });
    } else {
      setOpenSubjects((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
    }
  };

  const clearFilters = () => {
    setQuery("");
    setSubjectFilter(allValue);
    setSectionFilter(allValue);
    setPeriodFilter(allValue);
    setStatusFilter(allValue);
  };

  return (
    <div className="space-y-5">
      <TeacherPageHeader
        eyebrow="Teaching resources"
        title="Modules"
        description="Review module coverage and open the correct class workspace to manage published learning materials."
      />
      <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <label className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-2.5">
          <Search className="h-5 w-5 shrink-0 text-stone-400" />
          <input maxLength={100}
            id="module-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search subjects or module titles"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <FilterSelect
            id="module-subject"
            label="Subject"
            value={subjectFilter}
            onChange={(value) => {
              setSubjectFilter(value);
              setSectionFilter(allValue);
            }}
          >
            <option value={allValue}>All subjects</option>
            {teacherSubjects.map((subject) => (
              <option key={subject.id} value={String(subject.id)}>{subject.name}</option>
            ))}
          </FilterSelect>
          <FilterSelect id="module-section" label="Class / Section" value={sectionFilter} onChange={setSectionFilter}>
            <option value={allValue}>All sections</option>
            {sectionOptions.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </FilterSelect>
          <FilterSelect id="module-period" label="Grading period" value={periodFilter} onChange={setPeriodFilter}>
            <option value={allValue}>All periods</option>
            {gradingPeriods.map((period) => (
              <option key={period} value={period}>{period}</option>
            ))}
          </FilterSelect>
          <FilterSelect id="module-status" label="Status" value={statusFilter} onChange={setStatusFilter}>
            <option value={allValue}>Published and draft</option>
            <option value="published">Published only</option>
            <option value="draft">Draft only</option>
          </FilterSelect>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-stone-500">
          <span>
            Showing {shownCount} {shownCount === 1 ? "module" : "modules"}
            {visibleSubjects.length > 0 && ` in ${visibleSubjects.length} ${visibleSubjects.length === 1 ? "subject" : "subjects"}`}
          </span>
          {filtered && (
            <button type="button" onClick={clearFilters} className="font-semibold text-school-red hover:underline">
              Clear filters
            </button>
          )}
        </div>
      </section>
      {visibleSubjects.length === 0 ? (
        <section className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <EmptyState
            icon={BookOpen}
            title={teacherSubjects.length ? "No modules match these filters" : "No classes assigned yet"}
            description={teacherSubjects.length
              ? "Try another subject, section or grading period, or clear the filters to see every module."
              : "Modules appear here once an administrator assigns you a class."}
            action={filtered && (
              <button type="button" onClick={clearFilters} className="rounded-xl bg-school-red px-4 py-2 text-sm font-bold text-white">
                Clear filters
              </button>
            )}
          />
        </section>
      ) : (
        <section className={`grid grid-cols-1 items-start gap-5 ${visibleSubjects.length > 1 ? "xl:grid-cols-2" : ""}`}>
          {visibleSubjects.map(({ subject, sections, modules, published, total }) => {
            const open = isOpen(subject.id);
            const panelId = `subject-modules-${subject.id}`;
            return (
            <article
              key={subject.id}
              className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
            >
              <div className="relative h-36 cursor-pointer overflow-hidden" onClick={() => toggleSubject(subject.id)}>
                <img
                  src={subject.image}
                  alt=""
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
                <div className="absolute bottom-4 left-5 right-16 text-white">
                  <h2 className="text-xl font-black">{subject.name}</h2>
                  <p className="mt-1 text-xs font-semibold text-white/80">
                    {published} of {plural(total, "module")} published
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    toggleSubject(subject.id);
                  }}
                  aria-expanded={open}
                  aria-controls={panelId}
                  aria-label={`${open ? "Hide" : "Show"} ${subject.name} modules`}
                  className="absolute bottom-3 right-4 grid h-9 w-9 place-items-center rounded-full bg-black/50 text-white ring-1 ring-white/30 backdrop-blur-sm transition hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-school-gold"
                >
                  <ChevronDown className={`h-5 w-5 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
                </button>
              </div>
              <div
                id={panelId}
                inert={!open}
                className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
              >
              <div className="min-h-0 overflow-hidden">
              <div className="space-y-2 p-4">
                {modules.map((module) => (
                  <button
                    type="button"
                    key={`${module.sectionName}-${module.id}`}
                    onClick={() => onOpenClass(subject, module.section, "Modules", module.id)}
                    className="flex w-full items-center gap-3 rounded-xl bg-stone-50 px-4 py-3 text-left transition hover:bg-amber-50 hover:ring-1 hover:ring-school-red/30"
                  >
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${module.published ? "bg-emerald-50 text-emerald-700" : "bg-stone-200 text-stone-500"}`}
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
                        {module.termHidden && " • Term hidden from students"}
                      </span>
                    </span>
                    <span className="text-xs font-black uppercase text-stone-400">
                      {module.published ? "Published" : "Draft"}
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-stone-300" />
                  </button>
                ))}
              </div>
              <div className="border-t border-stone-100 px-4 py-4">
                <p className="mb-2 text-xs font-black uppercase tracking-wider text-school-red">
                  Manage by section
                </p>
                <div className="flex flex-wrap gap-2">
                  {sections.map((section) => (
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
              </div>
              </div>
            </article>
            );
          })}
        </section>
      )}
    </div>
  );
}

function FilterSelect({ id, label, value, onChange, children }) {
  return (
    <label htmlFor={id} className="block min-w-0">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-500">
        {label}
      </span>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm font-medium text-stone-700 outline-none focus:border-school-red"
      >
        {children}
      </select>
    </label>
  );
}

export default TeacherModules;
