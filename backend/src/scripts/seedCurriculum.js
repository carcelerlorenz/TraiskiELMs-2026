// Loaded first so UPLOADS_DIR is set before utils/files.js reads it.
import "dotenv/config";
import mysql from "mysql2/promise";
import pool, { dbTimezone } from "../config/database.js";
import { removeUpload, saveUpload } from "../utils/files.js";
import { archiveSubject } from "../utils/archives.js";
import { handouts } from "./handoutContent.js";
import { buildPdf, fileSlug, handoutBlocks, handoutLabels } from "./handoutPdf.js";
import genbio1 from "./content/genbio1.js";
import {
    assignmentPoints,
    assignmentText,
    checkCurriculum,
    courses,
    existing,
    minimumPerTerm,
    retiredSubjects,
    terms
} from "./curriculum/index.js";

// Brings the active classes in line with the strengthened curriculum
// (curriculum/*.js):
//   1. Archives the subjects Grade 11 STEM no longer takes, when no active
//      class uses them (as Classes & Subjects > Archive would; restorable).
//   2. Biology 2 classes: archives the modules copied from General Biology 1
//      (cell biology; the teacher can restore them) and their pre-made
//      assignments that were never given. Given assignments, submissions
//      and grades are not touched.
//   3. Adds the missing modules of each course, published, with a Lesson
//      Guide page and a handout PDF.
//   4. Remakes the handout PDFs that still carry an old subject's name, so
//      they name the class's current subject.
//   5. Adds at least five pre-made assignments per term to every class: a
//      file upload, no deadline, hidden from students until the teacher
//      gives it, graded by the teacher.
// Nothing is added twice: modules and assignments are matched by title.
// Each class's records are saved completely or not at all; the PDFs are
// made after, so a failed PDF is simply made on the next run.
//
// Run with: npm run seed:curriculum            (shows what would change)
//           npm run seed:curriculum -- --apply (makes the changes)

const apply = process.argv.includes("--apply");
const device = "TraiSki curriculum update";

const lessonGuide = ({ objectives, content }, labels) => [
    ["h", labels.objectives],
    ["p", labels.intro],
    ...objectives.map((text) => ["bullet", text]),
    ...content,
];
const oldBiologyTitles = new Set(genbio1.modules.map((module) => module.title));

async function makeHandout(db, module, subjectName, section, handout, labels) {
    const pdf = buildPdf(
        handoutBlocks(module.title, `${subjectName}  |  ${labels.module(module.position)}`, handout, labels),
        {
            documentTitle: `${module.title} - ${subjectName}`,
            footerLabel: `TraiSki  |  ${subjectName} - ${section}  |  ${labels.sample}`,
            labels
        }
    );
    const saved = await saveUpload("modules", {
        name: `${fileSlug(subjectName)}-${fileSlug(module.title)}-Handout.pdf`,
        type: "application/pdf",
        data: pdf.toString("base64")
    });
    await db.query(
        "UPDATE modules SET handout_name = ?, handout_path = ?, handout_type = ?, handout_size = ? WHERE module_id = ?",
        [saved.fileName, saved.filePath, saved.fileType, saved.fileSize, module.module_id]
    );
    // The old file goes, unless something else still points at it.
    if (module.handout_path && module.handout_path !== saved.filePath) {
        const [[{ uses }]] = await db.query("SELECT COUNT(*) AS uses FROM modules WHERE handout_path = ?", [module.handout_path]);
        if (!Number(uses)) await removeUpload(module.handout_path);
    }
}

