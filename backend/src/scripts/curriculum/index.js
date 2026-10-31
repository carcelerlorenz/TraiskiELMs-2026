import bio2 from "./bio2.js";
import cpar from "./cpar.js";
import entrep from "./entrep.js";
import genchem1 from "./genchem1.js";
import genphys1 from "./genphys1.js";
import hgp from "./hgp.js";
import hope from "./hope.js";
import iii from "./iii.js";
import kasaysayan from "./kasaysayan.js";
import mabkom from "./mabkom.js";
import existing from "./existing.js";

// The strengthened senior high curriculum taught at SRTVHS (sections EDISON,
// Grade 11 STEM, and ARISTOTLE, Grade 12 STEM). Used by seedCurriculum.js.
//
// courses: subjects whose modules are written here. Six modules each, two
// per term:
//   language                       optional "fil": handout headings in Filipino
//   title, description, term       "1st Term" | "2nd Term" | "3rd Term"
//   handout                        { objectives, content, questions, answers }
//                                  (blocks as in ../handoutContent.js)
//   assignments                    pre-made file-upload assignments, each
//                                  { title, instructions, rubric: [[criterion, points], ...] }
//                                  (points = the rubric's total)
// existing: subjects that keep the modules they have (see existing.js).
// Every subject gets at least five pre-made assignments per term.
export const courses = [bio2, mabkom, kasaysayan, hgp, cpar, entrep, genchem1, genphys1, hope, iii];
export { existing };

export const terms = ["1st Term", "2nd Term", "3rd Term"];
export const minimumPerTerm = 5;

// The subjects Grade 11 STEM no longer takes: the old curriculum's
// Empowerment Technologies, UCSP, and PE and Health, and the electives that
// EDISON's schedule does not include.
export const retiredSubjects = ["EMTECH", "UCSP", "PEH", "BIO1", "CHEM1", "EARTHSPACE1", "FINMATH1", "FINMATH2", "PHYS1"];

// What students are told about the upload and the scoring, after each
// assignment's own instructions, in the subject's language.
const closing = {
    en: { upload: "Submit your work as a file: PDF, Word, PowerPoint, Excel, a photo (JPG or PNG), or a ZIP of several files.", scoring: (points) => `Scoring (${points} points)` },
    fil: { upload: "Ipasa ang iyong gawa bilang file: PDF, Word, PowerPoint, Excel, larawan (JPG o PNG), o ZIP ng ilang file.", scoring: (points) => `Pagmamarka (${points} puntos)` }
};

export const assignmentPoints = (assignment) => assignment.rubric.reduce((sum, [, points]) => sum + points, 0);

// The instructions saved with the assignment (one paragraph: the page shows
// it as a single block of text).
export const assignmentText = (assignment, language = "en") => {
    const { upload, scoring } = closing[language];
    return `${assignment.instructions} ${upload} ${scoring(assignmentPoints(assignment))}: ${assignment.rubric.map(([criterion, points]) => `${criterion}, ${points}`).join("; ")}.`;
};

// ----- Checks ----------------------------------------------------------------

const blockTypes = { h: 1, p: 1, bullet: 1, note: 1, term: 2, table: 1 };
const isText = (value) => typeof value === "string" && value.trim().length > 0;

function checkBlocks(problems, where, blocks) {
    if (!Array.isArray(blocks) || !blocks.length) return problems.push(`${where}: must be a non-empty list of blocks`);
    blocks.forEach((block, index) => {
        const [type, ...args] = Array.isArray(block) ? block : [];
        const at = `${where}[${index}]`;
        if (!(type in blockTypes)) return problems.push(`${at}: unknown block type ${JSON.stringify(type)}`);
        if (args.length !== blockTypes[type]) return problems.push(`${at}: "${type}" takes ${blockTypes[type]} value(s)`);
        if (type === "table") {
            const { rows, widths } = args[0] ?? {};
            if (!Array.isArray(rows) || rows.length < 2) return problems.push(`${at}: table needs a header row and data rows`);
            if (rows.some((row) => row.length !== rows[0].length)) problems.push(`${at}: table rows have different lengths`);
            if (widths && (widths.length !== rows[0].length || Math.abs(widths.reduce((a, b) => a + b, 0) - 1) > 0.01)) {
                problems.push(`${at}: widths must have one value per column and add up to 1`);
            }
        } else if (!args.every(isText)) {
            problems.push(`${at}: empty text`);
        }
    });
}

