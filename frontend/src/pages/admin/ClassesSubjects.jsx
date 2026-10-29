import { Archive, BookOpen, Eye, Layers, MoreVertical, Pencil, Plus, School, UsersRound } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AdminEmptyState,
  AdminModal,
  AdminPageHeader,
  AdminStatusBadge,
  AdminToolbar,
  adminFieldClass,
  adminPrimaryButton,
  adminSecondaryButton,
} from "../../components/admin/AdminUI";
import { ConfirmDialog, FeedbackBanner } from "../../components/UIFeedback";
import { useUnsavedChanges } from "../../contexts/unsavedChanges";
import SectionEnrollment from "./SectionEnrollment";
import SectionCreator from "./SectionCreator";
import ScheduleManager from "./ScheduleManager";
import { plural } from "../../utils/plural";
import FloatingMenu from "../../components/FloatingMenu";
import { adminRequests, apiErrorMessage } from "../../utils/adminApi";
import { loadSchedule, sectionLabel, useSchedule } from "../../utils/schedule";

// The "⋮" on a row: Archive (more actions can join it later).
function RowMenu({ label, archiveLabel, onArchive }) {
  const [open, setOpen] = useState(false);
  const anchor = useRef(null);
  return (
    <>
      <button
        ref={anchor}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={`More for ${label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="grid h-9 w-9 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-amber-50 hover:text-school-red"
      >
        <MoreVertical className="h-4 w-4" />
      </button>
      {open && (
        <FloatingMenu anchorRef={anchor} onClose={() => setOpen(false)} width={184} label={label}>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onArchive(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-stone-700 hover:bg-red-50 hover:text-school-red">
            <Archive className="h-4 w-4" />{archiveLabel}
          </button>
        </FloatingMenu>
      )}
    </>
  );
}

// New subjects and classes start blank so the admin chooses each value.
// Archiving is its own action (⋮ → Archive), not a status in these forms.
const newSubject = { code: "", name: "", gradeLevel: "", status: "Active" };
const newClass = { name: "", subjectId: "", teacherId: "", schedule: "", studentIds: [], status: "Active" };

function ClassesSubjects({ store }) {
  const [tab, setTab] = useState("Sections");
  // Section names read "Grade 11 STEM · EDISON".
  useSchedule();
  useEffect(() => { loadSchedule(); }, []);
  // null, or { name } ("" for a new section) while creating or adding subjects.
  const [creatingSection, setCreatingSection] = useState(null);
  // The section whose "Add subject" opened "Create subject": it opens again
  // once the subject is saved, with the new subject ready to add.
  const [returnToSection, setReturnToSection] = useState(null);
  const [query, setQuery] = useState("");
  const [subjectForm, setSubjectForm] = useState(null);
  const [classForm, setClassForm] = useState(null);
  const [roster, setRoster] = useState(null);
  const [openSection, setOpenSection] = useState("");
  const [pendingClassSave, setPendingClassSave] = useState(null);
  // { type: "Section" | "Class" | "Subject", id, name } while confirming.
  const [archiving, setArchiving] = useState(null);
  const [notice, setNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");
  const teachers = store.users.filter((user) => user.role === "Teacher");
  const students = store.users.filter((user) => user.role === "Student");
  const term = query.trim().toLowerCase();

  const visibleSubjects = useMemo(
    // Archived subjects are in Records > Archived Classes & Subjects.
    () => store.subjects.filter((subject) => subject.status === "Active" && (!term || `${subject.code} ${subject.name} ${subject.gradeLevel}`.toLowerCase().includes(term))),
    [store.subjects, term],
  );
  const visibleClasses = useMemo(
    () => store.classes.filter((item) => {
      if (item.status !== "Active") return false;
      const subject = store.subjects.find((entry) => entry.id === item.subjectId);
      const teacher = store.users.find((entry) => entry.id === item.teacherId);
      return !term || `${item.name} ${subject?.name} ${teacher?.name} ${item.schedule}`.toLowerCase().includes(term);
    }),
    [store.classes, store.subjects, store.users, term],
  );

  // A section is every active class with the same name, one per subject.
  // Each student maps to how many of its classes they are in.
  const sections = useMemo(() => {
    const byName = new Map();
    for (const item of store.classes.filter((entry) => entry.status === "Active")) {
      const section = byName.get(item.name) ?? { name: item.name, classes: [], students: new Map() };
      section.classes.push(item);
      for (const id of item.studentIds) section.students.set(id, (section.students.get(id) ?? 0) + 1);
      byName.set(item.name, section);
    }
    return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [store.classes]);
  const subjectName = (id) => store.subjects.find((subject) => subject.id === id)?.name;
  const visibleSections = sections.filter((section) =>
    !term || `${section.name} ${section.classes.map((item) => subjectName(item.subjectId)).join(" ")}`.toLowerCase().includes(term));
  const managedSection = sections.find((section) => section.name === openSection);
  // Students already in the other classes of the section being edited.
  const sectionmates = classForm
    ? [...new Set(store.classes
      .filter((item) => item.status === "Active" && item.id !== classForm.id && item.name.trim().toLowerCase() === classForm.name.trim().toLowerCase())
      .flatMap((item) => item.studentIds))].filter((id) => !classForm.studentIds.includes(id))
    : [];

  const openSubjectEditor = (subject) => {
    const draft = { ...subject };
    setSubjectForm(draft);
  };
  const openClassEditor = (classRecord) => {
    const draft = { ...classRecord, studentIds: [...classRecord.studentIds] };
    setClassForm(draft);
  };
  const openNewSubject = () => openSubjectEditor(newSubject);
  const openNewClass = () => openClassEditor(newClass);
  useUnsavedChanges(
    Boolean(
      (subjectForm &&
        JSON.stringify(subjectForm) !==
          JSON.stringify(
            subjectForm.id
              ? store.subjects.find((item) => item.id === subjectForm.id)
              : newSubject,
          )) ||
        (classForm &&
          JSON.stringify(classForm) !==
            JSON.stringify(
              classForm.id
                ? store.classes.find((item) => item.id === classForm.id)
                : newClass,
            )),
    ),
  );
  const toggleStudent = (studentId) => setClassForm((current) => ({ ...current, studentIds: current.studentIds.includes(studentId) ? current.studentIds.filter((id) => id !== studentId) : [...current.studentIds, studentId] }));

  const commitClassSave = async (draft = classForm) => {
    try {
      await store.actions.saveClass(draft);
      setErrorNotice("");
      setNotice(`${draft.name} was saved successfully.`);
      setClassForm(null);
      setPendingClassSave(null);
    } catch (error) {
      setNotice("");
      setErrorNotice(error.message);
      setPendingClassSave(null);
    }
  };

  // Cancel: back to the page (not to the section it came from).
  const closeSubjectForm = () => {
    setSubjectForm(null);
    setReturnToSection(null);
  };

  const commitSubjectSave = async (draft = subjectForm) => {
    try {
      await store.actions.saveSubject(draft);
      setErrorNotice("");
      setNotice(`${draft.name} was saved successfully.`);
      setSubjectForm(null);
      if (returnToSection) {
        setCreatingSection(returnToSection);
        setReturnToSection(null);
      }
    } catch (error) {
      setNotice("");
      setErrorNotice(error.message);
    }
  };

  // Archived items leave this page for Records > Archived Classes & Subjects.
  const archive = async () => {
    try {
      const answer = await adminRequests.archiveItem(archiving.type, archiving.id);
      setErrorNotice("");
      setNotice(answer.message);
      await store.reload(["classes", "subjects", "logs"]);
    } catch (error) {
      setNotice("");
      setErrorNotice(apiErrorMessage(error, "Failed to archive."));
    } finally {
      setArchiving(null);
    }
  };

  const requestClassSave = () => {
    const original = store.classes.find((item) => item.id === classForm.id);
    if (!original) return commitClassSave();
    const removedStudents = original.studentIds.filter((id) => !classForm.studentIds.includes(id)).length;
    const teacherChanged = original.teacherId && original.teacherId !== classForm.teacherId;
    if (!removedStudents && !teacherChanged) return commitClassSave();
    const changes = [
      removedStudents ? `remove ${removedStudents} student${removedStudents === 1 ? "" : "s"}` : null,
      teacherChanged ? "change the assigned teacher" : null,
    ].filter(Boolean);
    setPendingClassSave({ draft: { ...classForm, studentIds: [...classForm.studentIds] }, changes });
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader eyebrow="Academic structure" title="Class and Subject Management" description="Maintain subjects and sections, assign teachers, and manage class enrollment while keeping academic records organized." action={tab === "Schedule" ? undefined : <button type="button" onClick={tab === "Subjects" ? openNewSubject : tab === "Sections" ? () => setCreatingSection({ name: "" }) : openNewClass} className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-school-red shadow-sm hover:bg-amber-50"><Plus className="h-4 w-4" />Create {tab === "Subjects" ? "subject" : tab === "Sections" ? "section" : "class"}</button>} />
      {notice && <FeedbackBanner onDismiss={() => setNotice("")}>{notice}</FeedbackBanner>}
      {errorNotice && <FeedbackBanner type="error" onDismiss={() => setErrorNotice("")}>{errorNotice}</FeedbackBanner>}

      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex gap-1 border-b border-stone-100 p-2">
          {["Sections", "Classes", "Subjects", "Schedule"].map((item) => <button key={item} type="button" onClick={() => { setTab(item); setQuery(""); }} className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${tab === item ? "bg-school-red text-white" : "text-stone-600 hover:bg-amber-50"}`}>{item}</button>)}
        </div>
        {tab !== "Schedule" && <AdminToolbar query={query} onQueryChange={setQuery} placeholder={tab === "Sections" ? "Search sections or subjects" : `Search ${tab.toLowerCase()}, teachers, or schedules`} />}

        {tab === "Schedule" ? (
          <ScheduleManager />
        ) : tab === "Classes" ? (
          <>
            <div className="hidden grid-cols-[minmax(190px,1fr)_minmax(200px,1.2fr)_minmax(170px,1fr)_110px_170px] bg-stone-50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-400 xl:grid"><span>Class</span><span>Subject / Teacher</span><span>Schedule</span><span>Enrollment</span><span className="text-right">Actions</span></div>
            <div className="divide-y divide-stone-100">
              {visibleClasses.map((item) => {
                const subject = store.subjects.find((entry) => entry.id === item.subjectId);
                const teacher = teachers.find((entry) => entry.id === item.teacherId);
                return <article key={item.id} className="grid grid-cols-1 gap-3 px-4 py-4 sm:px-5 xl:grid-cols-[minmax(190px,1fr)_minmax(200px,1.2fr)_minmax(170px,1fr)_110px_170px] xl:items-center"><div><b className="block text-sm font-semibold text-stone-800">{item.name}</b></div><div><p className="text-sm font-semibold text-stone-800">{subject?.name ?? "Unassigned subject"}</p><p className="text-xs text-stone-500">{teacher?.name ?? "No teacher assigned"}</p>{item.coTeachers && <p className="text-xs text-stone-400">Co-teachers: {item.coTeachers}</p>}</div><p className="text-sm text-stone-600">{item.schedule}</p><p className="text-sm font-semibold text-stone-800">{plural(item.studentIds.length, "student")}</p><div className="flex justify-start gap-1.5 xl:justify-end"><button type="button" onClick={() => setRoster(item)} className="grid h-9 w-9 place-items-center rounded-lg border border-stone-200 text-stone-500 hover:bg-amber-50 hover:text-school-red" aria-label="View roster"><Eye className="h-4 w-4" /></button><button type="button" onClick={() => setClassForm({ ...item, studentIds: [...item.studentIds] })} className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-amber-50 hover:text-school-red"><Pencil className="h-4 w-4" />Edit</button><RowMenu label={`${item.name} ${subject?.name ?? ""}`.trim()} archiveLabel="Archive class" onArchive={() => setArchiving({ type: "Class", id: item.id, name: `${item.name} • ${subject?.name ?? "class"}` })} /></div></article>;
              })}
            </div>
            {!visibleClasses.length && <AdminEmptyState icon={School} title={store.classes.length ? "No classes match your search" : "No classes yet"} text={store.classes.length ? "Clear the search to view all classes." : "Create the first class and assign its subject, teacher, and students."} action={!store.classes.length ? <button type="button" onClick={openNewClass} className={adminPrimaryButton}>Create class</button> : undefined} />}
          </>
        ) : tab === "Sections" ? (
          <>
            <p className="border-b border-stone-100 px-5 py-3 text-sm text-stone-500">A section is every class with the same name, one per subject. Enroll students here to add them to all of its classes at once.</p>
            <div className="hidden grid-cols-[minmax(150px,0.8fr)_minmax(240px,1.6fr)_minmax(150px,0.8fr)_250px] bg-stone-50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-400 xl:grid"><span>Section</span><span>Subjects</span><span>Students</span><span className="text-right">Action</span></div>
            <div className="divide-y divide-stone-100">
              {visibleSections.map((section) => {
                const partial = [...section.students.values()].filter((count) => count < section.classes.length).length;
                return (
                  <article key={section.name} className="grid grid-cols-1 gap-3 px-4 py-4 sm:px-5 xl:grid-cols-[minmax(150px,0.8fr)_minmax(240px,1.6fr)_minmax(150px,0.8fr)_250px] xl:items-center">
                    <div><b className="block text-sm font-semibold text-stone-800">{sectionLabel(section.name)}</b><span className="text-xs text-stone-500">{section.classes.length} {section.classes.length === 1 ? "class" : "classes"}</span></div>
                    <p className="text-sm text-stone-600">{section.classes.map((item) => subjectName(item.subjectId)).filter(Boolean).sort().join(", ")}</p>
                    <div><b className="block text-sm font-semibold text-stone-800">{plural(section.students.size, "student")}</b>{partial > 0 && <span className="text-xs font-semibold text-amber-700">{partial} in only some classes</span>}</div>
                    <div className="flex flex-wrap gap-1.5 xl:justify-end"><button type="button" onClick={() => setCreatingSection({ name: section.name })} className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-amber-50 hover:text-school-red"><Plus className="h-4 w-4" />Add subject</button><button type="button" onClick={() => setOpenSection(section.name)} className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-amber-50 hover:text-school-red"><UsersRound className="h-4 w-4" />Manage students</button><RowMenu label={section.name} archiveLabel="Archive section" onArchive={() => setArchiving({ type: "Section", id: section.name, name: section.name })} /></div>
                  </article>
                );
              })}
            </div>
            {!visibleSections.length && <AdminEmptyState icon={Layers} title={sections.length ? "No sections match your search" : "No sections yet"} text={sections.length ? "Clear the search to view all sections." : "Create a section and choose its subjects, such as Grade 11 STEM subjects."} />}
          </>
        ) : (
          <>
            <div className="hidden grid-cols-[120px_minmax(220px,1fr)_170px_110px_130px] bg-stone-50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-stone-400 xl:grid"><span>Code</span><span>Subject</span><span>Grade level and strand</span><span>Classes</span><span className="text-right">Action</span></div>
            <div className="divide-y divide-stone-100">
              {visibleSubjects.map((subject) => <article key={subject.id} className="grid grid-cols-1 gap-3 px-4 py-4 sm:px-5 xl:grid-cols-[120px_minmax(220px,1fr)_170px_110px_130px] xl:items-center"><b className="text-sm text-school-red">{subject.code}</b><div><p className="font-semibold text-stone-800">{subject.name}</p></div><p className="text-sm text-stone-600">{subject.gradeLevel}</p><p className="text-sm font-semibold text-stone-800">{store.classes.filter((item) => item.subjectId === subject.id && item.status === "Active").length}</p><div className="flex gap-1.5 xl:justify-end"><button type="button" onClick={() => setSubjectForm({ ...subject })} className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-amber-50 hover:text-school-red"><Pencil className="h-4 w-4" />Edit</button><RowMenu label={subject.name} archiveLabel="Archive subject" onArchive={() => setArchiving({ type: "Subject", id: subject.id, name: subject.name })} /></div></article>)}
            </div>
            {!visibleSubjects.length && <AdminEmptyState icon={BookOpen} title={store.subjects.length ? "No subjects match your search" : "No subjects yet"} text={store.subjects.length ? "Clear the search to view all subjects." : "Create a subject before assigning it to a class."} action={!store.subjects.length ? <button type="button" onClick={openNewSubject} className={adminPrimaryButton}>Create subject</button> : undefined} />}
          </>
        )}
      </section>

      {subjectForm && <AdminModal eyebrow={subjectForm.id ? "Edit subject" : "New subject"} title={subjectForm.id ? subjectForm.name : "Create subject"} onClose={() => closeSubjectForm()} footer={<><button type="button" onClick={() => closeSubjectForm()} className={adminSecondaryButton}>Cancel</button><button type="button" disabled={!subjectForm.code.trim() || !subjectForm.name.trim()} onClick={() => commitSubjectSave()} className={adminPrimaryButton}>Save subject</button></>}><div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-stone-700">Subject code<input maxLength={20} value={subjectForm.code} onChange={(event) => setSubjectForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))} className={adminFieldClass} /></label><label className="text-sm font-semibold text-stone-700 sm:col-span-2">Subject name<input maxLength={100} value={subjectForm.name} onChange={(event) => setSubjectForm((current) => ({ ...current, name: event.target.value }))} className={adminFieldClass} /></label><label className="text-sm font-semibold text-stone-700 sm:col-span-2">Grade level and strand<input maxLength={30} list="subject-groups" value={subjectForm.gradeLevel} onChange={(event) => setSubjectForm((current) => ({ ...current, gradeLevel: event.target.value }))} className={adminFieldClass} placeholder="e.g. Grade 11 STEM" /><datalist id="subject-groups">{[...new Set(store.subjects.map((subject) => subject.gradeLevel.trim()).filter(Boolean))].sort().map((item) => <option key={item} value={item} />)}</datalist><span className="mt-1 block text-xs font-normal text-stone-500">Subjects with the same grade level and strand are one group. A new section takes a whole group, e.g. Grade 11 STEM subjects. Type a new one, such as Grade 11 ABM, to start a new group.</span></label></div></AdminModal>}

      {classForm && <AdminModal wide eyebrow={classForm.id ? "Edit class" : "New class"} title={classForm.id ? `${classForm.name} settings` : "Create class"} onClose={() => setClassForm(null)} footer={<><button type="button" onClick={() => setClassForm(null)} className={adminSecondaryButton}>Cancel</button><button type="button" disabled={!classForm.name.trim() || !classForm.subjectId} onClick={requestClassSave} className={adminPrimaryButton}>Save class</button></>}><div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-stone-700">Section name<input maxLength={50} value={classForm.name} onChange={(event) => setClassForm((current) => ({ ...current, name: event.target.value }))} className={adminFieldClass} placeholder="e.g. STEM 11-A" /></label><label className="text-sm font-semibold text-stone-700">Subject<select value={classForm.subjectId} onChange={(event) => setClassForm((current) => ({ ...current, subjectId: event.target.value }))} className={adminFieldClass}><option value="">Choose a subject</option>{store.subjects.filter((subject) => subject.status === "Active" || String(subject.id) === String(classForm.subjectId)).map((subject) => <option key={subject.id} value={subject.id}>{subject.code} — {subject.name}</option>)}</select></label><label className="text-sm font-semibold text-stone-700">Assigned teacher<select value={classForm.teacherId} onChange={(event) => setClassForm((current) => ({ ...current, teacherId: event.target.value }))} className={adminFieldClass}><option value="">No teacher assigned</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></label><label className="text-sm font-semibold text-stone-700 sm:col-span-2">Schedule<input maxLength={100} value={classForm.schedule} onChange={(event) => setClassForm((current) => ({ ...current, schedule: event.target.value }))} className={adminFieldClass} placeholder="e.g. Mon & Wed • 9:30 AM" /></label></div><div className="mt-5"><div className="flex items-center justify-between"><div><p className="text-sm font-semibold text-stone-800">Class enrollment</p><p className="text-xs text-stone-500">Select students to enroll; clear a selection to remove them.</p>{sectionmates.length > 0 && <button type="button" onClick={() => setClassForm((current) => ({ ...current, studentIds: [...current.studentIds, ...sectionmates] }))} className="mt-1.5 text-xs font-semibold text-school-red hover:underline">Add all {sectionmates.length} {classForm.name.trim()} students from its other classes</button>}</div><AdminStatusBadge value={`${classForm.studentIds.length} selected`} /></div><div className="mt-3 grid grid-cols-1 max-h-72 gap-2 overflow-y-auto rounded-xl border border-stone-200 p-3 sm:grid-cols-2">{students.map((student) => <label key={student.id} className={`flex cursor-pointer items-center gap-3 rounded-xl p-3 ${classForm.studentIds.includes(student.id) ? "bg-red-50" : "bg-stone-50 hover:bg-amber-50"}`}><input type="checkbox" checked={classForm.studentIds.includes(student.id)} onChange={() => toggleStudent(student.id)} className="h-4 w-4 accent-school-red" /><span><b className="block text-sm font-semibold text-stone-800">{student.name}</b><span className="text-xs text-stone-500">{student.lrn ? `LRN ${student.lrn}` : student.email} • {student.className}</span></span></label>)}</div></div></AdminModal>}

      {managedSection && <SectionEnrollment store={store} section={managedSection} onClose={() => setOpenSection("")} />}
      {creatingSection && (
        <SectionCreator
          store={store}
          sectionName={creatingSection.name}
          onClose={() => setCreatingSection(null)}
          onNewSubject={(group) => {
            setReturnToSection(creatingSection);
            setCreatingSection(null);
            setSubjectForm({ ...newSubject, gradeLevel: group });
          }}
          onCreated={(name, count) => {
            setCreatingSection(null);
            loadSchedule();
            setErrorNotice("");
            setNotice(`${count} ${count === 1 ? "class was" : "classes were"} added to ${name}. Now add its students.`);
            setTab("Sections");
            setOpenSection(name);
          }}
        />
      )}
      {roster && <AdminModal wide eyebrow="Enrolled students" title={`${roster.name} roster`} onClose={() => setRoster(null)} footer={<button type="button" onClick={() => { setClassForm({ ...roster, studentIds: [...roster.studentIds] }); setRoster(null); }} className={adminPrimaryButton}>Manage enrollment</button>}><div className="space-y-2">{roster.studentIds.map((id) => store.users.find((user) => user.id === id)).filter(Boolean).map((student) => <div key={student.id} className="flex items-center gap-3 rounded-xl bg-stone-50 p-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-school-red text-xs font-semibold text-white">{student.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span><div><p className="text-sm font-semibold text-stone-800">{student.name}</p><p className="text-xs text-stone-500">{student.lrn ? `LRN ${student.lrn} • ` : ""}{student.email}</p></div></div>)}{!roster.studentIds.length && <AdminEmptyState icon={UsersRound} title="No students enrolled" />}</div></AdminModal>}
      <ConfirmDialog open={Boolean(archiving)} title={archiving ? `Archive ${archiving.name}?` : ""} message="It will be hidden from teachers and students. Records, grades, and submissions are kept. You can restore it from Archived Classes & Subjects." confirmLabel="Archive" processingLabel="Archiving..." variant="danger" onCancel={() => setArchiving(null)} onConfirm={archive} />
      <ConfirmDialog open={Boolean(pendingClassSave)} title={pendingClassSave ? `Save changes to ${pendingClassSave.draft.name}?` : ""} message={pendingClassSave ? `This will ${pendingClassSave.changes.join(", ")}. Existing academic records will be kept.` : ""} confirmLabel="Save class changes" processingLabel="Saving..." variant="warning" onCancel={() => setPendingClassSave(null)} onConfirm={() => commitClassSave(pendingClassSave.draft)} />
    </div>
  );
}

export default ClassesSubjects;
