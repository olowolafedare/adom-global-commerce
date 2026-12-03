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
  products: [
    {
      id: "p1",
      name: "Trail Pack",
      seller: "Adom Supply",
      location: "Lagos",
      badge: "Express",
      icon: "backpack",
      category_slug: "packs",
      status: "active",
    },
    {
      id: "p2",
      name: "Field Bottle",
      seller: "Adom Supply",
      location: "Abuja",
      badge: null,
      icon: "bottle",
      category_slug: "packs",
      status: "draft",
    },
  ],
  variants: [
    {
      id: "v1",
      product_id: "p1",
      sku: "ADOM-P1",
      name: "Default",
      price: "12500.00",
      compare_at_price: null,
      is_default: true,
      is_available: true,
      created_at: "2026-12-01T00:00:00.000Z",
    },
    {
      id: "v2",
      product_id: "p2",
      sku: "ADOM-P2",
      name: "Default",
      price: "4500.00",
      compare_at_price: "5000.00",
      is_default: true,
      is_available: true,
      created_at: "2026-12-01T00:00:00.000Z",
    },
  ],
  carts: [],
  cartItems: [],
  addresses: [],
  orderItems: [],
  orderHistory: [],
  auditLogs: [],
  snapshot: null,
  sequence: 0,
};

// Column set from migrations/drizzle/0000_cloudy_bedlam.sql Selecting or writing
// anything else is what turned the post-auth "Not authenticated" into a 500 in
// production
const SCHEMA_COLUMNS = {
  users: ["id", "central_auth_subject", "auth_subject", "email", "name", "avatar_url", "provider", "email_verified", "created_at", "updated_at", "last_login_at"],
  sessions: ["id", "user_id", "token_hash", "expires_at", "revoked_at", "last_used_at", "user_agent", "ip_address", "auth_mode", "access_token_encrypted", "refresh_token_encrypted", "access_token_expires_at", "created_at", "updated_at"],
  customers: ["id", "auth_subject", "email", "name", "phone", "created_at", "updated_at"],
  customer_addresses: ["id", "customer_id", "label", "recipient", "phone", "address", "city", "region", "country_code", "is_default", "created_at", "updated_at"],
  products: ["id", "category_slug", "name", "seller", "location", "badge", "icon", "rating", "reviews", "express", "blurb", "specs", "status", "created_at", "updated_at"],
  product_variants: ["id", "product_id", "sku", "name", "price", "compare_at_price", "is_default", "is_available", "created_at", "updated_at"],
  carts: ["id", "customer_id", "updated_at"],
  cart_items: ["cart_id", "variant_id", "quantity", "updated_at"],
  orders: ["id", "ref", "customer_id", "address", "city", "phone", "subtotal", "delivery_fee", "discount_total", "total", "currency", "status", "created_at", "updated_at"],
  order_items: ["id", "order_id", "product_id", "variant_id", "sku", "product_name", "image_url", "quantity", "unit_price", "line_total"],
};

const SQL_KEYWORDS = new Set([
  "where", "join", "left", "right", "inner", "outer", "on", "group",
  "order", "limit", "using", "set", "values", "returning", "and", "or",
  "as", "conflict", "do", "update",
]);

function tableAliases(statement) {
  const aliases = {};
  const pattern = /(?:from|join)\s+([a-z_]+)(?:\s+(?:as\s+)?([a-z_]+))?/g;
  let match;
  while ((match = pattern.exec(statement))) {
    const table = match[1];
    const alias = match[2] && !SQL_KEYWORDS.has(match[2]) ? match[2] : table;
    aliases[alias] = table;
    aliases[table] = table;
  }
  return aliases;
}

function assertColumn(table, column, context) {
  const columns = SCHEMA_COLUMNS[table];
  if (!columns) return;
  assert.ok(
    columns.includes(column),
    `${context} references ${table}.${column}, which does not exist in the migration schema`,
  );
}

// The select list ends at the first top-level FROM: a scalar subquery in the
// list (products image) must not truncate validation
function selectList(statement) {
  if (!statement.startsWith("select ")) return null;
  let depth = 0;
  for (let index = 7; index < statement.length - 6; index += 1) {
    const char = statement[index];
    if (char === "(") depth += 1;
    else if (char === ")") depth -= 1;
    else if (depth === 0 && statement.startsWith(" from ", index)) {
      return statement.slice(7, index);
    }
  }
  return null;
}

