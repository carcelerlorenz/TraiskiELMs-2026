import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { subjects } from "./content/index.js";
import { handouts } from "./handoutContent.js";
import { syncLessonRows } from "../utils/lessons.js";
import { rubricTotal, scaleRubric } from "../utils/rubric.js";

dotenv.config();

// Builds the example course outline (content/*.js) in every active class of
// those subjects that already has modules from npm run seed:examples: eight
// published modules, two per grading period, each with three lesson pages:
//   n.1 Lesson Guide       reading (the module handout's objectives and text)
//   n.2 Learning Activity  activity, linked to the module's assignment
//   n.3 Quiz               five-question quiz
// Missing modules are added; existing ones are moved into place and
// published. Lessons a teacher renamed are left alone, and content already
// saved in a lesson is never replaced, except that an activity page gets the
// assignment version of its content (and its answer key) when it is first
// linked to its assignment. Each module's assignment is the class assignment
// with that title, or else a new pre-made one that waits, with no deadline
// and hidden from students, until the teacher gives it. A linked assignment
// moves to its module and grading period. Each class is saved completely or
// not at all.
//
// Run with: npm run seed:lessons (after npm run migrate and seed:examples),
// then npm run seed:handout for the new modules' handout PDFs.

const lessonTitles = (position) => [
    `${position}.1 Lesson Guide`,
    `${position}.2 Learning Activity`,
    `${position}.3 Quiz`,
];
// "Knowledge Check" was this page's old name (migration 058 renamed it);
// still matched so lessons seeded before the rename count as untouched.
const seededTitle = /^\d+\.[123] (Lesson Guide|Learning Activity|Quiz|Knowledge Check)$/;

const lessonGuide = ({ objectives, content }) => [
    ["h", "Learning objectives"],
    ["p", "By the end of this module, you should be able to:"],
    ...objectives.map((text) => ["bullet", text]),
    ...content,
];

async function seedClass(db, classRecord, subject) {
    const [existing] = await db.query(
        "SELECT module_id, title, lessons FROM modules WHERE class_id = ? AND status <> 'archived'",
        [classRecord.class_id]
    );
    let added = 0;
    let premade = 0;

    for (const [index, plan] of subject.modules.entries()) {
        const position = index + 1;
        const titles = lessonTitles(position);
        let module = existing.find((row) => row.title === plan.title);
        if (!module) {
            const [result] = await db.query(
                `INSERT INTO modules (class_id, title, description, lessons, position, grading_period, published, created_by)
                 VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
                [classRecord.class_id, plan.title, plan.description, JSON.stringify(titles), position, plan.term, classRecord.teacher_id]
            );
            module = { module_id: result.insertId, lessons: [] };
            added += 1;
        }

        // Only lesson lists this script made are renumbered.
        const current = Array.isArray(module.lessons) ? module.lessons : [];
        const ownLessons = current.every((title) => seededTitle.test(title));
        await db.query(
            `UPDATE modules SET position = ?, grading_period = ?, published = 1${ownLessons ? ", lessons = ?" : ""} WHERE module_id = ?`,
            ownLessons ? [position, plan.term, JSON.stringify(titles), module.module_id] : [position, plan.term, module.module_id]
        );
        if (!ownLessons) continue;
        await syncLessonRows(db, module.module_id, titles);

        // An archived one counts as there (the teacher removed it on purpose).
        let [[assignment]] = plan.assignment
            ? await db.query(
                `SELECT assignment_id, max_points, status FROM assignments
                 WHERE class_id = ? AND title = ? ORDER BY status = 'archived', assignment_id LIMIT 1`,
                [classRecord.class_id, plan.assignment]
            )
            : [[]];
        const archived = assignment?.status === "archived";
        if (archived) assignment = null;
        if (plan.assignment && !assignment && !archived && classRecord.teacher_id) {
            const maxPoints = rubricTotal(plan.activity) ?? 20;
            const [result] = await db.query(
                `INSERT INTO assignments
                    (subject_id, class_id, module_id, created_by, title, description, due_date, max_points, grading_period, status, assigned_at)
                 VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, 'visible', NULL)`,
                [
                    classRecord.subject_id,
                    classRecord.class_id,
                    module.module_id,
                    classRecord.teacher_id,
                    plan.assignment,
                    `Do the Learning Activity in Module ${position}, "${plan.title}", and submit your work here.`,
                    maxPoints,
                    plan.term
                ]
            );
            assignment = { assignment_id: result.insertId, max_points: maxPoints };
            premade += 1;
        }
        if (assignment) {
            await db.query(
                "UPDATE assignments SET module_id = ?, grading_period = ? WHERE assignment_id = ?",
                [module.module_id, plan.term, assignment.assignment_id]
            );
        }

        const handout = plan.handout ?? handouts[`${subject.code}:${plan.title}`];
        const content = [
            { kind: "reading", body: lessonGuide(handout), quiz: null, assignmentId: null, answerKey: null },
            {
                kind: "activity",
                // The rubric adds up to the linked assignment's points.
                body: assignment ? scaleRubric(plan.activity, assignment.max_points).body : plan.activity,
                quiz: null,
                assignmentId: assignment?.assignment_id ?? null,
                answerKey: plan.activityKey ?? null
            },
            { kind: "quiz", body: null, quiz: plan.quiz, assignmentId: null, answerKey: null },
        ];
        const [rows] = await db.query(
            "SELECT lesson_id, position, assignment_id FROM module_lessons WHERE module_id = ?",
            [module.module_id]
        );
        for (const [lessonIndex, lesson] of content.entries()) {
            const row = rows.find((item) => item.position === lessonIndex + 1);
            if (!row) continue;
            const linking = lesson.assignmentId && !row.assignment_id;
            const json = (value) => value && JSON.stringify(value);
            await db.query(
                `UPDATE module_lessons
                 SET kind = ?,
                     body = ${linking ? "?" : "COALESCE(body, ?)"},
                     answer_key = ${linking ? "?" : "COALESCE(answer_key, ?)"},
                     quiz = COALESCE(quiz, ?),
                     assignment_id = COALESCE(assignment_id, ?)
                 WHERE lesson_id = ?`,
                [lesson.kind, json(lesson.body), json(lesson.answerKey), json(lesson.quiz), lesson.assignmentId, row.lesson_id]
            );
        }
    }
    return { added, premade };
}

async function seedLessons() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        for (const subject of subjects) {
            const [classes] = await db.query(
                `SELECT c.class_id, c.subject_id, c.name, c.teacher_id
                 FROM classes c
                 JOIN subjects s ON s.subject_id = c.subject_id
                 WHERE s.subject_code = ? AND c.status = 'active'
                   AND EXISTS (SELECT 1 FROM modules m WHERE m.class_id = c.class_id)
                 ORDER BY c.name`,
                [subject.code]
            );
            for (const classRecord of classes) {
                await db.beginTransaction();
                try {
                    const { added, premade } = await seedClass(db, classRecord, subject);
                    await db.commit();
                    console.log(`${subject.code} ${classRecord.name}: ${subject.modules.length} modules ready (${added} added, ${premade} pre-made assignments added).`);
                    if (!classRecord.teacher_id) console.log(`  ${classRecord.name} has no teacher, so no pre-made assignments were added.`);
                } catch (error) {
                    await db.rollback();
                    throw error;
                }
            }
        }
        console.log("Done. Run npm run seed:handout to add the new modules' handouts.");
    } finally {
        await db.end();
    }
}

seedLessons().catch((error) => {
    console.error("Adding the lesson pages failed:", error.message);
    process.exit(1);
});
