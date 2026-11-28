import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// ---------------------------------------------------------------------------
// Issue 1: encryptToken must be awaited when sealing cookies
// ---------------------------------------------------------------------------

test("createApplicationGoogleLoginTransaction returns sealed as string, not Promise", async () => {
  const source = readFileSync(
    new URL("../server/lib/auth/application-google-login-cookie.mjs", import.meta.url),
    "utf8",
  );
  // encryptToken must be awaited inside the function body
  assert.ok(
    source.includes("sealed: await encryptToken(env, JSON.stringify(transaction))"),
    "createApplicationGoogleLoginTransaction must await encryptToken",
  );
  // The function itself must be async
  assert.ok(
    source.includes("export async function createApplicationGoogleLoginTransaction"),
    "createApplicationGoogleLoginTransaction must be async",
  );
});

test("sealRegistration returns sealed as string, not Promise", async () => {
  const source = readFileSync(
    new URL("../server/lib/auth/registration-cookie.mjs", import.meta.url),
    "utf8",
  );
  assert.ok(
    source.includes("return await encryptToken(env, payload);"),
    "sealRegistration must await encryptToken",
  );
  assert.ok(
    source.includes("export async function sealRegistration"),
    "sealRegistration must be async",
  );
});

test("google login start route awaits createApplicationGoogleLoginTransaction", async () => {
  const source = readFileSync(
    new URL("../api/auth/google/login/start/index.mjs", import.meta.url),
    "utf8",
  );
  assert.ok(
    source.includes("await createApplicationGoogleLoginTransaction(env)"),
    "google login start must await createApplicationGoogleLoginTransaction",
  );
});

test("google register start route awaits openRegistration", async () => {
  const source = readFileSync(
    new URL("../api/auth/google/register/start/index.mjs", import.meta.url),
    "utf8",
  );
  assert.ok(
    source.includes("await openRegistration("),
    "google register start must await openRegistration",
  );
});

test("register route awaits sealRegistration", async () => {
  const source = readFileSync(
    new URL("../api/auth/register/index.mjs", import.meta.url),
    "utf8",
  );
  assert.ok(
    source.includes("await sealRegistration("),
    "register route must await sealRegistration",
  );
});

// ---------------------------------------------------------------------------
// Issue 2: scope must be accessible in catch block (not block-scoped to try)
// ---------------------------------------------------------------------------

test("login route scope is defined outside try/catch block", async () => {
  const source = readFileSync(
    new URL("../api/auth/login/index.mjs", import.meta.url),
    "utf8",
  );
  // scope must be declared before the route handler's try block,
  // so it is accessible in both try and catch
  const scopeDeclIndex = source.indexOf("const scope = \"login\";");
  const tryIndex = source.indexOf("loginRoute.post(\"/\", async (c) => {");
  const catchIndex = source.indexOf("} catch (error) {");
  assert.ok(scopeDeclIndex < tryIndex, "scope must be declared before route handler try block");
  assert.ok(scopeDeclIndex < catchIndex, "scope must be declared before catch block");
  // Verify scope is used in catch block
  assert.ok(
    source.includes("logApiError(scope, error);"),
    "catch block must reference scope",
  );
  // Verify scope is NOT declared inside try block (which would shadow it in catch)
  const tryBody = source.slice(tryIndex, catchIndex);
  const tryScopeDecls = tryBody.match(/const scope = "login"/g);
  assert.ok(
    !tryScopeDecls || tryScopeDecls.length === 0,
    "scope must not be redeclared inside try block",
  );
});

// ---------------------------------------------------------------------------
// Issue 3: product_categories migration must exist
// ---------------------------------------------------------------------------

test("product_categories migration file exists", async () => {
  const { readdirSync } = await import("node:fs");
  const migrationDir = new URL("../migrations/drizzle/", import.meta.url);
  const migrationFiles = readdirSync(migrationDir);
  const productCategoriesMigration = migrationFiles.find((f) =>
    f.includes("product_categories") || f.startsWith("0002"),
  );
  assert.ok(productCategoriesMigration, "A 0002 migration for product_categories must exist");
});

test("product_categories migration creates the expected table", async () => {
  const { readdirSync } = await import("node:fs");
  const migrationDir = new URL("../migrations/drizzle/", import.meta.url);
  const migrationFiles = readdirSync(migrationDir);
  const targetFile = migrationFiles.find((f) => f.startsWith("0002"));
  assert.ok(targetFile, "0002 migration file must exist");
  const migrationSource = readFileSync(new URL(targetFile, migrationDir), "utf8");
  assert.ok(
    migrationSource.includes("CREATE TABLE \"product_categories\""),
    "Migration must create product_categories table",
  );
  assert.ok(
    migrationSource.includes('"slug" text PRIMARY KEY NOT NULL'),
    "product_categories must have slug primary key",
  );
  assert.ok(
    migrationSource.includes('"name" text NOT NULL'),
    "product_categories must have name column",
  );
  assert.ok(
    migrationSource.includes('"icon" text'),
    "product_categories must have icon column",
  );
  assert.ok(
    migrationSource.includes('"sort_order" integer'),
    "product_categories must have sort_order column",
  );
  assert.ok(
    migrationSource.includes('"is_active" boolean'),
    "product_categories must have is_active column",
  );
});