function assertKnownColumns(statement) {
  const select = selectList(statement);
  if (select) {
    const aliases = tableAliases(statement);
    for (const entry of select.split(",")) {
      const ref = entry.trim().split(/\s+as\s+/)[0].trim();
      if (!ref || ref === "*" || ref.includes("(") || ref.includes(" ")) continue;
      const hasQualifier = ref.includes(".");
      const qualifier = hasQualifier ? ref.slice(0, ref.indexOf(".")) : null;
      const column = hasQualifier ? ref.slice(ref.indexOf(".") + 1) : ref;
      let table = qualifier ? aliases[qualifier] : null;
      if (!table && !qualifier) {
        const tables = [...new Set(Object.values(aliases))];
        if (tables.length === 1) table = tables[0];
      }
      if (table && column) assertColumn(table, column, "select");
    }
  }

  const insert = statement.match(/^insert into ([a-z_]+) \(([^)]+)\)/);
  if (insert) {
    for (const column of insert[2].split(",")) {
      assertColumn(insert[1], column.trim(), "insert");
    }
  }

  const update = statement.match(/^update ([a-z_]+) set (.+?) where /);
  if (update) {
    for (const assignment of update[2].split(/,\s*(?=[a-z_]+\s*=)/)) {
      const column = assignment.split("=")[0].trim();
      if (column) assertColumn(update[1], column, "update");
    }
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

  if (statement === "begin") {
    db.snapshot = {
      users: db.users.map((row) => ({ ...row })),
      customers: db.customers.map((row) => ({ ...row })),
      sessions: db.sessions.map((row) => ({ ...row })),
      orders: db.orders.map((row) => ({ ...row })),
      carts: db.carts.map((row) => ({ ...row })),
      cartItems: db.cartItems.map((row) => ({ ...row })),
      addresses: db.addresses.map((row) => ({ ...row })),
      orderItems: db.orderItems.map((row) => ({ ...row })),
      orderHistory: db.orderHistory.map((row) => ({ ...row })),
      auditLogs: db.auditLogs.map((row) => ({ ...row })),
    };
    return { rows: [] };
  }

  if (statement === "commit") {
    db.snapshot = null;
    return { rows: [] };
  }

  if (statement === "rollback") {
    if (db.snapshot) Object.assign(db, db.snapshot);
    db.snapshot = null;
    return { rows: [] };
  }

  // -------------------------------------------------------------------------
  // Admin console queries
  // -------------------------------------------------------------------------

  if (statement.includes("as live_product_count")) {
    return {
      rows: [
        {
          revenue: db.orders
            .filter((row) => row.status !== "cancelled")
            .reduce((sum, row) => sum + Number(row.total || 0), 0),
          order_count: db.orders.length,
          open_orders: db.orders.filter((row) =>
            ["placed", "confirmed", "packed"].includes(row.status),
          ).length,
          customer_count: db.customers.length,
          product_count: db.products.length,
          live_product_count: db.products.filter((row) => row.status === "active").length,
        },
      ],
    };
  }

  if (statement.includes("from orders o") && statement.includes("join customers c")) {
    const status = values[0] ?? "all";
    const search = String(values[1] ?? "").toLowerCase();
    return {
      rows: db.orders
        .filter((row) => status === "all" || row.status === status)
        .filter((row) => {
          if (!search) return true;
          const customer =
            db.customers.find((entry) => entry.id === row.customer_id) ?? {};
          return [row.ref, customer.name, customer.email].some((value) =>
            String(value ?? "").toLowerCase().includes(search),
          );
        })
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, statement.includes("limit 6") ? 6 : 120)
        .map((row) => {
          const customer =
            db.customers.find((entry) => entry.id === row.customer_id) ?? {};
          return {
            ...row,
            customer_name: customer.name ?? null,
            customer_email: customer.email ?? null,
            item_count: db.orderItems
              .filter((item) => item.order_id === row.id)
              .reduce((sum, item) => sum + item.quantity, 0),
          };
        }),
    };
  }

  if (statement.includes("select id, ref, status from orders")) {
    const order = db.orders.find((row) => row.id === values[0]);
    return {
      rows: order ? [{ id: order.id, ref: order.ref, status: order.status }] : [],
    };
  }

  if (statement.includes("update orders set status")) {
    const order = db.orders.find((row) => row.id === values[1]);
    if (order) order.status = values[0];
    return { rows: [] };
  }

  if (statement.includes("insert into order_status_history")) {
    db.orderHistory.push({
      order_id: values[0],
      from_status: values[1],
      to_status: values[2],
    });
    return { rows: [] };
  }

  if (statement.includes("insert into audit_logs")) {
    db.auditLogs.push({
      actor_subject: values[0],
      action: values[1],
      entity_type: values[2],
      entity_id: values[3],
      metadata: values[4],
    });
    return { rows: [] };
  }

  if (statement.includes("from products p") && statement.includes("p.seller, p.status")) {
    const search = String(values[0] ?? "").toLowerCase();
    const status = values[2] ?? "all";
    return {
      rows: db.products
        .filter((row) => status === "all" || row.status === status)
        .filter(
          (row) =>
            !search ||
            [row.name, row.seller, row.category_slug].some((value) =>
              String(value ?? "").toLowerCase().includes(search),
            ),
        )
        .map((row) => {
          const variant = db.variants.find((entry) => entry.product_id === row.id);
          return {
            ...row,
            price: variant?.price ?? null,
            old_price: variant?.compare_at_price ?? null,
            is_available: variant?.is_available ?? false,
            image: null,
            stock: null,
          };
        }),
    };
  }

  if (statement.includes("update products set status")) {
    const product = db.products.find((row) => row.id === values[1]);
    if (product) product.status = values[0];
    return {
      rows: product
        ? [{ id: product.id, name: product.name, status: product.status }]
        : [],
    };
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

  if (statement.includes("insert into carts")) {
    const [customerId] = values;
    if (!db.carts.some((row) => row.customer_id === customerId)) {
      db.carts.push({ id: nextId("cart"), customer_id: customerId });
    }
    return { rows: [] };
  }

  if (statement.includes("select id from carts where customer_id")) {
    const cart = db.carts.find((row) => row.customer_id === values[0]);
    return { rows: cart ? [{ id: cart.id }] : [] };
  }

  if (statement.includes("delete from cart_items where cart_id")) {
    db.cartItems = db.cartItems.filter((row) => row.cart_id !== values[0]);
    return { rows: [] };
  }

  if (statement.includes("select id from product_variants")) {
    const variant = db.variants.find(
      (row) => row.product_id === values[0] && row.is_available,
    );
    return { rows: variant ? [{ id: variant.id }] : [] };
  }

  if (statement.includes("insert into cart_items")) {
    const [cartId, variantId, quantity] = values;
    if (variantId === "v2") {
      throw new Error("simulated cart insert failure");
    }
    const existing = db.cartItems.find(
      (row) => row.cart_id === cartId && row.variant_id === variantId,
    );
    if (existing) existing.quantity = quantity;
    else db.cartItems.push({ cart_id: cartId, variant_id: variantId, quantity });
    return { rows: [] };
  }

  if (statement.includes("from cart_items ci")) {
    const cart = db.carts.find((row) => row.customer_id === values[0]);
    if (!cart) return { rows: [] };
    return {
      rows: db.cartItems
        .filter((row) => row.cart_id === cart.id)
        .map((row) => {
          const variant = db.variants.find((entry) => entry.id === row.variant_id);
          const product = db.products.find(
            (entry) => entry.id === variant?.product_id,
          );
          return {
            id: product?.id,
            name: product?.name,
            seller: product?.seller,
            location: product?.location,
            badge: product?.badge,
            icon: product?.icon,
            category_slug: product?.category_slug,
            variant_id: variant?.id,
            variant_name: variant?.name,
            price: variant?.price,
            compare_at_price: variant?.compare_at_price ?? null,
            quantity: row.quantity,
          };
        }),
    };
  }

  if (statement.includes("update customer_addresses set is_default")) {
    for (const row of db.addresses) {
      if (row.customer_id === values[0]) row.is_default = false;
    }
    return { rows: [] };
  }

  if (statement.includes("insert into customer_addresses")) {
    const [
      customerId,
      label,
      recipient,
      phone,
      address,
      city,
      region,
      countryCode,
      isDefault,
    ] = values;
    const row = {
      id: nextId("address"),
      customer_id: customerId,
      label,
      recipient,
      phone,
      address,
      city,
      region,
      country_code: countryCode,
      is_default: isDefault,
    };
    db.addresses.push(row);
    return { rows: [row] };
  }

  if (statement.includes("delete from customer_addresses")) {
    const [id, customerId] = values;
    db.addresses = db.addresses.filter(
      (row) => !(row.id === id && row.customer_id === customerId),
    );
    return { rows: [] };
  }

  if (statement.includes("from customer_addresses where customer_id")) {
    return {
      rows: db.addresses.filter((row) => row.customer_id === values[0]),
    };
  }

  if (statement.includes("select v.id as variant_id")) {
    const variant = db.variants.find(
      (row) => row.product_id === values[0] && row.is_available,
    );
    const product = variant
      ? db.products.find((row) => row.id === variant.product_id)
      : null;
    return {
      rows: variant
        ? [
            {
              variant_id: variant.id,
              sku: variant.sku,
              price: variant.price,
              variant_name: variant.name,
              product_name: product?.name,
            },
          ]
        : [],
    };
  }

  if (statement.includes("insert into orders")) {
    const [ref, customerId, address, city, phone, subtotal, deliveryFee, total, currency] =
      values;
    const row = {
      id: nextId("order"),
      ref,
      customer_id: customerId,
      address,
      city,
      phone,
      subtotal,
      delivery_fee: deliveryFee,
      total,
      currency,
      status: "placed",
      created_at: "2026-12-02T12:00:00.000Z",
    };
    db.orders.push(row);
    return { rows: [row] };
  }

  if (statement.includes("insert into order_items")) {
    const [
      orderId,
      productId,
      variantId,
      sku,
      productName,
      imageUrl,
      quantity,
      unitPrice,
      lineTotal,
    ] = values;
    const row = {
      id: nextId("order-item"),
      order_id: orderId,
      product_id: productId,
      variant_id: variantId,
      sku,
      product_name: productName,
      image_url: imageUrl,
      quantity,
      unit_price: unitPrice,
      line_total: lineTotal,
    };
    db.orderItems.push(row);
    return { rows: [row] };
  }

  if (statement.includes("from orders where customer_id")) {
    const [customerId] = values;
    return {
      rows: db.orders.filter((row) => row.customer_id === customerId),
    };
  }

  if (statement.includes("select id, name, phone from customers")) {
    const row = db.customers.find((entry) => entry.id === values[0]);
    return { rows: row ? [{ id: row.id, name: row.name, phone: row.phone }] : [] };
  }

  if (statement.includes("update customers set name")) {
    const row = db.customers.find((entry) => entry.id === values[2]);
    if (row) {
      row.name = values[0];
      row.phone = values[1];
    }
    return { rows: [] };
  }

  if (statement.includes("update customer_addresses set recipient")) {
    const [recipient, phone, address, city, region, countryCode, id] = values;
    const row = db.addresses.find((entry) => entry.id === id);
    if (row) {
      row.recipient = recipient;
      row.phone = phone;
      row.address = address;
      row.city = city;
      row.region = region;
      row.country_code = countryCode;
    }
    return { rows: [] };
  }

  if (statement.includes("from products p")) {
    const productRow = (product) => {
      const variant = db.variants.find((row) => row.product_id === product.id);
      return {
        ...product,
        price: variant?.price ?? null,
        old_price: variant?.compare_at_price ?? null,
        is_available: variant?.is_available ?? false,
        image: null,
      };
    };
    if (statement.includes("where p.id = $1")) {
      const product = db.products.find((row) => row.id === values[0]);
      return { rows: product ? [productRow(product)] : [] };
    }
    return { rows: db.products.map(productRow) };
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
const { catalogue } = await import("../packages/database/client/index.mjs");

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

test("logout revokes the session and clears the Adom cookie", async () => {
  const account = await ensureLocalAccount(env, {
    id: "central-logout-1",
    email: "logout@adom.example",
  });
  const session = await createSession({
    env,
    userId: account.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    secure: false,
  });
  const cookie = session.cookieHeader.split(";")[0];
  const rawToken = cookie.slice(cookie.indexOf("=") + 1);

  const response = await app.request(
    "/api/auth/logout",
    { method: "POST", headers: { cookie } },
    env,
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });

  const cleared = response.headers
    .getSetCookie()
    .find((value) => value.startsWith("adom_session="));
  assert.ok(cleared, "logout must emit a clearing adom_session cookie");
  assert.match(cleared, /Max-Age=0/i);
  assert.ok(!cleared.includes(rawToken), "the raw session token must not be echoed");

  const stored = db.sessions.find((row) => row.user_id === account.id);
  assert.ok(stored?.revoked_at, "the session must be revoked in the database");

  const after = await app.request(
    "/api/auth/session",
    { headers: { cookie } },
    env,
  );
  assert.equal(after.status, 401);
  assert.deepEqual(await after.json(), { error: "Not authenticated." });
});

// ---------------------------------------------------------------------------
// Cart, addresses and order creation against the migrated schema
// ---------------------------------------------------------------------------

test("cart, addresses and order creation work against the migrated schema", async () => {
  const account = await ensureLocalAccount(env, {
    id: "central-shopper-1",
    email: "shopper@adom.example",
  });
  const session = await createSession({
    env,
    userId: account.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    secure: false,
  });
  const cookie = session.cookieHeader.split(";")[0];

  const saveCart = await app.request(
    "/api/cart",
    {
      method: "PUT",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ items: [{ productId: "p1", quantity: 2 }] }),
    },
    env,
  );
  assert.equal(saveCart.status, 200);

  const cartResponse = await app.request(
    "/api/cart",
    { headers: { cookie } },
    env,
  );
  assert.equal(cartResponse.status, 200);
  const cart = await cartResponse.json();
  assert.equal(cart.items.length, 1);
  assert.equal(cart.items[0].productId, "p1");
  assert.equal(cart.items[0].variantId, "v1");
  assert.equal(cart.items[0].quantity, 2);
  assert.equal(cart.items[0].price, 12500);
  assert.equal(cart.items[0].priceKobo, 1250000);

  const emptyAddresses = await app.request(
    "/api/addresses",
    { headers: { cookie } },
    env,
  );
  assert.equal(emptyAddresses.status, 200);
  assert.deepEqual((await emptyAddresses.json()).addresses, []);

  const saveAddress = await app.request(
    "/api/addresses",
    {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({
        label: "Home",
        recipient: "Ada",
        phone: "08030000000",
        address: "12 Market Road",
        city: "Lagos",
        region: "Lagos",
        countryCode: "NG",
        isDefault: true,
      }),
    },
    env,
  );
  assert.equal(saveAddress.status, 201);
  const savedAddress = (await saveAddress.json()).address;
  assert.equal(savedAddress.label, "Home");
  assert.equal(savedAddress.address, "12 Market Road");
  assert.equal(savedAddress.country_code, "NG");
  assert.equal(savedAddress.is_default, true);

  const addresses = await app.request(
    "/api/addresses",
    { headers: { cookie } },
    env,
  );
  assert.equal(addresses.status, 200);
  assert.equal((await addresses.json()).addresses.length, 1);

  const createOrder = await app.request(
    "/api/orders",
    {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({
        items: [{ id: "p1", qty: 2 }],
        address: "12 Market Road",
        city: "Lagos",
        phone: "08030000000",
      }),
    },
    env,
  );
  assert.equal(createOrder.status, 201);
  const order = (await createOrder.json()).order;
  assert.equal(order.status, "placed");
  assert.equal(order.currency, "NGN");
  assert.equal(order.subtotal, 25000);
  assert.equal(order.deliveryFee, catalogue.deliveryFee);
  assert.equal(order.total, 25000 + catalogue.deliveryFee);
  assert.equal(order.items[0].qty, 2);
  assert.equal(order.items[0].lineTotal, 25000);
  assert.equal(db.orderItems.length, 1);
  assert.equal(db.orderItems[0].variant_id, "v1");
  assert.equal(db.orderItems[0].product_name, "Trail Pack");
  assert.equal(db.orderItems[0].unit_price, 12500);

  const orders = await app.request(
    "/api/orders",
    { headers: { cookie } },
    env,
  );
  assert.equal(orders.status, 200);
  const list = await orders.json();
  assert.equal(list.orders.length, 1);
  assert.equal(list.orders[0].reference, order.ref);
});

