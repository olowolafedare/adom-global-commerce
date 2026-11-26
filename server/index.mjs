import { serve } from "@hono/node-server";
import { app } from "./app.mjs";
import { hasDatabase } from "../packages/database/client/index.mjs";

const port = Number(process.env.ADOM_API_PORT ?? 8787);
const hostname = process.env.HOST ?? "127.0.0.1";

serve({ fetch: app.fetch, port, hostname }, (info) => {
  console.log(`Adom API listening on http://${hostname}:${info.port}`);
  console.log(`  database: ${hasDatabase() ? "configured" : "missing DATABASE_URL"}`);
});
