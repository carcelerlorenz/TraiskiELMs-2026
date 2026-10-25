import { useState } from "react";
import {
  BadgeCheck,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  ChevronRight,
  Clock3,
  GraduationCap,
  Mail,
  Pencil,
  Phone,
  Save,
  School,
  UsersRound,
  X,
} from "lucide-react";
import { useTeacherData } from "../../contexts/teacherData";
import useCurrentTime from "../../hooks/useCurrentTime";
import { formatSchoolDate, getAcademicContext } from "../../utils/dateTime";
import { useUnsavedChanges } from "../../contexts/unsavedChanges";
import useDialogAccessibility from "../../hooks/useDialogAccessibility";
import { FeedbackBanner } from "../../components/UIFeedback";
import AuthenticatorSetup from "../../components/AuthenticatorSetup";
import { formatMobile, localMobile, toMobile } from "../../utils/phone";
import { plural } from "../../utils/plural";

const emptyProfile = { id: "", name: "", email: "", username: "", advisoryClass: "", phone: "", codeEmail: "", officeHours: "", bio: "", avatar: "" };

function getFacultyDetails(profile, teacherSubjects) {
  return [
    ["Username", profile.username || "—", BadgeCheck],
    ["School email", profile.email || "—", Mail],
    ["Handled subjects", teacherSubjects.map((subject) => subject.name).join(", ") || "None yet", GraduationCap],
    ["Class sections", [...new Set(teacherSubjects.flatMap((subject) => subject.sections.map((section) => section.name)))].sort().join(", ") || "None yet", School],
    ["Advisory class", profile.advisoryClass || "Not assigned", UsersRound],
    ["Role", "Faculty", BriefcaseBusiness],
  ];
}

