import { useRef, useState } from "react";
import {
  BadgeCheck,
  BookOpen,
  Camera,
  GraduationCap,
  Hash,
  Mail,
  MapPin,
  Phone,
  Save,
  School,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useStudentData } from "../../contexts/studentData";
import useCurrentTime from "../../hooks/useCurrentTime";
import { getAcademicContext } from "../../utils/dateTime";
import { useUnsavedChanges } from "../../contexts/unsavedChanges";
import useDialogAccessibility from "../../hooks/useDialogAccessibility";
import { FeedbackBanner } from "../../components/UIFeedback";
import PhotoReviewStatus from "../../components/PhotoReviewStatus";

function getStudentDetails(identity, enrolledSubjects) {
  return [
    ["Student ID", identity.id || "—", Hash],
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
  const { identity, enrolledSubjects, actions } = useStudentData();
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
  const [photoSaveError, setPhotoSaveError] = useState("");
  const [photoNotice, setPhotoNotice] = useState("");
  const [editingPhoto, setEditingPhoto] = useState(false);
  const [draftAvatar, setDraftAvatar] = useState(avatar);
  const [photoError, setPhotoError] = useState("");
  const photoInputRef = useRef(null);
  const { dialogRef: photoDialogRef, initialFocusRef: photoCloseRef } =
    useDialogAccessibility(editingPhoto, () => setEditingPhoto(false));
  useUnsavedChanges(editingPhoto && draftAvatar !== avatar);

  const openPhotoEditor = () => {
    setDraftAvatar(avatar);
    setPhotoError("");
    setEditingPhoto(true);
  };

  const handlePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Please choose an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoError("Please use an image smaller than 2 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setDraftAvatar(String(reader.result));
      setPhotoError("");
    };
    reader.readAsDataURL(file);
  };

  const savePhoto = async () => {
    if (draftAvatar === avatar) {
      setEditingPhoto(false);
      return;
    }
    try {
      await actions.saveAvatar(draftAvatar);
      setPhotoSaveError("");
      setPhotoNotice(draftAvatar
        ? "Your new photo was sent to an administrator. It will appear once approved."
        : "Your profile photo was removed.");
      setEditingPhoto(false);
    } catch (error) {
      setPhotoSaveError(error.message);
    }
  };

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
              <span className="flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-100">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified student
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-bold">{studentIdentity.name}</h1>
            <p className="mt-1 text-sm font-semibold text-red-100">
              {studentIdentity.gradeLevel} • {studentIdentity.section} • School Year {academicContext.schoolYear}
            </p>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-red-100">
              Senior High School student at San Rafael Technological and
              Vocational High School.
            </p>
          </div>
          <button
            type="button"
            onClick={openPhotoEditor}
            className="flex shrink-0 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold backdrop-blur-sm transition hover:bg-white/20"
          >
            <Camera className="h-4 w-4" /> Change photo
          </button>
        </div>
        <div className="h-1.5 bg-school-gold" />
      </section>

      {photoNotice && <FeedbackBanner type="success" onDismiss={() => setPhotoNotice("")}>{photoNotice}</FeedbackBanner>}
      <PhotoReviewStatus
        pendingAvatar={identity.pendingAvatar}
        pendingAt={identity.pendingAvatarAt}
        reviewNote={identity.avatarReviewNote}
      />

      <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <article className="rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-100 px-5 py-4 sm:px-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                About the student
              </p>
              <h2 className="mt-1 text-xl font-semibold text-stone-900">
                Student Information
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

          <article className="rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4 sm:px-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                  Current enrollment
                </p>
                <h2 className="mt-1 text-xl font-semibold text-stone-900">
                  Enrolled Subjects
                </h2>
              </div>
              <span className="rounded-full bg-red-50 px-3 py-1 text-sm font-bold text-school-red">
                {enrolledSubjects.length}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5">
              {enrolledSubjects.map((subject) => (
                <button
                  key={subject.code}
                  type="button"
                  onClick={() => onNavigate("Modules", subject)}
                  className="flex items-center gap-3 rounded-xl border border-stone-200 p-3 text-left transition hover:border-school-red/40 hover:bg-red-50"
                >
                  <img
                    src={subject.image}
                    alt=""
                    className="h-14 w-16 shrink-0 rounded-lg object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-stone-900">
                      {subject.name}
                    </span>
                    <span className="mt-2 flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200">
                        <span
                          className="block h-full rounded-full bg-school-gold"
                          style={{ width: `${subject.progress}%` }}
                        />
                      </span>
                      <span className="text-xs font-semibold text-school-red">
                        {subject.progress}%
                      </span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </article>
        </div>

        <aside className="space-y-4">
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
          <article className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
              School record
            </p>
            <p className="mt-3 text-sm leading-6 text-stone-600">
              Personal and academic information shown here is read-only. Contact
              the registrar if an official record needs correction.
            </p>
          </article>
        </aside>
      </section>

      {editingPhoto && (
        <div
          className="fixed inset-0 z-[70] grid place-items-center bg-stone-950/55 p-3 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="change-profile-photo"
        >
          <section ref={photoDialogRef} className="max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3.5 sm:px-5 sm:py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-school-red">
                  Student profile
                </p>
                <h2
                  id="change-profile-photo"
                  className="mt-1 text-xl font-semibold text-stone-900"
                >
                  Change profile picture
                </h2>
              </div>
              <button
                ref={photoCloseRef}
                type="button"
                onClick={() => setEditingPhoto(false)}
                className="grid h-9 w-9 place-items-center rounded-lg text-stone-500 hover:bg-stone-100"
                aria-label="Close photo editor"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col items-center p-5 text-center">
              <span className="grid h-28 w-28 place-items-center overflow-hidden rounded-full border-4 border-school-gold bg-white text-2xl font-bold text-school-red shadow-lg">
                {draftAvatar ? (
                  <img
                    src={draftAvatar}
                    alt="Profile preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  identity.initials || "?"
                )}
              </span>
              <p className="mt-4 text-sm font-semibold text-stone-800">
                Choose your profile picture
              </p>
              <p className="mt-1 text-xs leading-5 text-stone-500">
                JPG, PNG, or WebP up to 2 MB. An administrator checks new
                photos before others can see them.
              </p>
              <div className="mt-3 w-full">
                <PhotoReviewStatus
                  pendingAvatar={identity.pendingAvatar}
                  pendingAt={identity.pendingAvatarAt}
                  reviewNote={identity.avatarReviewNote}
                  compact
                />
              </div>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="flex items-center gap-2 rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark"
                >
                  <Camera className="h-4 w-4" /> Choose photo
                </button>
                {draftAvatar && (
                  <button
                    type="button"
                    onClick={() => setDraftAvatar("")}
                    className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-stone-500 hover:bg-stone-100 hover:text-school-red"
                  >
                    <Trash2 className="h-4 w-4" /> Remove
                  </button>
                )}
              </div>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                onChange={handlePhoto}
                className="hidden"
              />
              {(photoError || photoSaveError) && (
                <p className="mt-3 text-xs font-medium text-red-600">
                  {photoError || photoSaveError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-stone-100 px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={() => setEditingPhoto(false)}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-stone-500 hover:bg-stone-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={savePhoto}
                className="flex items-center gap-2 rounded-xl bg-school-red px-4 py-2.5 text-sm font-semibold text-white hover:bg-school-red-dark"
              >
                <Save className="h-4 w-4" /> {draftAvatar && draftAvatar !== avatar ? "Send for approval" : "Save photo"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default StudentProfile;