test("GET /api/products reads price and image from the migrated tables", async () => {
  const response = await app.request("/api/products", {}, env);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.source, "database");

  const product = body.products.find((entry) => entry.id === "p1");
  assert.ok(product, "expected the seeded product in the list");
  assert.equal(product.category, "packs");
  assert.equal(product.price, 12500);
  assert.equal(product.oldPrice, null);
  assert.equal(product.stock, 1);

  const single = await app.request("/api/products/p1", {}, env);
  assert.equal(single.status, 200);
  const detail = await single.json();
  assert.equal(detail.id, "p1");
  assert.equal(detail.price, 12500);
});

test("PUT /api/cart rolls back the save when a line fails", async () => {
  const account = await ensureLocalAccount(env, {
    id: "central-atomic-1",
    email: "atomic@adom.example",
  });
  const session = await createSession({
    env,
    userId: account.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    secure: false,
  });
  const cookie = session.cookieHeader.split(";")[0];

  const first = await app.request(
    "/api/cart",
    {
      method: "PUT",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ items: [{ productId: "p1", quantity: 2 }] }),
    },
    env,
  );
  assert.equal(first.status, 200);

  // v2 fails inside the transaction after the cart was cleared and rewritten
  const failed = await app.request(
    "/api/cart",
    {
      method: "PUT",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({
        items: [
          { productId: "p1", quantity: 5 },
          { productId: "p2", quantity: 1 },
        ],
      }),
    },
    env,
  );
  assert.equal(failed.status, 500);

  const cartResponse = await app.request(
    "/api/cart",
    { headers: { cookie } },
    env,
  );
  assert.equal(cartResponse.status, 200);
  const cart = await cartResponse.json();
  assert.equal(cart.items.length, 1);
  assert.equal(cart.items[0].productId, "p1");
  assert.equal(cart.items[0].quantity, 2);
});

