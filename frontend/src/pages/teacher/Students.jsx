import { useMemo, useState } from "react";
import { ChevronRight, Search, UsersRound } from "lucide-react";
import TeacherPageHeader from "../../components/TeacherPageHeader";
import { EmptyState } from "../../components/UIFeedback";
import { useTeacherData } from "../../contexts/teacherData";

function TeacherStudents({ onOpenClass }) {
  const { teacherSubjects, getClassAssignments, getClassRoster } = useTeacherData();
  const [classId, setClassId] = useState(
    `${teacherSubjects[0].id}:${teacherSubjects[0].sections[0].id}`,
  );
  const [query, setQuery] = useState("");
  const [subjectId, sectionId] = classId.split(":").map(Number);
  const subject =
    teacherSubjects.find((item) => item.id === subjectId) ?? teacherSubjects[0];
  const section =
    subject.sections.find((item) => item.id === sectionId) ??
    subject.sections[0];
  const assignments = getClassAssignments(subject, section);
  const students = useMemo(
    () =>
      getClassRoster(section).map((student) => {
        const records = assignments.map((assignment) =>
          assignment.submissions.find((item) => item.id === student.user_id),
        );
        return {
          id: student.user_id,
          name: student.name,
          missing: records.filter((item) => item?.status === "Missing").length,
          graded: records.filter((item) => item?.status === "Graded").length,
        };
      }),
    [assignments, getClassRoster, section],
  );
  const visibleStudents = students.filter(
    (student) =>
      !query.trim() ||
      student.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="space-y-5">
      <TeacherPageHeader
        eyebrow="Class rosters"
        title="Students"
        description="Select a handled class to review its roster and current assignment standing."
        action={
          <div className="rounded-xl border border-white/20 bg-white/10 px-5 py-3">
            <b className="block text-2xl">{section.students}</b>
            <span className="text-xs text-red-100">
              Students in selected class
            </span>
          </div>
        }
      />
      <section className="rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="grid grid-cols-1 gap-3 border-b border-stone-100 p-4 md:grid-cols-[300px_minmax(0,1fr)_auto]">
          <select
            value={classId}
            onChange={(event) => setClassId(event.target.value)}
            className="rounded-xl border border-stone-200 bg-white px-3 py-3 text-sm font-bold text-stone-700"
          >
            {teacherSubjects.flatMap((item) =>
              item.sections.map((classSection) => (
                <option
                  key={`${item.id}:${classSection.id}`}
                  value={`${item.id}:${classSection.id}`}
                >
                  {item.name} — {classSection.name}
                </option>
              )),
            )}
          </select>
          <label className="flex items-center gap-3 rounded-xl bg-stone-100 px-4 py-3">
            <Search className="h-4 w-4 text-stone-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search student name"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => onOpenClass(subject, section, "Students")}
            className="rounded-xl bg-school-red px-4 py-3 text-sm font-black text-white hover:bg-school-red-dark"
          >
            Open full roster
          </button>
        </div>
        <div className="hidden grid-cols-[minmax(0,1fr)_170px_130px_130px_24px] bg-stone-50 px-5 py-3 text-xs font-black uppercase tracking-wider text-stone-400 md:grid">
          <span>Student</span>
          <span>Class</span>
          <span>Graded</span>
          <span>Missing</span>
          <span />
        </div>
        <div className="divide-y divide-stone-100">
          {visibleStudents.map((student) => (
            <button
              key={student.id}
              type="button"
              onClick={() => onOpenClass(subject, section, "Students")}
              className="group grid grid-cols-1 w-full gap-2 px-4 py-4 text-left hover:bg-amber-50 sm:px-5 md:grid-cols-[minmax(0,1fr)_170px_130px_130px_24px] md:items-center"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-school-red text-xs font-black text-white">
                  {student.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </span>
                <b className="truncate text-sm text-stone-800">
                  {student.name}
                </b>
              </span>
              <span className="text-sm text-stone-500">
                <span className="font-semibold text-stone-400 md:hidden">
                  Class: {" "}
                </span>
                {section.name}
              </span>
              <span className="text-sm font-bold text-emerald-700">
                <span className="font-semibold text-stone-400 md:hidden">
                  Graded: {" "}
                </span>
                {student.graded} of {assignments.length}
              </span>
              <span
                className={`text-sm font-black ${student.missing ? "text-school-red" : "text-stone-400"}`}
              >
                <span className="font-semibold text-stone-400 md:hidden">
                  Missing: {" "}
                </span>
                {student.missing}
              </span>
              <ChevronRight className="h-4 w-4 text-stone-300 group-hover:text-school-red" />
            </button>
          ))}
        </div>
        {!visibleStudents.length && <EmptyState icon={UsersRound} title={students.length ? "No students match your search" : "No students enrolled"} description={students.length ? "Clear the search to view the full class list." : "Students will appear here after they are enrolled in this class."} />}
      </section>
    </div>
  );
}

export default TeacherStudents;
