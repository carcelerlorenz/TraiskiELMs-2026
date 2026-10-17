import {
  BookOpen,
  ChevronRight,
  CircleHelp,
  FileStack,
  GraduationCap,
  ImageUp,
  Megaphone,
  School,
  ShieldCheck,
  UserPlus,
  UsersRound,
} from "lucide-react";
import {
  AdminPageHeader,
  AdminStatCard,
  AdminStatusBadge,
} from "../../components/admin/AdminUI";

function AdminDashboard({ store, onNavigate }) {
  const students = store.users.filter((user) => user.role === "Student");
  const teachers = store.users.filter((user) => user.role === "Teacher");
  const activeModules = store.content.filter(
    (item) => item.type === "Module" && item.status === "Visible",
  ).length;
  const pendingConcerns = store.concerns.filter(
    (item) => item.status !== "Resolved",
  ).length;
  const stats = [
    ["Student Accounts", students.length, UsersRound, "User Management"],
    ["Teacher Accounts", teachers.length, GraduationCap, "User Management"],
    ["Subjects / Classes", `${store.subjects.length} / ${store.classes.length}`, School, "Classes & Subjects"],
    ["Active Modules", activeModules, BookOpen, "Content Monitoring"],
    ["Pending Concerns", pendingConcerns, CircleHelp, "Help & Support"],
  ];
  const quickActions = [
    ["Add user account", "Create a student or teacher account", UserPlus, "User Management"],
    ["Manage classes", "Assign teachers and update rosters", School, "Classes & Subjects"],
    ["Post announcement", "Send an update to a selected audience", Megaphone, "Announcements"],
    ["Review reports", "Moderate reported Peer Learning content", ShieldCheck, "Peer Moderation"],
  ];

  const photoRequests = store.photoRequests.length;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow="System administration"
        title="Admin Dashboard"
        description="Monitor portal activity, manage academic records, and respond to concerns from one workspace."
        action={
          <div className="rounded-xl border border-white/20 bg-white/10 px-5 py-3">
            <b className="flex items-center gap-2 text-sm">
              <ShieldCheck className="h-5 w-5 text-amber-200" />
              School administration
            </b>
            <span className="mt-1 block text-xs text-red-100">
              Academic operations overview
            </span>
          </div>
        }
      />

      {photoRequests > 0 && (
        <button
          type="button"
          onClick={() => onNavigate("User Management")}
          className="flex w-full items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-left shadow-sm transition hover:border-school-red/40"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-school-red">
            <ImageUp className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <b className="block text-stone-900">
              {photoRequests} profile {photoRequests === 1 ? "photo is" : "photos are"} waiting for approval
            </b>
            <span className="text-sm text-stone-500">Review them in User Management.</span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-stone-400" />
        </button>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map(([label, value, Icon, page]) => (
          <AdminStatCard
            key={label}
            label={label}
            value={value}
            icon={Icon}
            onClick={() => onNavigate(page)}
          />
        ))}
      </section>

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
        <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <header className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Audit trail</p>
              <h2 className="mt-1 text-xl font-semibold text-stone-900">Recent activities</h2>
            </div>
            <button type="button" onClick={() => onNavigate("Reports & Logs")} className="text-sm font-semibold text-school-red hover:underline">
              View all
            </button>
          </header>
          <div className="divide-y divide-stone-100">
            {store.logs.slice(0, 6).map((log) => (
              <div key={log.id} className="flex items-start gap-3 px-5 py-4">
                <span className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red">
                  <FileStack className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-stone-800">{log.action}</p>
                    <AdminStatusBadge value={log.category} />
                  </div>
                  <p className="mt-1 truncate text-sm text-stone-600">{log.target}</p>
                  <p className="mt-1 text-xs text-stone-400">{log.actor} • {log.timestamp}</p>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <header className="border-b border-stone-100 px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Shortcuts</p>
            <h2 className="mt-1 text-xl font-semibold text-stone-900">Quick actions</h2>
          </header>
          <div className="space-y-2 p-3">
            {quickActions.map(([title, text, Icon, page]) => (
              <button key={title} type="button" onClick={() => onNavigate(page)} className="group flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-amber-50">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-school-red group-hover:bg-school-gold/20">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-sm font-semibold text-stone-800">{title}</b>
                  <span className="mt-0.5 block text-xs text-stone-500">{text}</span>
                </span>
                <ChevronRight className="h-4 w-4 text-stone-300 group-hover:text-school-red" />
              </button>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}

export default AdminDashboard;
