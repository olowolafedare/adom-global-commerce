import assert from "node:assert/strict";
import { mock, test } from "node:test";

// ---------------------------------------------------------------------------
// In-memory stand-in for the Postgres pool
// Only the statements used by the Google sign-in and account routes are
// implemented; anything else fails loudly so the test cannot silently drift
// ---------------------------------------------------------------------------

const db = {
  users: [],
  customers: [],
  sessions: [],
  orders: [],
  sequence: 0,
};

// Column set from migrations/drizzle/0000_cloudy_bedlam.sql Selecting anything
// else is what turned the post-auth "Not authenticated" into a 500 in production
const SCHEMA_COLUMNS = {
  customers: ["id", "auth_subject", "email", "name", "phone", "created_at", "updated_at"],
  customer_addresses: ["id", "customer_id", "label", "recipient", "phone", "address", "city", "region", "country_code", "is_default", "created_at", "updated_at"],
  orders: ["id", "ref", "customer_id", "address", "city", "phone", "subtotal", "delivery_fee", "discount_total", "total", "currency", "status", "created_at", "updated_at"],
};

function assertKnownColumns(statement) {
  const match = statement.match(/^select (.+?) from ([a-z_]+) (where|order by|limit)/);
  if (!match) return;
  const [, selectList, table] = match;
  const columns = SCHEMA_COLUMNS[table];
  if (!columns) return;
  for (const entry of selectList.split(",")) {
    const column = entry.trim().split(/\s+as\s+/)[0].split(".").pop();
    assert.ok(
      columns.includes(column),
      `query selects ${table}.${column}, which does not exist in the migration schema`,
    );
  }
}

function nextId(prefix) {
  db.sequence += 1;
  return `${prefix}-${db.sequence}`;
}

function normalize(statement) {
  return statement.replace(/\s+/g, " ").trim().toLowerCase();
}

async function runQuery(text, values = []) {
  const statement = normalize(text);
  assertKnownColumns(statement);

  if (
    statement.startsWith("begin") ||
    statement.startsWith("commit") ||
    statement.startsWith("rollback")
  ) {
    return { rows: [] };
  }

  if (statement.includes("insert into users")) {
    const [subject, email] = values;
    let user = db.users.find((row) => row.central_auth_subject === subject);
    if (!user) {
      user = {
        id: nextId("user"),
        central_auth_subject: subject,
        auth_subject: subject,
        email: email ?? null,
        name: null,
      };
      db.users.push(user);
    } else if (email) {
      user.email = email;
    }
    return {
      rows: [
        {
          id: user.id,
          email: user.email,
          name: user.name,
          central_auth_subject: user.central_auth_subject,
        },
      ],
    };
  }

  if (statement.includes("insert into customers")) {
    const [subject, email, name, phone] = values;
    let customer = db.customers.find((row) => row.auth_subject === subject);
    if (!customer) {
      customer = {
        id: nextId("customer"),
        auth_subject: subject,
        email,
        name,
        phone,
        country_code: null,
        xedruo_id: null,
        role: "customer",
      };
      db.customers.push(customer);
    } else {
      customer.email = email || customer.email;
      customer.name = name ?? customer.name;
      customer.phone = phone || customer.phone;
    }
    return { rows: [customer] };
  }

  if (statement.includes("insert into sessions")) {
    const [
      userId,
      tokenHash,
      authMode,
      accessToken,
      refreshToken,
      accessTokenExpiresAt,
      expiresAt,
    ] = values;
    if (db.sessions.some((row) => row.token_hash === tokenHash)) {
      return { rows: [] };
    }
    db.sessions.push({
      id: nextId("session"),
      user_id: userId,
      token_hash: tokenHash,
      auth_mode: authMode,
      access_token_encrypted: accessToken,
      refresh_token_encrypted: refreshToken,
      access_token_expires_at: accessTokenExpiresAt,
      expires_at: expiresAt,
      revoked_at: null,
    });
    return { rows: [] };
  }

  if (statement.includes("update sessions set last_used_at")) {
    return { rows: [] };
  }

  if (statement.includes("update sessions set revoked_at")) {
    const session = db.sessions.find((row) => row.token_hash === values[1]);
    if (session) session.revoked_at = values[0];
    return { rows: [] };
  }

  if (statement.includes("from sessions s") && statement.includes("join users u")) {
    const [tokenHash] = values;
    const session = db.sessions.find(
      (row) =>
        row.token_hash === tokenHash &&
        !row.revoked_at &&
        new Date(row.expires_at) > new Date(),
    );
    if (!session) return { rows: [] };
    const user = db.users.find((row) => row.id === session.user_id);
    if (!user) return { rows: [] };
    // sessionContext selects u.id while getCurrentSession selects s.id
    if (statement.includes("select u.id")) {
      return {
        rows: [{ ...session, id: user.id, email: user.email, name: user.name }],
      };
    }
    return {
      rows: [{ ...session, user_id: user.id, email: user.email, name: user.name }],
    };
  }

  if (statement.includes("select auth_subject from users")) {
    const user = db.users.find((row) => row.id === values[0]);
    return { rows: user ? [{ auth_subject: user.auth_subject }] : [] };
  }

  if (statement.includes("from customers where auth_subject")) {
    const customer = db.customers.find((row) => row.auth_subject === values[0]);
    return { rows: customer ? [customer] : [] };
  }

  if (statement.includes("from customer_addresses")) {
    return { rows: [] };
  }

  if (statement.includes("from orders where customer_id")) {
    const [customerId] = values;
    return {
      rows: db.orders.filter((row) => row.customer_id === customerId),
    };
  }

  throw new Error(`Unhandled SQL in the in-memory database: ${statement}`);
}

