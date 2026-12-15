import { serve } from "@hono/node-server";
import { app } from "./app.mjs";
import { hasDatabase } from "../packages/database/client/index.mjs";

const port = 8787;
const hostname = "127.0.0.1";

serve({ fetch: app.fetch, port, hostname }, (info) => {
  console.log(`Adom API listening on http://${hostname}:${info.port}`);
  console.log(`  database: ${hasDatabase() ? "configured" : "missing DATABASE_URL"}`);
});
