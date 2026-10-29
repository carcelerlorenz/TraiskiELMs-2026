import useAdminStore from "../../hooks/useAdminStore";
import { FeedbackBanner } from "../../components/UIFeedback";
import AdminDashboard from "./Dashboard";
import UserManagement from "./UserManagement";
import ClassesSubjects from "./ClassesSubjects";
import ContentMonitoring from "./ContentMonitoring";
import Announcements from "./Announcements";
import DashboardSlidesAdmin from "./DashboardSlidesAdmin";
import SystemSettings from "./SystemSettings";
import { savedUserIsOwner } from "../../utils/savedUser";
import AdminHelpSupport from "./HelpSupport";
import ReportsLogs from "./ReportsLogs";
import AuditLogs from "./AuditLogs";
import ArchivedClassesSubjects from "./ArchivedClassesSubjects";
import ArchivedAccounts from "./ArchivedAccounts";
import GradingPeriods from "./GradingPeriods";
import PeerModeration from "./PeerModeration";

function AdminPage({ activePage, onNavigate, store }) {
  if (activePage === "User Management") return <UserManagement store={store} onNavigate={onNavigate} />;
  if (activePage === "Classes & Subjects") return <ClassesSubjects store={store} />;
  if (activePage === "Grading Periods") return <GradingPeriods />;
  if (activePage === "Content Monitoring") return <ContentMonitoring store={store} />;
  if (activePage === "Announcements") return <Announcements store={store} />;
  if (activePage === "Dashboard Slides") return <DashboardSlidesAdmin />;
  if (activePage === "System Settings" && savedUserIsOwner()) return <SystemSettings />;
  if (activePage === "Peer Moderation") return <PeerModeration store={store} />;
  if (activePage === "Help & Support") return <AdminHelpSupport store={store} onNavigate={onNavigate} />;
  if (activePage === "Reports") return <ReportsLogs store={store} />;
  if (activePage === "Audit Logs") return <AuditLogs store={store} />;
  if (activePage === "Archived Classes & Subjects") return <ArchivedClassesSubjects store={store} />;
  if (activePage === "Archived Accounts") return <ArchivedAccounts store={store} />;

  return <AdminDashboard store={store} onNavigate={onNavigate} />;
}

function AdminShell({ activePage, onNavigate }) {
  const store = useAdminStore();

  return (
    <div className="space-y-5">
      {store.status.loading && (
        <FeedbackBanner type="info">Loading data from the database...</FeedbackBanner>
      )}
      {store.status.error && (
        <FeedbackBanner type="error">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {store.status.error}
            <button type="button" onClick={() => store.reload()} className="font-semibold underline">
              Try again
            </button>
          </span>
        </FeedbackBanner>
      )}
      <AdminPage activePage={activePage} onNavigate={onNavigate} store={store} />
    </div>
  );
}

export default AdminShell;
