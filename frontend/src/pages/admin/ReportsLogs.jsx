import { Activity, BarChart3, School, UsersRound } from "lucide-react";
import { useState } from "react";
import { AdminPageHeader, AdminStatCard } from "../../components/admin/AdminUI";
import TeachingActivity from "./TeachingActivity";
import LoginActivity from "./LoginActivity";
import { savedUserIsOwner } from "../../utils/savedUser";

// Reports: the school's numbers and teaching activity. Submissions by subject
// are on the Dashboard and the activity logs in Records > Audit Logs. The
// Super Admin also sees "Login Activity" (the server refuses others).
function ReportsLogs({ store }) {
  const owner = savedUserIsOwner();
  const [tab, setTab] = useState("overview");
  const activeUsers = store.users.filter((user) => user.status === "Active").length;
  const students = store.users.filter((user) => user.role === "Student").length;
  const assignmentContent = store.content.filter((item) => item.type === "Assignment" && item.progress != null);
  const assignmentProgress = assignmentContent.length
    ? Math.round(assignmentContent.reduce((sum, item) => sum + item.progress, 0) / assignmentContent.length)
    : 0;

  return (
    <div className="space-y-5">
      <AdminPageHeader eyebrow="Portal analytics" title="Reports" description="Enrollment, usage and class numbers, and how teachers are using TraiSki." />
      {owner && (
        <div role="tablist" aria-label="Reports" className="flex gap-1 rounded-xl border border-stone-200 bg-white p-1 sm:w-fit">
          {[["overview", "Overview"], ["logins", "Login Activity"]].map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold sm:flex-none ${tab === key ? "bg-school-red text-white" : "text-stone-600 hover:bg-stone-100"}`}>
              {label}
            </button>
          ))}
        </div>
      )}
      {owner && tab === "logins" ? <LoginActivity /> : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AdminStatCard label="Total enrollment" value={students} icon={UsersRound} />
            <AdminStatCard label="Active users" value={activeUsers} icon={Activity} note={`${store.users.length - activeUsers} archived accounts`} />
            <AdminStatCard label="Class count" value={store.classes.filter((item) => item.status === "Active").length} icon={School} />
            <AdminStatCard label="Submission rate" value={`${assignmentProgress}%`} icon={BarChart3} note="Students who turned in their assignments" />
          </section>
          <TeachingActivity />
        </>
      )}
    </div>
  );
}

export default ReportsLogs;
