import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Set DATABASE_URL before running migrations.");

const migrationsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../migrations");
const client = new Client({ connectionString });

try {
  await client.connect();
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);

  const applied = new Set((await client.query("SELECT name FROM schema_migrations")).rows.map((row) => row.name));
  const files = (await readdir(migrationsDir)).filter((file) => /^\d+_[\w-]+\.sql$/.test(file)).sort();

  for (const name of files) {
    if (applied.has(name)) continue;
    const migration = await readFile(path.join(migrationsDir, name), "utf8");
    await client.query("BEGIN");
    try {
      await client.query("SELECT pg_advisory_xact_lock(hashtext('adom_schema_migrations'))");
      const latest = await client.query("SELECT 1 FROM schema_migrations WHERE name=$1", [name]);
      if (latest.rowCount) {
        await client.query("COMMIT");
        continue;
      }
      await client.query(migration);
      await client.query("INSERT INTO schema_migrations(name) VALUES ($1)", [name]);
      await client.query("COMMIT");
      console.log(`Applied migration ${name}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
  console.log("Database migrations are up to date.");
} finally {
  await client.end();
}
