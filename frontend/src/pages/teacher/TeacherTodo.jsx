import { useMemo } from "react";
import { CalendarClock, ChevronDown, CircleAlert, CircleCheck, ClipboardCheck, Lightbulb } from "lucide-react";
import { useTeacherData } from "../../contexts/teacherData";
import { formatSchoolDate } from "../../utils/dateTime";

const dayMs = 24 * 60 * 60 * 1000;
const dueSoonDays = 3;
const missingLookbackDays = 14;

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
const formatDue = (time) =>
  formatSchoolDate(new Date(time), { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function waitingFor(time, now) {
  const days = Math.floor((now - time) / dayMs);
  return days <= 0 ? "waiting since today" : `oldest waiting ${plural(days, "day")}`;
}

// The teacher's To-do, styled like the student one: short rows that open into
// the assignments behind them. Each assignment opens that exact class.
// `openGroup` is controlled by the dashboard so the "To Grade" card can open it.
export default function TeacherTodo({ now, onOpenClass, onNavigate, openGroup, onOpenGroupChange, ref }) {
  const { teacherSubjects, getClassAssignments, profile } = useTeacherData();
  const needsPhoto = profile && !profile.avatar && !profile.pendingAvatar;

  const groups = useMemo(() => {
    const items = teacherSubjects.flatMap((subject) =>
      subject.sections.flatMap((section) =>
        getClassAssignments(subject, section).map((assignment) => ({
          subject,
          section,
          assignment,
          dueTime: assignment.dueDate ? new Date(assignment.dueDate).getTime() : null,
        })),
      ),
    );

    const toGrade = items
      .map((item) => {
        const waiting = item.assignment.submissions.filter(
          (submission) => submission.status === "Submitted" || submission.status === "Late",
        );
        const late = waiting.filter((submission) => submission.isLate).length;
        const oldest = Math.min(...waiting.map((submission) => submission.submittedAtTime || now));
        return {
          ...item,
          count: waiting.length,
          detail: `${late ? `${late} late · ` : ""}${waitingFor(oldest, now)}`,
          oldest,
        };
      })
      .filter((item) => item.count > 0)
      .sort((a, b) => a.oldest - b.oldest);

    const dueSoon = items
      .filter((item) => item.dueTime && item.dueTime >= now && item.dueTime <= now + dueSoonDays * dayMs && item.assignment.missing > 0)
      .sort((a, b) => a.dueTime - b.dueTime)
      .map((item) => ({ ...item, count: item.assignment.missing, detail: `due ${formatDue(item.dueTime)} · not submitted yet` }));

    const missing = items
      .filter((item) => item.dueTime && item.dueTime < now && item.dueTime >= now - missingLookbackDays * dayMs && item.assignment.missing > 0)
      .sort((a, b) => b.dueTime - a.dueTime)
      .map((item) => ({ ...item, count: item.assignment.missing, detail: `was due ${formatDue(item.dueTime)} · missing` }));

    const submissionsToGrade = toGrade.reduce((sum, item) => sum + item.count, 0);
    return [
      { key: "grade", icon: ClipboardCheck, label: `${plural(submissionsToGrade, "submission")} to grade`, items: toGrade },
      { key: "due", icon: CalendarClock, label: `${plural(dueSoon.length, "assignment")} due in ${dueSoonDays} days`, items: dueSoon },
      { key: "missing", icon: CircleAlert, label: `${plural(missing.length, "assignment")} with missing work`, items: missing },
    ].filter((group) => group.items.length > 0);
  }, [getClassAssignments, now, teacherSubjects]);

  return (
    <article ref={ref} className="scroll-mt-28 rounded-xl border border-stone-200 bg-stone-50 shadow-sm">
      <div className="flex items-center gap-2.5 border-b border-stone-100 px-4 py-3">
        <CircleCheck className="h-5 w-5 text-school-red" />
        <h2 className="text-lg font-semibold text-stone-900">To-do</h2>
      </div>

      <div className="divide-y divide-stone-100">
        {needsPhoto && (
          <button
            type="button"
            onClick={() => onNavigate("Profile")}
            className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-school-red transition-colors duration-200 hover:bg-amber-100"
          >
            <Lightbulb className="h-4 w-4 shrink-0" />
            Add a profile photo
          </button>
        )}

        {groups.map(({ key, icon: Icon, label, items }) => {
          const isOpen = openGroup === key;
          return (
            <div key={key}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onOpenGroupChange(isOpen ? null : key)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-school-red transition-colors duration-200 hover:bg-amber-100"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1">{label}</span>
                <ChevronDown className={`h-4 w-4 transition ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                <div className="max-h-72 divide-y divide-stone-100 overflow-y-auto border-t border-stone-100 bg-stone-50/70">
                  {items.map(({ subject, section, assignment, count, detail }) => (
                    <button
                      key={`${section.id}-${assignment.id}`}
                      type="button"
                      onClick={() => onOpenClass(subject, section, "Assignments", assignment.id)}
                      className="flex w-full items-center gap-3 py-2.5 pl-6 pr-4 text-left transition-colors duration-200 hover:bg-amber-100"
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-stone-400" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-stone-800">{assignment.title}</span>
                        <span className="block truncate text-xs text-stone-500">{subject.name} · {section.name}</span>
                        <span className="block truncate text-xs text-stone-400">{detail}</span>
                      </span>
                      <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-stone-200 px-1.5 text-xs font-bold text-stone-700">
                        {count}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {!needsPhoto && groups.length === 0 && (
          <p className="flex items-center gap-3 px-4 py-4 text-sm text-stone-500">
            <CircleCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            You're all caught up. Nothing to grade or follow up.
          </p>
        )}
      </div>
    </article>
  );
}