test("PATCH /api/customers/profile updates one field at a time", async () => {
  const account = await ensureLocalAccount(env, {
    id: "central-profiler-1",
    email: "profiler@adom.example",
  });
  const session = await createSession({
    env,
    userId: account.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    secure: false,
  });
  const cookie = session.cookieHeader.split(";")[0];

  const city = await app.request(
    "/api/customers/profile",
    {
      method: "PATCH",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ city: "Abuja" }),
    },
    env,
  );
  assert.equal(city.status, 200);
  const cityProfile = (await city.json()).customer;
  assert.equal(cityProfile.city, "Abuja");
  assert.equal(cityProfile.countryCode, "NG");

  const phone = await app.request(
    "/api/customers/profile",
    {
      method: "PATCH",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ phone: "08031234567" }),
    },
    env,
  );
  assert.equal(phone.status, 200);
  assert.equal((await phone.json()).customer.phone, "08031234567");

  const recipient = await app.request(
    "/api/customers/profile",
    {
      method: "PATCH",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ recipient: "Ada" }),
    },
    env,
  );
  assert.equal(recipient.status, 200);
  const profile = (await recipient.json()).customer;
  assert.equal(profile.recipient, "Ada");
  assert.equal(profile.city, "Abuja");

  const invalid = await app.request(
    "/api/customers/profile",
    {
      method: "PATCH",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ countryCode: "Z" }),
    },
    env,
  );
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).fieldErrors.countryCode, "Choose a valid country.");

  const empty = await app.request(
    "/api/customers/profile",
    {
      method: "PATCH",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({}),
    },
    env,
  );
  assert.equal(empty.status, 400);
});

