// Runs every browser test (*.e2e.mjs) one after another and prints a summary.
// Needs the backend (port 4000) and frontend (port 5173) running on a
// development database; see the README. Usage: npm test  (or: node run-all.mjs consent)
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));
const screenshots = path.join(here, "screenshots");
fs.mkdirSync(screenshots, { recursive: true });
const only = process.argv[2];
const files = fs.readdirSync(here)
    .filter((name) => name.endsWith(".e2e.mjs") && (!only || name.includes(only)))
    .sort();

const run = (file) => new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(here, file)], { cwd: screenshots });
    let output = "";
    const keep = (chunk) => {
        output += chunk;
        process.stdout.write(chunk);
    };
    child.stdout.on("data", keep);
    child.stderr.on("data", keep);
    child.on("close", (code) => {
        const summary = output.match(/(\d+)\/(\d+) passed/);
        const failed = /^FAIL /m.test(output) || code !== 0 || !summary || summary[1] !== summary[2];
        resolve({ file, failed, summary: summary ? summary[0] : `exited with code ${code}` });
    });
});

const results = [];
for (const file of files) {
    console.log(`\n=== ${file}`);
    results.push(await run(file));
}
console.log("\nSummary");
for (const { file, failed, summary } of results) console.log(`${failed ? "FAIL" : "ok  "}  ${file}  ${summary}`);
const failures = results.filter((result) => result.failed).length;
console.log(failures ? `\n${failures} of ${results.length} test files failed.` : `\nAll ${results.length} test files passed.`);
process.exitCode = failures ? 1 : 0;
