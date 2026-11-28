import assert from "node:assert/strict";
import { test } from "node:test";
import mock from "node:mock";

let capturedQuery = null;
let capturedValues = null;

await mock.module("../../../packages/database/client/index.mjs", () => ({
  sql: mock.fn(() => ({
    query: mock.fn(async (text, values) => {
      capturedQuery = text;
      capturedValues = values;
      return [{ id: "user-1", email: null, name: null, central_auth_subject: "sub-1" }];
    }),
    close: mock.fn(async () => {}),
  })),
  hasDatabase: mock.fn(() => true),
}));

const { ensureLocalAccount } = await import("../../../server/lib/auth/account-store.mjs");

test("ensureLocalAccount includes auth_subject in users INSERT", async () => {
  capturedQuery = null;
  capturedValues = null;
  await ensureLocalAccount({}, { id: "sub-1", email: null });
  assert.ok(capturedQuery, "SQL query was captured");
  assert.ok(capturedQuery.includes("auth_subject"), "INSERT must include auth_subject column");
  assert.ok(
    capturedQuery.includes("VALUES ($1, $1, $2, 'central_auth', $3)"),
    "auth_subject must share central_auth_subject value",
  );
  assert.deepEqual(capturedValues, ["sub-1", null, true], "Values must match placeholders");
});

test("ensureLocalAccount returns account from users table", async () => {
  capturedQuery = null;
  capturedValues = null;
  const account = await ensureLocalAccount({}, { id: "sub-1", email: "user@example.com" });
  assert.deepEqual(account, { id: "user-1", email: null, name: null });
});

test("ensureLocalAccount throws when identity id is missing", async () => {
  await assert.rejects(
    () => ensureLocalAccount({}, { id: undefined, email: null }),
    { message: "Central Auth identity ID is required" },
  );
});