class FakePool {
  async query(text, values) {
    return runQuery(text, values);
  }

  async connect() {
    return {
      query: (text, values) => runQuery(text, values),
      release() {},
    };
  }

  async end() {}
}

class FakeClient extends FakePool {
  async connect() {
    return this;
  }
}

const pgExports = {
  Pool: FakePool,
  Client: FakeClient,
  default: { Pool: FakePool, Client: FakeClient },
};

mock.module("pg", { exports: pgExports });

const { app } = await import("../server/app.mjs");
const {
  ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE,
  createApplicationGoogleLoginTransaction,
} = await import("../server/lib/auth/application-google-login-cookie.mjs");
const { createSession } = await import("../server/lib/auth/session-store.mjs");
const { ensureLocalAccount } = await import("../server/lib/auth/account-store.mjs");

const env = {
  DATABASE_URL: "postgres://adom-test/adom",
  ADOM_FRONTEND_ORIGIN: "https://adom.example",
  ADOM_BACKEND_ORIGIN: "https://adom.example",
  XEDRUO_CENTRAL_AUTH_URL: "https://auth.example",
  XEDRUO_CENTRAL_AUTH_API_KEY: "test-api-key",
  ADOM_SESSION_SECRET: "unit-test-session-secret-value-0123456789",
  ADOM_SESSION_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
};

function sessionCookieFrom(response) {
  const header = response.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith("adom_session="));
  assert.ok(header, "response must set the Adom session cookie");
  return header.split(";")[0];
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}

async function withCentralAuth(handler, operation) {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    calls.push(url);
    return handler(url, init);
  };
  try {
    return await operation(calls);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

// ---------------------------------------------------------------------------
// Google sign-in creates a session with no Central Auth access token; account
// routes must work from the Adom session alone
// ---------------------------------------------------------------------------

test("google sign-in reaches /api/customers and /api/orders without a Central Auth token", async () => {
  const { transaction, sealed } =
    await createApplicationGoogleLoginTransaction(env);

  await withCentralAuth(
    (url) => {
      if (url === "https://auth.example/v1/oauth/google/application/exchange") {
        return jsonResponse({ identity: { id: "central-google-1" } });
      }
      if (url === "https://auth.example/v1/auth/me") {
        return jsonResponse({ user: { id: "central-google-1" } });
      }
      throw new Error(`Unexpected Central Auth call: ${url}`);
    },
    async (calls) => {
      const callback = await app.request(
        `/api/auth/google/callback?code=test-code&state=${transaction.state}`,
        {
          headers: {
            cookie: `${ADOM_APPLICATION_GOOGLE_LOGIN_COOKIE}=${sealed}`,
          },
        },
        env,
      );

      assert.equal(callback.status, 302);
      assert.equal(
        callback.headers.get("location"),
        "https://adom.example/account",
      );
      const cookie = sessionCookieFrom(callback);

      const sessionResponse = await app.request(
        "/api/auth/session",
        { headers: { cookie } },
        env,
      );
      assert.equal(sessionResponse.status, 200);
      const session = await sessionResponse.json();
      const user = db.users.find(
        (row) => row.auth_subject === "central-google-1",
      );
      assert.equal(session.user.id, user.id);

      const customersResponse = await app.request(
        "/api/customers",
        { headers: { cookie } },
        env,
      );
      assert.equal(customersResponse.status, 200);
      const customers = await customersResponse.json();
      const customer = db.customers.find(
        (row) => row.auth_subject === "central-google-1",
      );
      assert.equal(customers.customer.id, customer.id);
      assert.equal(customers.customer.role, "customer");

      db.orders.push({
        id: "order-1",
        ref: "ADM-TEST-1",
        customer_id: customer.id,
        status: "placed",
        total: "12500.00",
        address: "12 Market Road",
        city: "Lagos",
        created_at: "2026-12-02T10:00:00.000Z",
      });

      const ordersResponse = await app.request(
        "/api/orders",
        { headers: { cookie } },
        env,
      );
      assert.equal(ordersResponse.status, 200);
      const orders = await ordersResponse.json();
      assert.equal(orders.orders.length, 1);
      assert.equal(orders.orders[0].reference, "ADM-TEST-1");
      assert.equal(orders.orders[0].stage, "placed");
      assert.equal(orders.orders[0].total, 12500);
      assert.equal(orders.orders[0].delivery.line1, "12 Market Road");

      assert.equal(
        calls.filter((url) => url === "https://auth.example/v1/auth/me").length,
        0,
        "Google-created sessions must not be re-verified against Central Auth",
      );
    },
  );
});

// ---------------------------------------------------------------------------
// An expired upstream access token must not sign out a valid Adom session
// ---------------------------------------------------------------------------

test("an expired upstream access token keeps the local session usable", async () => {
  const account = await ensureLocalAccount(env, {
    id: "central-email-1",
    email: "buyer@adom.example",
  });
  const session = await createSession({
    env,
    userId: account.id,
    accessToken: "expired-access-token",
    refreshToken: "refresh-token",
    accessTokenExpiresAt: new Date(Date.now() - 60_000),
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    userAgent: "test",
    secure: false,
  });
  const cookie = session.cookieHeader.split(";")[0];

  await withCentralAuth(
    (url) => {
      if (url === "https://auth.example/v1/auth/me") {
        return jsonResponse({ error: "Invalid or expired access token" }, 401);
      }
      throw new Error(`Unexpected Central Auth call: ${url}`);
    },
    async (calls) => {
      const response = await app.request(
        "/api/customers",
        { headers: { cookie } },
        env,
      );
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.customer.id, db.customers.find((row) => row.auth_subject === "central-email-1").id);

      assert.equal(
        calls.filter((url) => url === "https://auth.example/v1/auth/me").length,
        0,
        "an already-expired token should not be sent to Central Auth",
      );
    },
  );
});

