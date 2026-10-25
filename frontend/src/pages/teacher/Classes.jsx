import { useState } from "react";
import {
  BookOpen,
  ChevronRight,
  Clock3,
  ClipboardCheck,
  UsersRound,
} from "lucide-react";
import { useTeacherData } from "../../contexts/teacherData";
import { plural } from "../../utils/plural";

function Classes({
  onOpenClass,
  initialSubjectId,
  initialSectionId,
}) {
  const { teacherSubjects } = useTeacherData();
  const initialSubject =
    teacherSubjects.find((item) => item.id === initialSubjectId) ??
    teacherSubjects[0];
  const initialSection =
    initialSubject.sections.find((item) => item.id === initialSectionId) ??
    initialSubject.sections[0];
  const [subjectId, setSubjectId] = useState(initialSubject.id);
  const [sectionId, setSectionId] = useState(initialSection.id);
  const subject =
    teacherSubjects.find((item) => item.id === subjectId) ?? teacherSubjects[0];
  const section =
    subject.sections.find((item) => item.id === sectionId) ??
    subject.sections[0];
  const subjectPending = subject.pendingCount;
  const selectedPending = section.pending;
  const chooseSubject = (item) => {
    setSubjectId(item.id);
    setSectionId(item.sections[0].id);
  };

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl bg-school-red px-4 py-5 text-white shadow-lg sm:px-8 sm:py-7">
        <div className="absolute -right-12 -top-20 h-56 w-56 rounded-full bg-school-gold/20" />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-100">
            Teaching
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">My Classes</h1>
          <p className="mt-2 text-sm text-red-100">
            Choose a subject, then select one of the sections you handle.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
        <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="border-b border-stone-100 px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
              Subjects
            </p>
            <h2 className="mt-1 text-lg font-semibold text-stone-900">
              Assigned classes
            </h2>
          </div>
          <div className="space-y-2 p-3">
            {teacherSubjects.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => chooseSubject(item)}
                className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${subject.id === item.id ? "bg-school-red text-white shadow-sm" : "hover:bg-amber-50"}`}
              >
                <img
                  src={item.image}
                  alt=""
                  className="h-14 w-20 shrink-0 rounded-lg object-cover"
                />
                <span className="min-w-0 flex-1">
                  <b
                    className={`block truncate text-sm ${subject.id === item.id ? "text-white" : "text-stone-900"}`}
                  >
                    {item.name}
                  </b>
                  <span
                    className={`mt-1 block text-xs ${subject.id === item.id ? "text-red-100" : "text-stone-500"}`}
                  >
                    {plural(item.sections.length, "section")} • {plural(item.studentCount, "student")}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0" />
              </button>
            ))}
          </div>
        </article>

        <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="relative h-48 overflow-hidden">
            <img
              src={subject.image}
              alt=""
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-200">
                {subject.code}
              </p>
              <h2 className="mt-1 text-2xl font-semibold">{subject.name}</h2>
              <p className="mt-1 text-sm text-white/80">
                {plural(subject.sections.length, "section")} • {plural(subject.studentCount, "student")} • {subjectPending} to grade
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                Select a section
              </p>
              <div className="mt-3 space-y-2">
                {subject.sections.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSectionId(item.id);
                      onOpenClass(subject, item);
                    }}
                    className={`group flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition ${section.id === item.id ? "border-school-red bg-red-50" : "border-stone-200 hover:border-school-red/40 hover:bg-amber-50"}`}
                  >
                    <span>
                      <b className="block text-base text-stone-900">
                        {item.name}
                      </b>
                      <span className="mt-1 flex items-center gap-1 text-xs text-stone-500">
                        <Clock3 className="h-3.5 w-3.5" />
                        {item.schedule}
                      </span>
                    </span>
                    <span className="flex items-center gap-3 text-right">
                      <span>
                        <b className="block text-sm text-school-red">
                          {item.students}
                        </b>
                        <span className="text-xs text-stone-500">
                          students
                        </span>
                      </span>
                      <ChevronRight className="h-4 w-4 text-stone-300 transition group-hover:translate-x-0.5 group-hover:text-school-red" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <aside className="rounded-xl border border-stone-200 bg-stone-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                Selected section
              </p>
              <h3 className="mt-2 text-xl font-semibold text-stone-900">
                {section.name}
              </h3>
              <div className="mt-4 space-y-3">
                <Info
                  icon={UsersRound}
                  title={plural(section.students, "student")}
                  text="Currently enrolled"
                />
                <Info
                  icon={ClipboardCheck}
                  title={`${selectedPending} submissions`}
                  text="Waiting for grading"
                />
                <Info
                  icon={BookOpen}
                  title="Active class"
                  text={section.schedule}
                />
              </div>
              <div className="mt-5 grid gap-2">
                <button
                  type="button"
                  onClick={() => onOpenClass(subject, section)}
                  className="rounded-lg bg-school-red px-3 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark"
                >
                  Open class workspace
                </button>
                <button
                  type="button"
                  onClick={() => onOpenClass(subject, section, "Assignments")}
                  className="rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-school-red hover:bg-amber-50"
                >
                  View assignments
                </button>
              </div>
            </aside>
          </div>
        </article>
      </section>
    </div>
  );
}

function Info({ icon: Icon, title, text }) {
  return (
    <div className="flex items-center gap-3">
      <Icon className="h-5 w-5 shrink-0 text-school-red" />
      <span>
        <b className="block text-sm text-stone-800">{title}</b>
        <span className="text-xs text-stone-500">{text}</span>
      </span>
    </div>
  );
}

export default Classes;
