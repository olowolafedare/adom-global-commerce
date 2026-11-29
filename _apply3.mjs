import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { Client } from "pg";

const file = "migrations/drizzle/0003_calm_fox.sql";
const sql = readFileSync(file, "utf8");
const hash = createHash("sha256").update(sql).digest("hex");
const statements = sql
  .split("--> statement-breakpoint")
  .map((s) => s.trim())
  .filter(Boolean);

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const applied = await client
  .query("select 1 from drizzle.__drizzle_migrations where hash = $1", [hash])
  .catch(() => ({ rows: [] }));
const col = await client.query(
  "select to_regclass('public.users') as t, 1 as x where exists (select 1 from information_schema.columns where table_schema='public' and table_name='users' and column_name='updated_at')",
);

if (applied.rows.length || col.rows.length) {
  console.log("0003 already applied (hash match or updated_at exists). hash:", hash);
} else {
  await client.query("begin");
  try {
    for (const stmt of statements) {
      await client.query(stmt);
      console.log("applied:", stmt.slice(0, 70).replace(/\s+/g, " "));
    }
    await client.query(
      "insert into drizzle.__drizzle_migrations (hash, created_at) values ($1, $2)",
      [hash, Date.now()],
    );
    await client.query("commit");
    console.log("committed. hash:", hash);
  } catch (e) {
    await client.query("rollback");
    console.error("FAILED, rolled back:", e.message);
    process.exitCode = 1;
  }
}

const check = await client.query(
  "select id, left(hash,16) h, created_at from drizzle.__drizzle_migrations order by id",
);
console.log("migrations now:", check.rows);
const col2 = await client.query(
  "select column_name, data_type, column_default from information_schema.columns where table_schema='public' and table_name='users' and column_name='updated_at'",
);
console.log("users.updated_at:", col2.rows);
await client.end();