test("an upstream 401 no longer signs out a valid central-auth session", async () => {
  const account = await ensureLocalAccount(env, {
    id: "central-email-2",
    email: "second@adom.example",
  });
  const session = await createSession({
    env,
    userId: account.id,
    accessToken: "revoked-upstream-token",
    refreshToken: "refresh-token",
    accessTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    userAgent: "test",
    secure: false,
  });
  const cookie = session.cookieHeader.split(";")[0];

  await withCentralAuth(
    () => jsonResponse({ error: "Invalid or expired access token" }, 401),
    async (calls) => {
      const response = await app.request(
        "/api/customers",
        { headers: { cookie } },
        env,
      );
      assert.equal(response.status, 200);
      assert.equal(
        calls.filter((url) => url === "https://auth.example/v1/auth/me").length,
        1,
        "an unexpired token is still verified once",
      );
    },
  );
});

test("a token belonging to another identity is still rejected", async () => {
  const account = await ensureLocalAccount(env, {
    id: "central-email-3",
    email: "third@adom.example",
  });
  const session = await createSession({
    env,
    userId: account.id,
    accessToken: "someone-elses-token",
    refreshToken: "refresh-token",
    accessTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    userAgent: "test",
    secure: false,
  });
  const cookie = session.cookieHeader.split(";")[0];

  await withCentralAuth(
    () => jsonResponse({ user: { id: "a-different-identity" } }),
    async () => {
      const response = await app.request(
        "/api/customers",
        { headers: { cookie } },
        env,
      );
      assert.equal(response.status, 401);
    },
  );
});

// ---------------------------------------------------------------------------
// Sessions must be stored under their real token hash and stay independent
// ---------------------------------------------------------------------------

test("each session stores a distinct hash and resolves to its own user", async () => {
  const first = await ensureLocalAccount(env, {
    id: "central-hash-1",
    email: "first@adom.example",
  });
  const second = await ensureLocalAccount(env, {
    id: "central-hash-2",
    email: "second-hash@adom.example",
  });

  const firstSession = await createSession({
    env,
    userId: first.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    secure: false,
  });
  const secondSession = await createSession({
    env,
    userId: second.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    secure: false,
  });

  const stored = db.sessions.filter((row) =>
    [first.id, second.id].includes(row.user_id),
  );
  assert.ok(stored.length >= 2, "both sessions must be stored");
  const hashes = stored.map((row) => row.token_hash);
  assert.ok(!hashes.includes("{}"), 'token_hash must not be the string "{}"');
  assert.equal(
    new Set(hashes).size,
    hashes.length,
    "each session must have its own token hash",
  );

  for (const [session, account] of [
    [firstSession, first],
    [secondSession, second],
  ]) {
    const response = await app.request(
      "/api/auth/session",
      { headers: { cookie: session.cookieHeader.split(";")[0] } },
      env,
    );
    assert.equal(response.status, 200);
    assert.equal((await response.json()).user.id, account.id);
  }
});
