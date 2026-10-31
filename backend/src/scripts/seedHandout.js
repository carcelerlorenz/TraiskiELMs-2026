// Loaded first so UPLOADS_DIR is set before utils/files.js reads it.
import "dotenv/config";
import mysql from "mysql2/promise";
import pool from "../config/database.js";
import { resolveUpload, saveUpload, uploadOnDisk } from "../utils/files.js";
import { handouts } from "./handoutContent.js";
import { buildPdf, fileSlug, handoutBlocks } from "./handoutPdf.js";

// Attaches a sample handout PDF to every module from npm run seed:examples
// (all subjects and sections, published or not), so the student portal's
// Modules tabs have handouts to open. The text for each topic is in
// handoutContent.js. A module that already has a handout is left alone, unless
// its file is missing from the uploads folder (e.g. the database came from
// another computer or a dump): then the PDF is made again. Modules with no
// matching text are listed and skipped.
//
// Run with: npm run seed:handout (after npm run migrate and seed:examples)

async function seedHandouts() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT
    });

    try {
        const [modules] = await db.query(
            `SELECT m.module_id, m.title, m.position, m.handout_name, m.handout_path, c.name AS section, s.subject_code, s.subject_name
             FROM modules m
             JOIN classes c ON c.class_id = m.class_id
             JOIN subjects s ON s.subject_id = c.subject_id
             WHERE m.status <> 'archived'
             ORDER BY s.subject_name, m.position, c.name`
        );
        if (!modules.length) {
            console.log("There are no modules yet. Run npm run seed:examples first.");
            return;
        }

        let added = 0;
        let skipped = 0;
        let restored = 0;
        const missing = new Set();
        const fileExists = (relativePath) => uploadOnDisk(relativePath && resolveUpload(relativePath));
        for (const module of modules) {
            if (module.handout_name && await fileExists(module.handout_path)) {
                skipped += 1;
                continue;
            }
            if (module.handout_name) restored += 1;
            const handout = handouts[`${module.subject_code}:${module.title}`];
            if (!handout) {
                missing.add(`${module.subject_code}: ${module.title}`);
                continue;
            }

            const pdf = buildPdf(
                handoutBlocks(module.title, `${module.subject_name}  |  Module ${module.position} Handout`, handout),
                {
                    documentTitle: `${module.title} - ${module.subject_name}`,
                    footerLabel: `TraiSki  |  ${module.subject_name} - ${module.section}  |  Sample handout for demonstration`
                }
            );
            const saved = await saveUpload("modules", {
                name: `${fileSlug(module.subject_name)}-${fileSlug(module.title)}-Handout.pdf`,
                type: "application/pdf",
                data: pdf.toString("base64")
            });
            await db.query(
                "UPDATE modules SET handout_name = ?, handout_path = ?, handout_type = ?, handout_size = ? WHERE module_id = ?",
                [saved.fileName, saved.filePath, saved.fileType, saved.fileSize, module.module_id]
            );
            console.log(`Added: ${module.subject_name} - ${module.title} (${module.section})`);
            added += 1;
        }

        console.log(`\n${added} handout(s) added (${restored} of them replace a missing file), ${skipped} module(s) already had one.`);
        if (missing.size) {
            console.log(`No handout text for these modules (add them to handoutContent.js):\n  ${[...missing].join("\n  ")}`);
        }
    } finally {
        await db.end();
        // utils/files.js keeps each file in the database through the shared
        // pool; left open, it would keep this script from exiting.
        await pool.end();
    }
}

seedHandouts().catch((error) => {
    console.error("Adding the sample handouts failed:", error.message);
    process.exit(1);
});
