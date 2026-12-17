import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { beforeEach, mock, test } from "node:test";

// ---------------------------------------------------------------------------
// Guards the number of database round trips behind a page view, and the
// account features that need customers.id rather than the session's users.id.
// Every statement is recorded; `answer` supplies the rows for each test.
// ---------------------------------------------------------------------------

let statements = [];
let answer = () => [];

async function run(text, values = []) {
  const sql = text.replace(/\s+/g, " ").trim().toLowerCase();
  statements.push({ sql, values });
  return answer(sql, values);
}
globalThis.__pageLoadQuery = run;

class FakePool {
  on() {}
  async query(text, values) {
    return { rows: await run(text, values) };
  }
  async end() {}
}
mock.module("pg", { exports: { Pool: FakePool, default: { Pool: FakePool } } });

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "./db") {
      const source = "export const query = (text, values) => globalThis.__pageLoadQuery(text, values);";
      return { url: `data:text/javascript,${encodeURIComponent(source)}`, shortCircuit: true };
    }
    if (specifier === "./format") return nextResolve("./format.ts", context);
    return nextResolve(specifier, context);
  },
});

const { getCurrentSession } = await import("../server/lib/auth/session-store.mjs");
const { app } = await import("../server/app.mjs");
const { findProducts, listCategories, parsePage, parsePrice, searchProducts } = await import(
  "../app/lib/catalog.ts"
);
const { addToWishlist, getCustomerOrders, getCustomerWishlist, getOrderDetail, removeFromWishlist } =
  await import("../app/lib/account.ts");

const env = { DATABASE_URL: "postgres://adom-test/adom" };
const MINUTE = 60_000;

beforeEach(() => {
  statements = [];
  answer = () => [];
});

const writes = () => statements.filter(({ sql }) => !sql.startsWith("select"));

// ---------------------------------------------------------------------------
// Session
// ---------------------------------------------------------------------------

function sessionLastUsed(lastUsedAt) {
  answer = (sql) =>
    sql.includes("from sessions s")
      ? [
          {
            id: "session-1",
            user_id: "user-1",
            auth_mode: "local_application_google",
            email: "ada@example.test",
            expires_at: new Date(Date.now() + MINUTE),
            last_used_at: lastUsedAt,
          },
        ]
      : [];
}

test("viewing pages does not write to the session every time", async () => {
  sessionLastUsed(new Date(Date.now() - MINUTE));
  const context = await getCurrentSession(env, "adom_session=token");
  assert.equal(context.user.id, "user-1");
  assert.deepEqual(writes(), []);
});

test("last_used_at is still refreshed when it is old or missing", async () => {
  for (const lastUsedAt of [new Date(Date.now() - 6 * MINUTE), null]) {
    statements = [];
    sessionLastUsed(lastUsedAt);
    await getCurrentSession(env, "adom_session=token");
    assert.equal(writes().length, 1);
    assert.match(writes()[0].sql, /^update sessions set last_used_at/);
  }
});

test("every request still checks that the session is valid and not revoked", async () => {
  assert.equal(await getCurrentSession(env, "adom_session=token"), null);
  assert.match(statements[0].sql, /s\.revoked_at is null and s\.expires_at > \$2/);
});

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------

test("categories are reused for a minute, and failures are not remembered", async () => {
  mock.timers.enable({ apis: ["Date"], now: Date.now() });
  try {
    answer = () => {
      throw new Error("database unavailable");
    };
    await assert.rejects(listCategories());

    answer = () => [{ slug: "fashion", name: "Fashion", icon: null }];
    statements = [];
    assert.equal((await listCategories())[0].slug, "fashion");
    assert.equal((await listCategories())[0].slug, "fashion");
    assert.equal(statements.length, 1);

    mock.timers.tick(MINUTE + 1);
    answer = () => [{ slug: "beauty", name: "Beauty", icon: null }];
    assert.equal((await listCategories())[0].slug, "beauty");
  } finally {
    mock.timers.reset();
  }
});