async function updateClass(db, classRecord, log) {
    const { class_id: classId, subject_code: code } = classRecord;
    const course = courses.find((item) => item.code === code);
    const kept = existing.find((item) => item.code === code);
    const label = `${classRecord.name} ${code}`;
    const labels = handoutLabels[course?.language ?? "en"];
    const pdfs = [];
    const counts = { archivedModules: 0, archivedAssignments: 0, modules: 0, handouts: 0, assignments: 0 };

    let [modules] = await db.query(
        "SELECT module_id, title, position, grading_period, handout_name, handout_path FROM modules WHERE class_id = ? AND status <> 'archived' ORDER BY position",
        [classId]
    );

    if (code === "BIO2") {
        const old = modules.filter((module) => oldBiologyTitles.has(module.title));
        if (old.length) {
            const ids = old.map((module) => module.module_id);
            const [neverGiven] = await db.query(
                `SELECT a.assignment_id FROM assignments a
                 WHERE a.module_id IN (?) AND a.assigned_at IS NULL AND a.status <> 'archived'
                   AND NOT EXISTS (SELECT 1 FROM submissions s WHERE s.assignment_id = a.assignment_id)`,
                [ids]
            );
            if (apply) {
                await db.query("UPDATE modules SET status = 'archived' WHERE module_id IN (?)", [ids]);
                if (neverGiven.length) {
                    await db.query("UPDATE assignments SET status = 'archived' WHERE assignment_id IN (?)", [neverGiven.map((row) => row.assignment_id)]);
                }
                for (const module of old) await log("Module archived", `${module.title} (${label})`, "Content");
            }
            counts.archivedModules = old.length;
            counts.archivedAssignments = neverGiven.length;
            modules = modules.filter((module) => !oldBiologyTitles.has(module.title));
        }
    }

    // Modules and their handouts.
    const plans = course ? course.modules : [];
    let position = modules.reduce((max, module) => Math.max(max, module.position), 0);
    for (const plan of plans) {
        let module = modules.find((item) => item.title === plan.title);
        if (!module) {
            position += 1;
            module = { module_id: null, title: plan.title, position, grading_period: plan.term, handout_name: null, handout_path: null };
            if (apply) {
                const lessonTitle = `${position}.1 Lesson Guide`;
                const [result] = await db.query(
                    `INSERT INTO modules (class_id, title, description, lessons, position, grading_period, published, created_by)
                     VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
                    [classId, plan.title, plan.description, JSON.stringify([lessonTitle]), position, plan.term, classRecord.teacher_id]
                );
                module.module_id = result.insertId;
                await db.query(
                    "INSERT INTO module_lessons (module_id, position, title, kind, body) VALUES (?, 1, ?, 'reading', ?)",
                    [module.module_id, lessonTitle, JSON.stringify(lessonGuide(plan.handout, labels))]
                );
            }
            modules.push(module);
            counts.modules += 1;
        }
        if (!module.handout_name) pdfs.push({ module, handout: plan.handout, labels });
    }
    if (kept) {
        const current = `${fileSlug(classRecord.subject_name)}-`;
        for (const module of modules) {
            const handout = handouts[`${kept.handoutsFrom}:${module.title}`];
            if (handout && !String(module.handout_name ?? "").startsWith(current)) pdfs.push({ module, handout, labels });
        }
    }
    counts.handouts = pdfs.length;

    // Pre-made assignments, five or more per term.
    const wanted = course
        ? course.modules.flatMap((module) => module.assignments.map((assignment) => ({ moduleTitle: module.title, assignment })))
        : kept
            ? Object.entries(kept.assignments).flatMap(([moduleTitle, list]) => list.map((assignment) => ({ moduleTitle, assignment })))
            : [];
    const perTerm = Object.fromEntries(terms.map((term) => [term, 0]));
    // A title the class already has is not added again; it counts toward its
    // term only while it is not archived.
    const [titleRows] = await db.query("SELECT title, status FROM assignments WHERE class_id = ?", [classId]);
    const taken = new Map();
    for (const row of titleRows) if (taken.get(row.title) !== "live") taken.set(row.title, row.status === "archived" ? "archived" : "live");
    for (const { moduleTitle, assignment } of wanted) {
        const module = modules.find((item) => item.title === moduleTitle);
        if (!module) throw new Error(`${label}: no module "${moduleTitle}" for "${assignment.title}"`);
        if (taken.get(assignment.title) !== "archived") perTerm[module.grading_period] += 1;
        if (taken.has(assignment.title)) continue;
        if (!classRecord.teacher_id) throw new Error(`${label} has no teacher; assign one before adding assignments.`);
        if (apply) {
            await db.query(
                `INSERT INTO assignments
                    (subject_id, class_id, module_id, created_by, title, description, due_date, max_points, grading_period, status, assigned_at, submission_type)
                 VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, 'visible', NULL, 'file')`,
                [classRecord.subject_id, classId, module.module_id, classRecord.teacher_id, assignment.title,
                    assignmentText(assignment, course?.language), assignmentPoints(assignment), module.grading_period]
            );
        }
        counts.assignments += 1;
    }
    if (wanted.length) {
        const short = Object.entries(perTerm).filter(([, count]) => count < minimumPerTerm);
        if (short.length) throw new Error(`${label}: ${short.map(([term, count]) => `${term} has ${count}`).join(", ")} assignments; at least ${minimumPerTerm} needed.`);
    }

    return { label, counts, pdfs, perTerm, covered: Boolean(course || kept) };
}

async function seedCurriculum() {
    const problems = checkCurriculum((code, title) => handouts[`${code}:${title}`]);
    if (problems.length) {
        console.log(`The curriculum content has ${problems.length} problem(s):\n- ${problems.join("\n- ")}`);
        process.exitCode = 1;
        return;
    }

    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT,
        timezone: dbTimezone
    });
    await db.query("SET time_zone = ?", [dbTimezone]);
    console.log(`${apply ? "Updating" : "Dry run (add --apply to make the changes) on"} ${process.env.DB_NAME} at ${process.env.DB_HOST}\n`);

    try {
        const [[actor]] = await db.query(
            `SELECT u.user_id FROM users u JOIN user_profiles p ON p.user_id = u.user_id
             WHERE u.role = 'admin' ORDER BY p.is_owner DESC, u.user_id LIMIT 1`
        );
        if (!actor) throw new Error("No administrator account to record the changes under.");
        const log = (action, target, category) => db.query(
            "INSERT INTO activity_logs (actor_id, action, target, category, device) VALUES (?, ?, ?, ?, ?)",
            [actor.user_id, action, target, category, device]
        );

        // 1. Subjects no longer taken.
        const [retired] = await db.query(
            `SELECT s.subject_id, s.subject_code, s.subject_name,
                    (SELECT COUNT(*) FROM classes c WHERE c.subject_id = s.subject_id AND c.status = 'active') AS active_classes
             FROM subjects s WHERE s.subject_code IN (?) AND s.status = 'active'`,
            [retiredSubjects]
        );
        for (const subject of retired) {
            if (Number(subject.active_classes)) {
                console.log(`Kept ${subject.subject_code} (${subject.subject_name}): ${subject.active_classes} active class(es) still use it.`);
                continue;
            }
            if (apply) {
                await db.beginTransaction();
                try {
                    await archiveSubject(db, subject.subject_id, actor.user_id);
                    await log("Subject archived", subject.subject_name, "Subject");
                    await db.commit();
                } catch (error) {
                    await db.rollback();
                    throw error;
                }
            }
            console.log(`${apply ? "Archived" : "Would archive"} subject ${subject.subject_code} (${subject.subject_name}).`);
        }

        // 2-5. Every active class.
        const [classes] = await db.query(
            `SELECT c.class_id, c.name, c.subject_id, c.teacher_id, s.subject_code, s.subject_name
             FROM classes c JOIN subjects s ON s.subject_id = c.subject_id
             WHERE c.status = 'active' ORDER BY c.name, s.subject_code`
        );
        const handoutJobs = [];
        let totalAssignments = 0;
        for (const classRecord of classes) {
            await db.beginTransaction();
            let result;
            try {
                result = await updateClass(db, classRecord, log);
                if (apply) {
                    const { counts } = result;
                    if (counts.modules) await log("Modules added", `${counts.modules} modules with handouts (${result.label})`, "Content");
                    if (counts.assignments) await log("Pre-made assignments added", `${counts.assignments} assignments (${result.label})`, "Content");
                    await db.commit();
                } else {
                    await db.rollback();
                }
            } catch (error) {
                await db.rollback();
                throw error;
            }
            const { label, counts, pdfs, perTerm, covered } = result;
            if (!covered) {
                console.log(`${label}: no curriculum content for this subject; left as it is.`);
                continue;
            }
            const parts = [
                counts.archivedModules && `${counts.archivedModules} old modules archived (${counts.archivedAssignments} never-given assignments with them)`,
                counts.modules && `${counts.modules} modules added`,
                counts.handouts && `${counts.handouts} handouts to make`,
                `${counts.assignments} assignments added (per term in plan: ${terms.map((term) => perTerm[term]).join(" / ")})`
            ].filter(Boolean);
            console.log(`${label}: ${parts.join("; ")}.`);
            totalAssignments += counts.assignments;
            handoutJobs.push(...pdfs.map((job) => ({ ...job, classRecord })));
        }

        // Handout PDFs, after the records are saved.
        if (apply) {
            for (const { module, handout, labels, classRecord } of handoutJobs) {
                await makeHandout(db, module, classRecord.subject_name, classRecord.name, handout, labels);
            }
        }
        console.log(`\n${apply ? "Done" : "Would make"}: ${handoutJobs.length} handout PDFs, ${totalAssignments} pre-made assignments.`);
    } finally {
        await db.end();
        // utils/files.js keeps each file in the database through the shared
        // pool; left open, it would keep this script from exiting.
        await pool.end();
    }
}

seedCurriculum().catch((error) => {
    console.error("Updating the curriculum failed:", error.message);
    process.exit(1);
});
