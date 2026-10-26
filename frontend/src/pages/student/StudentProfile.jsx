import {
  BadgeCheck,
  BookOpen,
  GraduationCap,
  Hash,
  Mail,
  MapPin,
  Phone,
  School,
  UserRound,
} from "lucide-react";
import { useStudentData } from "../../contexts/studentData";
import useCurrentTime from "../../hooks/useCurrentTime";
import { getAcademicContext } from "../../utils/dateTime";
import SubjectProgress from "./SubjectProgress";
import AuthenticatorSetup from "../../components/AuthenticatorSetup";
import { PersonalEmailCard } from "../../components/PersonalEmail";

function getStudentDetails(identity, enrolledSubjects) {
  return [
    ["LRN", identity.lrn || "Not set yet (the admin adds it)", Hash],
    ["Academic level", "Senior High School", GraduationCap],
    ["Year level", identity.gradeLevel, BookOpen],
    ["Strand and section", identity.section, School],
    ["School email", identity.email || "—", Mail],
    ["Contact number", identity.contactNumber || "Not set", Phone],
    ["Address", identity.address || "Not set", MapPin],
    ["Enrollment status", enrolledSubjects.length ? "Enrolled" : "Not yet enrolled", BadgeCheck],
  ];
}

function StudentProfile({ onNavigate }) {
  const { identity, enrolledSubjects } = useStudentData();
  const studentIdentity = identity;
  const avatar = identity.avatar;
  const studentDetails = getStudentDetails(identity, enrolledSubjects);
  const currentTime = useCurrentTime();
  const academicContext = getAcademicContext(currentTime);
  const overallProgress = enrolledSubjects.length
    ? Math.round(
        enrolledSubjects.reduce((total, subject) => total + subject.progress, 0) /
          enrolledSubjects.length,
      )
    : 0;
  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl bg-school-red text-white shadow-lg">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-school-gold/20 blur-2xl" />
        <div className="relative flex flex-col items-center gap-5 px-6 py-7 text-center sm:flex-row sm:px-8 sm:text-left">
          <div className="grid h-28 w-28 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-school-gold bg-white text-3xl font-bold text-school-red shadow-xl">
            {avatar ? (
              <img
                src={avatar}
                alt={`${studentIdentity.name} profile`}
                className="h-full w-full object-cover"
              />
            ) : (
              identity.initials || "?"
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-100">
                Student Profile
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-bold">{studentIdentity.name}</h1>
            <p className="mt-1 text-sm font-semibold text-red-100">
              School Year {academicContext.schoolYear}
            </p>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-red-100">
              Senior High School student at San Rafael Technological and
              Vocational High School.
            </p>
          </div>
        </div>
        <div className="h-1.5 bg-school-gold" />
      </section>


      <section className="space-y-5">
        <div className="space-y-5">
          <article className="rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-100 px-5 py-4 sm:px-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                About the student
              </p>
              <h2 className="mt-1 text-xl font-semibold text-stone-900">
                Student information
              </h2>
            </div>
            <dl className="grid grid-cols-1 gap-px bg-stone-100 sm:grid-cols-2">
              {studentDetails.map(([label, value, Icon]) => (
                <div
                  key={label}
                  className="flex min-w-0 items-start gap-3 bg-white px-5 py-4"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-school-red">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">
                      {label}
                    </dt>
                    <dd className="mt-1 break-words text-sm font-semibold text-stone-800">
                      {value}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          </article>

        </div>

        {/* Side by side under the student information, all the same height. */}
        <aside className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <UserRound className="h-5 w-5 text-school-red" />
              <h2 className="font-semibold text-stone-900">
                Academic overview
              </h2>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-red-50 p-4">
                <p className="text-2xl font-bold text-school-red">
                  {overallProgress}%
                </p>
                <p className="mt-1 text-xs text-stone-500">Overall progress</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-4">
                <p className="text-2xl font-bold text-amber-700">
                  {enrolledSubjects.length}
                </p>
                <p className="mt-1 text-xs text-stone-500">Active subjects</p>
              </div>
            </div>
          </article>
          <PersonalEmailCard />
          <AuthenticatorSetup />
          <article className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
              School record
            </p>
            <p className="mt-3 text-sm leading-6 text-stone-600">
              Personal and academic information shown here is read-only, and
              your ID photo is added by the school. Contact the registrar if an
              official record needs correction.
            </p>
          </article>
        </aside>
      </section>

      <SubjectProgress
        subjects={enrolledSubjects}
        onOpenSubject={(subject) => onNavigate("Modules", subject)}
      />

    </div>
  );
}

export default StudentProfile;