test("a search counts and lists with the same filters, and findProducts skips the count", async () => {
  answer = (sql) => (sql.includes("count(*)") ? [{ total: 7 }] : []);
  const { total } = await searchProducts({ q: "lamp", category: "home", minPrice: 10 });
  assert.equal(total, 7);
  assert.equal(statements.length, 2);
  assert.deepEqual(statements[0].values, statements[1].values);

  statements = [];
  await findProducts({ limit: 24 });
  assert.equal(statements.length, 1);
});

test("page and price values from the URL cannot break the query", () => {
  for (const value of [undefined, "", "abc", "0", "-3", "Infinity", "1e400"]) {
    assert.equal(parsePage(value), 1, `page=${value}`);
  }
  assert.equal(parsePage("2"), 2);
  assert.equal(parsePage("2.9"), 2);
  for (const value of [undefined, "", "abc", "Infinity"]) {
    assert.equal(parsePrice(value), undefined, `min=${value}`);
  }
  assert.equal(parsePrice("0"), 0);
  assert.equal(parsePrice("1500.50"), 1500.5);
});

// ---------------------------------------------------------------------------
// Orders and wishlist
// ---------------------------------------------------------------------------

const isCustomerLookup = (sql) => sql.startsWith("select c.id from users u join customers c");

const accountCalls = {
  getCustomerOrders: () => getCustomerOrders("user-1"),
  getOrderDetail: () => getOrderDetail("order-1", "user-1"),
  getCustomerWishlist: () => getCustomerWishlist("user-1"),
  addToWishlist: () => addToWishlist("user-1", "product-1"),
  removeFromWishlist: () => removeFromWishlist("user-1", "product-1"),
};

test("orders and wishlist use the customer linked to the user", async () => {
  for (const [name, call] of Object.entries(accountCalls)) {
    statements = [];
    answer = (sql) => (isCustomerLookup(sql) ? [{ id: "customer-1" }] : []);
    await call();
    const rest = statements.filter(({ sql }) => !isCustomerLookup(sql));
    assert.ok(rest.length > 0, name);
    for (const { values } of rest) {
      assert.ok(values.includes("customer-1"), `${name} must use customers.id`);
      assert.ok(!values.includes("user-1"), `${name} must not use users.id`);
    }
  }
});

test("a user without a customer record reads nothing and writes nothing", async () => {
  for (const [name, call] of Object.entries(accountCalls)) {
    statements = [];
    const result = await call();
    assert.ok(statements.every(({ sql }) => isCustomerLookup(sql)), name);
    assert.ok(!result || result.length === 0, name);
  }
});

// ---------------------------------------------------------------------------
// Add address form
// ---------------------------------------------------------------------------

test("POST /api/addresses accepts the account page form as well as JSON", async () => {
  answer = (sql, values) => {
    if (sql.includes("from sessions s")) return [{ id: "user-1", auth_mode: "local_application_google" }];
    if (sql.startsWith("select auth_subject from users")) return [{ auth_subject: "subject-1" }];
    if (sql.includes("from customers where auth_subject")) return [{ id: "customer-1" }];
    if (sql.startsWith("insert into customer_addresses")) return [{ address: values[4], city: values[5] }];
    return [];
  };
  const post = (init) =>
    app.request(
      "/api/addresses",
      { method: "POST", ...init, headers: { cookie: "adom_session=token", ...init.headers } },
      env,
    );

  const form = await post({
    body: new URLSearchParams({ address: "7 Form Street", city: "Lagos", isDefault: "true" }),
  });
  assert.equal(form.status, 303);
  assert.equal(form.headers.get("location"), "/account/addresses");
  const insert = statements.find(({ sql }) => sql.startsWith("insert into customer_addresses"));
  assert.equal(insert.values[0], "customer-1");
  assert.equal(insert.values[4], "7 Form Street");

  const json = await post({
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ address: "8 Json Street", city: "Lagos" }),
  });
  assert.equal(json.status, 201);
  assert.equal((await json.json()).address.address, "8 Json Street");

  const incomplete = await post({ body: new URLSearchParams({ address: "7 Form Street", city: "" }) });
  assert.equal(incomplete.status, 400);
});