function TeacherProfile({ onOpenClass }) {
  const {
    profile: loadedProfile,
    teacherSubjects,
    teacherDashboardStats,
    getTeacherScheduleForDate,
    actions,
  } = useTeacherData();
  const profile = loadedProfile ?? emptyProfile;
  const avatar = profile.avatar;
  const facultyDetails = getFacultyDetails(profile, teacherSubjects);
  const currentTime = useCurrentTime();
  const todaysSchedule = getTeacherScheduleForDate(currentTime);
  const academicContext = getAcademicContext(currentTime);
  const contact = {
    phone: profile.phone,
    codeEmail: profile.codeEmail ?? "",
    officeHours: profile.officeHours,
    bio: profile.bio,
  };
  const [draft, setDraft] = useState(contact);
  const [editing, setEditing] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState(null);
  const { dialogRef: profileDialogRef, initialFocusRef: profileCloseRef } =
    useDialogAccessibility(editing, () => setEditing(false));
  useUnsavedChanges(
    editing &&
      (draft.phone !== contact.phone ||
        draft.codeEmail !== contact.codeEmail ||
        draft.officeHours !== contact.officeHours ||
        draft.bio !== contact.bio),
  );
  const initials = profile.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "?";
  const sectionCount = teacherSubjects.reduce((total, subject) => total + subject.sections.length, 0);
  const submissionsToGrade = teacherDashboardStats.toGrade;

  const openProfileEditor = () => {
    setDraft(contact);
    setEditing(true);
  };

  const saveProfile = async () => {
    if (!/^9\d{9}$/.test(localMobile(draft.phone))) {
      setProfileFeedback({ type: "error", message: "Enter your mobile number: 10 digits after +63, starting with 9. Login codes are texted to it." });
      return;
    }
    if (draft.codeEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.codeEmail.trim())) {
      setProfileFeedback({ type: "error", message: "Enter a valid email for login codes, like name@gmail.com." });
      return;
    }
    try {
      await actions.saveProfile({ ...draft, phone: toMobile(localMobile(draft.phone)) });
      setProfileFeedback({ type: "success", message: "Profile changes saved successfully." });
      setEditing(false);
    } catch (error) {
      setProfileFeedback({ type: "error", message: error.message });
    }
  };

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl bg-school-red text-white shadow-lg">
        <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-school-gold/20 blur-2xl" />
        <div className="absolute -bottom-32 right-72 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col items-center gap-6 px-6 py-8 text-center sm:flex-row sm:px-8 sm:text-left">
          <span className="grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-school-gold bg-white text-3xl font-bold text-school-red shadow-xl">
            {avatar ? (
              <img
                src={avatar}
                alt={`${profile.name} profile`}
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start"><span className="rounded-full bg-white/15 px-3 py-1 text-xs font-black uppercase tracking-wider text-amber-100">Teacher Profile</span></div>
            <h1 className="mt-3 text-3xl font-black sm:text-4xl">{profile.name}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-red-100/90">{contact.bio || "Add a short bio from Edit profile."}</p>
          </div>
          <button type="button" onClick={openProfileEditor} className="flex shrink-0 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-black backdrop-blur-sm hover:bg-white/20"><Pencil className="h-4 w-4" />Edit profile</button>
        </div>
        <div className="h-1.5 bg-school-gold" />
      </section>

      {profileFeedback && (
        <FeedbackBanner
          type={profileFeedback.type}
          onDismiss={() => setProfileFeedback(null)}
        >
          {profileFeedback.message}
        </FeedbackBanner>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[[teacherSubjects.length, "Handled subjects", BookOpen], [sectionCount, "Class sections", School], [teacherDashboardStats.totalStudents, "Total learners", UsersRound], [submissionsToGrade, "Submissions to grade", BadgeCheck]].map(([value, label, Icon]) => <article key={label} className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-amber-50 text-school-red"><Icon className="h-6 w-6" /></span><div><p className="text-2xl font-black text-stone-900">{value}</p><p className="text-sm text-stone-500">{label}</p></div></article>)}
      </section>

      <section className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1fr)_380px]">
        <main className="space-y-5">
          <article className="rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-100 px-5 py-4 sm:px-6"><p className="text-xs font-black uppercase tracking-wider text-school-red">Faculty record</p><h2 className="mt-1 text-xl font-black text-stone-900">Professional information</h2></div>
            <div className="grid grid-cols-1 gap-px bg-stone-100 sm:grid-cols-2">{facultyDetails.map(([label, value, Icon]) => <div key={label} className="flex items-start gap-3 bg-white p-5"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red"><Icon className="h-5 w-5" /></span><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wide text-stone-400">{label}</p><p className="mt-1 break-words text-sm font-black text-stone-800">{value}</p></div></div>)}</div>
          </article>

          <article className="rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-100 px-5 py-4 sm:px-6"><p className="text-xs font-black uppercase tracking-wider text-school-red">Teaching load</p><h2 className="mt-1 text-xl font-black text-stone-900">Assigned subjects and sections</h2></div>
            <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-2">{teacherSubjects.map((subject) => <article key={subject.id} className="overflow-hidden rounded-xl border border-stone-200"><div className="relative h-28 overflow-hidden"><img src={subject.image} alt="" className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent" /><div className="absolute bottom-3 left-4 right-4"><h3 className="font-black text-white">{subject.name}</h3><p className="mt-1 text-xs text-white/75">{plural(subject.studentCount, "enrollment")} across {plural(subject.sections.length, "section")}</p></div></div><div className="space-y-2 p-3">{subject.sections.map((section) => <button key={section.id} type="button" onClick={() => onOpenClass(subject, section)} className="group flex w-full items-center justify-between rounded-lg bg-stone-50 px-3 py-2.5 text-left hover:bg-amber-50"><span><b className="block text-sm text-stone-800">{section.name}</b><span className="text-xs text-stone-500">{section.schedule}</span></span><ChevronRight className="h-4 w-4 text-stone-300 group-hover:text-school-red" /></button>)}</div></article>)}</div>
          </article>
        </main>

        <aside className="space-y-5">
          <article className="rounded-2xl border border-stone-200 bg-white shadow-sm"><div className="border-b border-stone-100 px-5 py-4"><p className="text-xs font-black uppercase tracking-wider text-school-red">Contact availability</p><h2 className="mt-1 text-lg font-black text-stone-900">Faculty contact</h2></div><div className="space-y-4 p-5"><p className="flex gap-3 text-sm text-stone-600"><Phone className="h-5 w-5 shrink-0 text-school-red" /><span><b className="block text-stone-800">Contact number</b>{contact.phone ? formatMobile(contact.phone) : "Not set"}</span></p><p className="flex gap-3 text-sm text-stone-600"><Clock3 className="h-5 w-5 shrink-0 text-school-red" /><span><b className="block text-stone-800">Consultation hours</b>{contact.officeHours || "Not set"}</span></p><p className="flex gap-3 text-sm text-stone-600"><Mail className="h-5 w-5 shrink-0 text-school-red" /><span className="min-w-0"><b className="block text-stone-800">School email</b><span className="break-all">{profile.email || "—"}</span></span></p></div></article>
          <article className="rounded-2xl border border-amber-200 bg-amber-50 shadow-sm"><div className="border-b border-amber-200 px-5 py-4"><p className="text-xs font-black uppercase tracking-wider text-school-red">{formatSchoolDate(currentTime, { weekday: "long", month: "short", day: "numeric" })}</p><h2 className="mt-1 text-lg font-black text-stone-900">Teaching schedule</h2></div><div className="space-y-2 p-4">{todaysSchedule.map((schedule) => <div key={`${schedule.subject}-${schedule.time}`} className="flex gap-3 rounded-xl bg-white p-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-red-50 text-school-red"><CalendarDays className="h-5 w-5" /></span><span><b className="block text-sm text-stone-800">{schedule.subject}</b><span className="text-xs text-stone-500">{schedule.section} • {schedule.time}</span></span></div>)}{!todaysSchedule.length && <p className="rounded-xl bg-white p-4 text-sm text-stone-500">No teaching sessions scheduled today.</p>}</div></article>
          <AuthenticatorSetup />
          <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"><p className="text-xs font-black uppercase tracking-wider text-school-red">Academic year</p><h2 className="mt-2 text-xl font-black text-stone-900">{academicContext.schoolYear}</h2><p className="mt-1 text-sm text-stone-500">{academicContext.semester} • Senior High School</p></article>
        </aside>
      </section>

      {editing && (
        <div
          className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-stone-950/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-teacher-profile"
        >
          <section ref={profileDialogRef} className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-school-red">
                  Teacher profile
                </p>
                <h2
                  id="edit-teacher-profile"
                  className="mt-1 text-xl font-black text-stone-900"
                >
                  Edit public details
                </h2>
              </div>
              <button
                ref={profileCloseRef}
                type="button"
                onClick={() => setEditing(false)}
                className="grid h-9 w-9 place-items-center rounded-lg text-stone-500 hover:bg-stone-100"
                aria-label="Close profile editor"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-4 overflow-y-auto p-5">

              <label className="block text-sm font-bold text-stone-700">
                Mobile number <span className="font-normal text-stone-500">(login codes are texted here)</span>
                <span className="mt-2 flex overflow-hidden rounded-xl border border-stone-200 bg-white focus-within:border-school-red">
                  <span className="grid place-items-center border-r border-stone-200 bg-stone-50 px-3 text-sm font-semibold text-stone-600">+63</span>
                  <input maxLength={20}
                    value={localMobile(draft.phone)}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        phone: localMobile(event.target.value),
                      }))
                    }
                    inputMode="numeric"
                    placeholder="917 123 4567"
                    className="min-w-0 flex-1 bg-transparent px-3 py-2.5 outline-none"
                  />
                </span>
              </label>
              <label className="block text-sm font-bold text-stone-700">
                Email for login codes <span className="font-normal text-stone-500">(optional; a real inbox like Gmail)</span>
                <input type="email" maxLength={100}
                  value={draft.codeEmail}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      codeEmail: event.target.value,
                    }))
                  }
                  placeholder="e.g. name@gmail.com"
                  className="mt-2 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 outline-none focus:border-school-red"
                />
              </label>
              <label className="block text-sm font-bold text-stone-700">
                Consultation hours
                <input maxLength={100}
                  value={draft.officeHours}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      officeHours: event.target.value,
                    }))
                  }
                  className="mt-2 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 outline-none focus:border-school-red"
                />
              </label>
              <label className="block text-sm font-bold text-stone-700">
                Professional bio
                <textarea maxLength={500}
                  rows="4"
                  value={draft.bio}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      bio: event.target.value,
                    }))
                  }
                  className="mt-2 w-full resize-none rounded-xl border border-stone-200 bg-white px-3 py-2.5 outline-none focus:border-school-red"
                />
              </label>
              <p className="text-xs leading-5 text-stone-500">
                Your name, email and official faculty records are managed by
                the school and can only be changed by an administrator.
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-stone-100 px-5 py-4">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-xl px-4 py-2.5 text-sm font-bold text-stone-500 hover:bg-stone-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveProfile}
                className="flex items-center gap-2 rounded-xl bg-school-red px-4 py-2.5 text-sm font-black text-white hover:bg-school-red-dark"
              >
                <Save className="h-4 w-4" /> Save changes
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default TeacherProfile;
