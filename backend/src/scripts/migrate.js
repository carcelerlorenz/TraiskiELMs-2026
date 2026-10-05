import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// Applies every migrations/*.sql file that has not been applied yet, in name order.
const migrationsDir = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../migrations"
);

async function migrate() {
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT,
        multipleStatements: true
    });

    try {
        await connection.query(
            `CREATE TABLE IF NOT EXISTS schema_migrations (
                name VARCHAR(255) NOT NULL PRIMARY KEY,
                applied_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
             )`
        );

        const [appliedRows] = await connection.query("SELECT name FROM schema_migrations");
        const applied = new Set(appliedRows.map((row) => row.name));
        const files = (await fs.readdir(migrationsDir))
            .filter((file) => file.endsWith(".sql"))
            .sort();

        for (const file of files) {
            if (applied.has(file)) continue;
            const sql = await fs.readFile(path.join(migrationsDir, file), "utf8");
            console.log(`Applying ${file}...`);
            await connection.query(sql);
            await connection.query("INSERT INTO schema_migrations (name) VALUES (?)", [file]);
        }

        console.log("Migrations are up to date.");
    } finally {
        await connection.end();
    }
}

migrate().catch((error) => {
    console.error("Migration failed:", error.message);
    process.exit(1);
});
