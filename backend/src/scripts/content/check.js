import { subjects, terms } from "./index.js";
import { handouts } from "../handoutContent.js";

// Checks the course content files for mistakes before seeding.
// Run with: node src/scripts/content/check.js [SUBJECT_CODE ...]

const only = process.argv.slice(2).map((code) => code.toUpperCase());
const problems = [];
const blockTypes = { h: 1, p: 1, bullet: 1, note: 1, term: 2, table: 1 };

const isText = (value) => typeof value === "string" && value.trim().length > 0;
// The PDFs use the built-in Helvetica fonts, so content must be plain ASCII.
const checkAscii = (where, value) => {
    const bad = JSON.stringify(value).match(/[^\x20-\x7e]/g);
    if (bad) problems.push(`${where}: non-ASCII characters ${[...new Set(bad)].join(" ")}`);
};

function checkBlocks(where, blocks) {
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

for (const subject of subjects) {
    if (only.length && !only.includes(subject.code)) continue;
    const { code, modules } = subject;
    if (modules.length !== 8) problems.push(`${code}: expected 8 modules, found ${modules.length}`);
    modules.forEach((module, index) => {
        const where = `${code} ${index + 1} "${module.title}"`;
        checkAscii(where, module);
        // The modules are spread evenly over the three terms (8 modules: 3, 3, 2).
        const term = terms[Math.floor((index * terms.length) / modules.length)];
        if (module.term !== term) problems.push(`${where}: term should be ${term}`);

        const handout = module.handout ?? handouts[`${code}:${module.title}`];
        if (!handout) {
            problems.push(`${where}: no handout`);
        } else {
            for (const key of ["objectives", "questions", "answers"]) {
                if (!Array.isArray(handout[key]) || !handout[key].length || !handout[key].every(isText)) problems.push(`${where}: handout.${key} must be a list of text`);
            }
            if (handout.questions?.length !== handout.answers?.length) problems.push(`${where}: handout needs one answer per question`);
            checkBlocks(`${where} handout.content`, handout.content);
        }

        checkBlocks(`${where} activity`, module.activity);
        if (module.activityKey !== undefined) checkBlocks(`${where} activityKey`, module.activityKey);

        if (!Array.isArray(module.quiz) || module.quiz.length !== 5) {
            problems.push(`${where}: quiz must have exactly 5 questions`);
        } else {
            module.quiz.forEach((item, number) => {
                const at = `${where} quiz[${number}]`;
                if (!isText(item.question) || !isText(item.explanation)) problems.push(`${at}: needs question and explanation text`);
                if (!Array.isArray(item.choices) || item.choices.length !== 4 || !item.choices.every(isText)) problems.push(`${at}: needs exactly 4 choices`);
                else if (new Set(item.choices).size !== 4) problems.push(`${at}: choices must be different`);
                if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer > 3) problems.push(`${at}: answer must be 0, 1, 2 or 3`);
            });
            const answers = module.quiz.map((item) => item.answer);
            if (new Set(answers).size === 1) problems.push(`${where}: every quiz answer is in the same position; vary them`);
        }
    });
}

if (problems.length) {
    console.log(`${problems.length} problem(s):\n- ${problems.join("\n- ")}`);
    process.exit(1);
}
console.log(`Content OK${only.length ? ` for ${only.join(", ")}` : ""}.`);
