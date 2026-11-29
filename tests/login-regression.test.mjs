import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const accountStorePath = new URL("../server/lib/auth/account-store.mjs", import.meta.url);
const accountStoreSource = readFileSync(accountStorePath, "utf8");

test("ensureLocalAccount SQL includes auth_subject in users INSERT", () => {
  assert.ok(
    accountStoreSource.includes("auth_subject"),
    "account-store.mjs must include auth_subject column in users INSERT",
  );
  assert.ok(
    accountStoreSource.includes("VALUES ($1, $1, $2, 'central_auth', $3)"),
    "auth_subject must share central_auth_subject value to satisfy NOT NULL constraint",
  );
  assert.ok(
    accountStoreSource.includes("auth_subject = COALESCE(EXCLUDED.auth_subject, users.auth_subject)"),
    "ON CONFLICT must preserve existing auth_subject",
  );
});

test("ensureLocalAccount throws when identity id is missing", async () => {
  const { ensureLocalAccount } = await import(accountStorePath);
  await assert.rejects(
    () => ensureLocalAccount({}, { id: undefined, email: null }),
    { message: "Central Auth identity ID is required" },
  );
});

test("ensureLocalAccount users upsert does not reference updated_at", () => {
  const usersBlock = accountStoreSource.slice(
    accountStoreSource.indexOf("INSERT INTO users"),
    accountStoreSource.indexOf("INSERT INTO customers"),
  );
  assert.ok(usersBlock.length > 0, "users upsert block must be present");
  assert.ok(
    !usersBlock.includes("updated_at"),
    "users table has no updated_at column; the upsert must not reference it",
  );
});

test("ensureLocalAccount provisions atomically and is safe to retry", () => {
  assert.ok(
    accountStoreSource.includes("db.transaction("),
    "user + customer provisioning must run in one transaction",
  );
  const usersBlock = accountStoreSource.slice(
    accountStoreSource.indexOf("INSERT INTO users"),
    accountStoreSource.indexOf("INSERT INTO customers"),
  );
  const customersBlock = accountStoreSource.slice(
    accountStoreSource.indexOf("INSERT INTO customers"),
  );
  assert.ok(
    usersBlock.includes("ON CONFLICT (central_auth_subject)"),
    "users upsert must be idempotent on central_auth_subject",
  );
  assert.ok(
    customersBlock.includes("ON CONFLICT (auth_subject)"),
    "customers upsert must be idempotent on auth_subject",
  );
  assert.ok(
    customersBlock.includes("updated_at = now()"),
    "customers table does have updated_at and should maintain it",
  );
});
