// One command to get a copy of TraiSki ready: npm run setup
// Runs every step in the right order. Each step only adds what is missing,
// so it is safe on a new empty database and on one that already has data
// (for example after git pull, or after importing a dump).
//   1. migrate        create or update the tables
//   2. seed:demo      the admin, teacher123, student123, teacher456 and student456 logins
//   3. seed:examples  the example school (people, classes, work, posts)
//      seed:answers   realistic written answers in place of old placeholders
//      seed:grade12   Grade 12 STEM (Aristotle) from the school's schedule
//   4. seed:lessons   lesson pages, quizzes and activities for every module
//   5. sync:rubrics   activity rubrics add up to the assignment points
//   6. seed:handout   the handout PDFs (and any whose file is missing)
import { spawnSync } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const scripts = path.dirname(fileURLToPath(import.meta.url));
const steps = [
    ["Updating the database tables", "migrate.js"],
    ["Adding the demo logins", "seedDemoAccounts.js"],
    ["Adding the example school data", "seedExamples.js"],
    ["Updating sample written answers", "refreshSampleAnswers.js"],
    ["Adding Grade 12 STEM", "seedGrade12.js"],
    ["Adding lesson pages, quizzes and activities", "seedLessons.js"],
    ["Matching rubrics to assignment points", "syncRubrics.js"],
    ["Adding handout PDFs", "seedHandout.js"],
];

for (const [index, [label, file]] of steps.entries()) {
    console.log(`\n[${index + 1}/${steps.length}] ${label}...`);
    const result = spawnSync(process.execPath, [path.join(scripts, file)], { stdio: "inherit" });
    if (result.status !== 0) {
        console.error(`\nSetup stopped: "${label}" failed. Fix the error above, then run npm run setup again.`);
        process.exit(result.status ?? 1);
    }
}
console.log("\nTraiSki is ready. Start it with npm run dev (backend) and npm run dev (frontend).");