// ---------------------------------------------------------------------------
// The admin console is gated by role; customers and guests never reach it
// ---------------------------------------------------------------------------

test("admin endpoints reject guests and signed-in customers", async () => {
  const anonymous = await app.request("/api/admin/overview", {}, env);
  assert.equal(anonymous.status, 401);

  const account = await ensureLocalAccount(env, {
    id: "central-not-admin",
    email: "shopper-plus@adom.example",
  });
  const session = await createSession({
    env,
    userId: account.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    secure: false,
  });
  const cookie = session.cookieHeader.split(";")[0];

  for (const path of [
    "/api/admin/overview",
    "/api/admin/orders",
    "/api/admin/products",
  ]) {
    const response = await app.request(path, { headers: { cookie } }, env);
    assert.equal(response.status, 403, `${path} must require the admin role`);
  }
});

// ---------------------------------------------------------------------------
// An allowlisted email resolves to admin without a database role row, and the
// console routes work against the migrated order/product tables
// ---------------------------------------------------------------------------

test("an allowlisted administrator can manage orders and the catalogue", async () => {
  const adminEnv = { ...env, ADOM_ADMIN_EMAILS: "boss@adom.example" };
  const account = await ensureLocalAccount(adminEnv, {
    id: "central-admin-boss",
    email: "boss@adom.example",
  });
  const session = await createSession({
    env: adminEnv,
    userId: account.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    secure: false,
  });
  const cookie = session.cookieHeader.split(";")[0];

  const me = await app.request("/api/auth/session", { headers: { cookie } }, adminEnv);
  assert.equal(me.status, 200);
  const meBody = await me.json();
  assert.equal(meBody.user.role, "admin");
  assert.equal(meBody.session.role, "admin");

  const customers = await app.request("/api/customers", { headers: { cookie } }, adminEnv);
  assert.equal(customers.status, 200);
  assert.equal((await customers.json()).customer.role, "admin");

  const customer = db.customers.find((row) => row.auth_subject === "central-admin-boss");
  db.orders.push({
    id: "admin-order-1",
    ref: "ADM-ADMIN-1",
    customer_id: customer.id,
    status: "placed",
    total: "12500.00",
    currency: "NGN",
    address: "12 Market Road",
    city: "Lagos",
    phone: "08030000000",
    created_at: "2026-12-02T11:00:00.000Z",
  });
  db.orderItems.push({
    id: "admin-item-1",
    order_id: "admin-order-1",
    product_id: "p1",
    variant_id: "v1",
    sku: "ADOM-P1",
    product_name: "Trail Pack",
    image_url: null,
    quantity: 2,
    unit_price: "12500.00",
    line_total: "25000.00",
  });

  const overview = await app.request(
    "/api/admin/overview",
    { headers: { cookie } },
    adminEnv,
  );
  assert.equal(overview.status, 200);
  const overviewBody = await overview.json();
  assert.equal(overviewBody.stats.orders, db.orders.length);
  assert.ok(overviewBody.stats.revenue > 0);
  assert.ok(
    overviewBody.recentOrders.some((order) => order.reference === "ADM-ADMIN-1"),
    "the new order should appear in the recent list",
  );

  const list = await app.request(
    "/api/admin/orders?q=ADM-ADMIN-1",
    { headers: { cookie } },
    adminEnv,
  );
  assert.equal(list.status, 200);
  const listedOrders = (await list.json()).orders;
  assert.equal(listedOrders.length, 1);
  assert.equal(listedOrders[0].reference, "ADM-ADMIN-1");
  assert.equal(listedOrders[0].itemCount, 2);
  assert.equal(listedOrders[0].customer.email, "boss@adom.example");

  const update = await app.request(
    "/api/admin/orders/admin-order-1/status",
    {
      method: "PATCH",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ status: "shipped" }),
    },
    adminEnv,
  );
  assert.equal(update.status, 200);
  assert.equal((await update.json()).order.status, "shipped");
  assert.equal(db.orders.find((row) => row.id === "admin-order-1").status, "shipped");

  const history = db.orderHistory.find((row) => row.order_id === "admin-order-1");
  assert.deepEqual(
    { from: history.from_status, to: history.to_status },
    { from: "placed", to: "shipped" },
  );
  assert.equal(db.auditLogs.at(-1).action, "order.status.updated");

  const invalid = await app.request(
    "/api/admin/orders/admin-order-1/status",
    {
      method: "PATCH",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ status: "teleported" }),
    },
    adminEnv,
  );
  assert.equal(invalid.status, 400);

  const productList = await app.request(
    "/api/admin/products?q=Trail",
    { headers: { cookie } },
    adminEnv,
  );
  assert.equal(productList.status, 200);
  const products = (await productList.json()).products;
  assert.equal(products.length, 1);
  assert.equal(products[0].id, "p1");
  assert.equal(products[0].price, 12500);
  assert.equal(products[0].status, "active");

  const publish = await app.request(
    "/api/admin/products/p2/status",
    {
      method: "PATCH",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ status: "active" }),
    },
    adminEnv,
  );
  assert.equal(publish.status, 200);
  assert.equal(db.products.find((row) => row.id === "p2").status, "active");
  assert.equal(db.auditLogs.at(-1).action, "product.status.updated");
});
