import {
  BookOpen,
  ChevronRight,
  CircleHelp,
  Cloud,
  EyeOff,
  FileStack,
  GraduationCap,
  ListChecks,
  Megaphone,
  School,
  ShieldCheck,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  AdminPageHeader,
  AdminStatCard,
  AdminStatusBadge,
} from "../../components/admin/AdminUI";
import SubmissionsBySubject from "./SubmissionsBySubject";
import StorageCard from "./StorageCard";
import { adminRequests } from "../../utils/adminApi";

function AdminDashboard({ store, onNavigate }) {
  // Cloud storage: null while loading, "failed" when it could not be read.
  const [storage, setStorage] = useState(null);
  useEffect(() => {
    adminRequests.storage().then(setStorage, () => setStorage("failed"));
  }, []);
  // Storage near its limit goes first in "Needs your attention".
  const storageAlert = storage && storage !== "failed" && storage.level !== "ok" ? storage : null;
  const students = store.users.filter((user) => user.role === "Student");
  const teachers = store.users.filter((user) => user.role === "Teacher");
  const activeModules = store.content.filter(
    (item) => item.type === "Module" && item.status === "Visible",
  ).length;
  const pendingConcerns = store.concerns.filter(
    (item) => item.status !== "Resolved",
  ).length;
  const stats = [
    ["Student accounts", students.length, UsersRound, "User Management"],
    ["Teacher accounts", teachers.length, GraduationCap, "User Management"],
    ["Subjects / classes", `${store.subjects.filter((subject) => subject.status === "Active").length} / ${store.classes.filter((item) => item.status === "Active").length}`, School, "Classes & Subjects"],
    ["Active modules", activeModules, BookOpen, "Content Monitoring"],
    ["Open help requests", pendingConcerns, CircleHelp, "Help & Support"],
  ];
  const quickActions = [
    ["Add user account", "Create a student or teacher account", UserPlus, "User Management"],
    ["Manage classes", "Assign teachers and update rosters", School, "Classes & Subjects"],
    ["Post announcement", "Send an update to a selected audience", Megaphone, "Announcements"],
    ["Review reports", "Moderate reported Peer Learning content", ShieldCheck, "Peer Moderation"],
  ];

  // Everything waiting for the admin, each with where to deal with it. Items
  // with nothing waiting are left out.
  const isActive = (user) => user.status === "Active";
  const attention = [
    [pendingConcerns, "help request to answer", "help requests to answer", CircleHelp, "Help & Support", "Answer"],
    [store.peerPosts.filter((post) => post.status === "Waiting for approval").length,
      "Peer Learning post to approve", "Peer Learning posts to approve", ShieldCheck, "Peer Moderation", "Review"],
    [store.peerPosts.filter((post) => post.reports > 0 || post.comments.some((comment) => (comment.reportEntries ?? []).some((report) => report.status !== "Resolved"))).length,
      "reported Peer Learning discussion", "reported Peer Learning discussions", ShieldCheck, "Peer Moderation", "Check"],
    [store.content.filter((item) => item.status === "Hidden").length, "hidden module or assignment to review", "hidden modules or assignments to review", EyeOff, "Content Monitoring", "Review"],
    [students.filter((user) => isActive(user) && user.className === "Not enrolled").length, "student not in any class yet", "students not in any class yet", UsersRound, "Classes & Subjects", "Assign"],
    [teachers.filter((user) => isActive(user) && /No classes yet/.test(user.className)).length, "teacher with no class yet", "teachers with no class yet", GraduationCap, "Classes & Subjects", "Assign"],
  ].filter(([count]) => count > 0);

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

      <section className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
        <header className="flex flex-wrap items-center gap-3 border-b border-amber-200 bg-amber-50 px-5 py-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-school-red">
            <ListChecks className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Start here</p>
            <h2 className="text-xl font-semibold text-stone-900">Needs your attention</h2>
          </div>
        </header>
        {storageAlert && (
          <button type="button" onClick={() => onNavigate("Audit Logs")} className={`group flex w-full items-center gap-3 border-b border-stone-100 px-5 py-3.5 text-left ${storageAlert.level === "critical" ? "bg-red-50 hover:bg-red-100" : "hover:bg-amber-50"}`}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-red-50 text-school-red">
              <Cloud className="h-4.5 w-4.5" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-sm text-stone-900">Cloud storage is {storageAlert.percent}% full</b>
              <span className="block text-xs text-stone-500">Ask to remove old backups on the Cloud storage card below</span>
            </span>
            <span className="shrink-0 rounded-lg bg-school-red px-3 py-1.5 text-xs font-semibold text-white group-hover:bg-school-red-dark">View</span>
          </button>
        )}
        {attention.length === 0 && !storageAlert ? (
          <p className="flex items-center gap-3 px-5 py-5 text-sm text-stone-600">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            You're all caught up. Nothing is waiting for you right now.
          </p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {attention.map(([count, one, many, Icon, page, action]) => (
              <li key={one}>
                <button type="button" onClick={() => onNavigate(page)} className="group flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-amber-50">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-red-50 text-school-red">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block text-sm text-stone-900">{count} {count === 1 ? one : many}</b>
                    <span className="block text-xs text-stone-500">{page}</span>
                  </span>
                  <span className="shrink-0 rounded-lg bg-school-red px-3 py-1.5 text-xs font-semibold text-white group-hover:bg-school-red-dark">{action}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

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

      <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
        <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <header className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-school-red">Audit trail</p>
              <h2 className="mt-1 text-xl font-semibold text-stone-900">Recent activities</h2>
            </div>
            <button type="button" onClick={() => onNavigate("Audit Logs")} className="text-sm font-semibold text-school-red hover:underline">
              View all
            </button>
          </header>
          <div className="divide-y divide-stone-100">
            {store.logs.slice(0, 5).map((log) => (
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

      <StorageCard status={storage} onNavigate={onNavigate} />

      <SubmissionsBySubject store={store} onNavigate={onNavigate} />
    </div>
  );
}

export default AdminDashboard;