function checkAssignment(problems, where, assignment, titles, language = "en") {
    if (!isText(assignment.title) || assignment.title.length > 200) problems.push(`${where}: title missing or longer than 200 characters`);
    if (titles.has(assignment.title)) problems.push(`${where}: title "${assignment.title}" is used twice`);
    titles.add(assignment.title);
    if (!isText(assignment.instructions)) problems.push(`${where}: instructions missing`);
    if (!Array.isArray(assignment.rubric) || !assignment.rubric.length
        || !assignment.rubric.every(([criterion, points]) => isText(criterion) && Number.isInteger(points) && points > 0)) {
        problems.push(`${where}: rubric must be [criterion, whole points] pairs`);
    } else if (assignmentPoints(assignment) < 10 || assignmentPoints(assignment) > 100) {
        // The teacher's Give dialog takes 10 to 100 points.
        problems.push(`${where}: rubric totals ${assignmentPoints(assignment)} points; must be 10 to 100`);
    } else if (assignmentText(assignment, language).length > 3000) {
        problems.push(`${where}: instructions longer than 3000 characters`);
    }
}

// Returns a list of problems (empty when the content is fine).
// handoutFor(code, title): the existing handout text of an existing module.
export function checkCurriculum(handoutFor) {
    const problems = [];
    const ascii = (where, value) => {
        const bad = JSON.stringify(value).match(/[^\x20-\x7e]/g);
        if (bad) problems.push(`${where}: non-ASCII characters ${[...new Set(bad)].join(" ")}`);
    };
    for (const course of courses) {
        const titles = new Set();
        const perTerm = Object.fromEntries(terms.map((term) => [term, 0]));
        if (course.modules.length !== 6) problems.push(`${course.code}: expected 6 modules, found ${course.modules.length}`);
        if (course.language !== undefined && !(course.language in closing)) problems.push(`${course.code}: unknown language ${course.language}`);
        course.modules.forEach((module, index) => {
            const where = `${course.code} ${index + 1} "${module.title}"`;
            ascii(where, module);
            const term = terms[Math.floor(index / 2)];
            if (module.term !== term) problems.push(`${where}: term should be ${term}`);
            if (!isText(module.description)) problems.push(`${where}: description missing`);
            const { handout } = module;
            for (const key of ["objectives", "questions", "answers"]) {
                if (!Array.isArray(handout?.[key]) || !handout[key].length || !handout[key].every(isText)) problems.push(`${where}: handout.${key} must be a list of text`);
            }
            if (handout?.questions?.length !== handout?.answers?.length) problems.push(`${where}: handout needs one answer per question`);
            checkBlocks(problems, `${where} handout.content`, handout?.content);
            (module.assignments ?? []).forEach((assignment, number) => {
                checkAssignment(problems, `${where} assignment ${number + 1}`, assignment, titles, course.language);
                perTerm[module.term] += 1;
            });
        });
        for (const [term, count] of Object.entries(perTerm)) {
            if (count < minimumPerTerm) problems.push(`${course.code}: ${term} has ${count} assignments, needs at least ${minimumPerTerm}`);
        }
    }
    for (const subject of existing) {
        const titles = new Set();
        for (const [moduleTitle, list] of Object.entries(subject.assignments)) {
            if (!handoutFor(subject.handoutsFrom, moduleTitle)) problems.push(`${subject.code}: no handout text for "${moduleTitle}" under ${subject.handoutsFrom}`);
            list.forEach((assignment, number) => {
                const where = `${subject.code} "${moduleTitle}" assignment ${number + 1}`;
                ascii(where, assignment);
                checkAssignment(problems, where, assignment, titles);
            });
        }
    }
    return problems;
}
