import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./packages/database/schema/index.ts",
  out: "./migrations/drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});
