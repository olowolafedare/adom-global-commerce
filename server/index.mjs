import crypto from "node:crypto";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";

import {
  HttpError,
  catalogue,
  ensureSchema,
  hasDatabase,
  mapProduct,
  sql,
} from "./db.mjs";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  createSessionToken,
  hashPassword,
  hashToken,
  isEmail,
  normaliseEmail,
  publicUser,
  sessionCookieOptions,
  verifyPassword,
} from "./auth.mjs";
import { verifyGoogleIdentity } from "./google.mjs";

const app = new Hono();

const ORIGIN = process.env.CORS_ORIGIN?.trim();

app.use("/api/*", async (c, next) => {
  const started = Date.now();
  await next();
  if (process.env.NODE_ENV !== "test") {
    console.log(
      `${c.req.method} ${new URL(c.req.url).pathname} → ${c.res.status} (${Date.now() - started}ms)`,
    );
  }
});

if (ORIGIN) {
  app.use(
    "/api/*",
    cors({
      origin: ORIGIN,
      credentials: true,
      allowMethods: ["GET", "POST", "DELETE", "OPTIONS"],
      allowHeaders: ["Content-Type"],
    }),
  );
}

/* ------------------------------- rate limiting ------------------------------ */

const buckets = new Map();

function rateLimit(key, limit = 40, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) if (bucket.resetAt < now) buckets.delete(key);
}, 60_000).unref?.();

function clientIp(c) {
  return (
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
    c.req.header("x-real-ip") ||
    "local"
  );
}

app.use("/api/auth/*", async (c, next) => {
  if (c.req.method === "POST" && !rateLimit(`${clientIp(c)}:${c.req.path}`)) {
    return c.json({ error: "Too many attempts. Please wait a few minutes." }, 429);
  }
  await next();
});

/* --------------------------------- helpers ---------------------------------- */

let schemaPromise = null;

app.use("/api/*", async (c, next) => {
  if (hasDatabase() && !c.req.path.startsWith("/api/health")) {
    if (!schemaPromise) schemaPromise = ensureSchema();
    await schemaPromise;
  }
  await next();
});

async function readJson(c) {
  try {
    const body = await c.req.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    throw new HttpError(400, "Expected a JSON request body.");
  }
}

async function currentUser(c) {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return null;
  const rows = await sql().query(
    `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > NOW()
      LIMIT 1`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

async function requireUser(c) {
  const user = await currentUser(c);
  if (!user) throw new HttpError(401, "Sign in to continue.");
  return user;
}

async function startSession(c, user) {
  const token = createSessionToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await sql().query(
    `INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
    [user.id, hashToken(token), expires.toISOString()],
  );
  setCookie(c, SESSION_COOKIE, token, sessionCookieOptions());
  return publicUser(user);
}

/* ------------------------------- public config ------------------------------ */

app.get("/api/config", (c) =>
  c.json({
    googleClientId: process.env.GOOGLE_CLIENT_ID ?? null,
    currency: catalogue.currency,
    deliveryFee: catalogue.deliveryFee,
    freeDeliveryFrom: catalogue.freeDeliveryFrom,
  }),
);

app.get("/api/health", async (c) => {
  let database = false;
  if (hasDatabase()) {
    try {
      await sql().query("SELECT 1");
      database = true;
    } catch {
      database = false;
    }
  }
  return c.json({ ok: true, database, google: Boolean(process.env.GOOGLE_CLIENT_ID) });
});

/* ----------------------------------- auth ----------------------------------- */

app.get("/api/auth/me", async (c) => {
  if (!hasDatabase()) return c.json({ user: null });
  const user = await currentUser(c);
  return c.json({ user: publicUser(user) }, 200, { "Cache-Control": "no-store" });
});

app.post("/api/auth/register", async (c) => {
  const body = await readJson(c);
  const email = normaliseEmail(body.email);
  const password = String(body.password ?? "");
  const name = String(body.name ?? "").trim().slice(0, 80) || null;

  if (!isEmail(email)) throw new HttpError(400, "Enter a valid email address.");
  if (password.length < 8) throw new HttpError(400, "Use at least 8 characters for your password.");
  if (password.length > 200) throw new HttpError(400, "That password is too long.");

  const existing = await sql().query(`SELECT id FROM users WHERE email = $1 LIMIT 1`, [email]);
  if (existing.length) throw new HttpError(409, "An account with this email already exists. Sign in instead.");

  const inserted = await sql().query(
    `INSERT INTO users (email, name, provider, password_hash, email_verified, last_login_at)
     VALUES ($1, $2, 'email', $3, FALSE, NOW())
     RETURNING *`,
    [email, name, await hashPassword(password)],
  );

  const user = await startSession(c, inserted[0]);
  return c.json({ user }, 201);
});

app.post("/api/auth/login", async (c) => {
  const body = await readJson(c);
  const email = normaliseEmail(body.email);
  const password = String(body.password ?? "");
  if (!isEmail(email) || !password) throw new HttpError(400, "Enter your email and password.");

  const rows = await sql().query(`SELECT * FROM users WHERE email = $1 LIMIT 1`, [email]);
  const account = rows[0];
  if (!account) throw new HttpError(401, "Email or password is incorrect.");
  if (!account.password_hash) {
    throw new HttpError(409, "This account was created with Google. Continue with Google instead.");
  }
  if (!(await verifyPassword(password, account.password_hash))) {
    throw new HttpError(401, "Email or password is incorrect.");
  }

  const updated = await sql().query(
    `UPDATE users SET last_login_at = NOW() WHERE id = $1 RETURNING *`,
    [account.id],
  );
  const user = await startSession(c, updated[0]);
  return c.json({ user });
});

app.post("/api/auth/google", async (c) => {
  const body = await readJson(c);
  const identity = await verifyGoogleIdentity({
    credential: body.credential,
    accessToken: body.accessToken,
  });

  const rows = await sql().query(
    `INSERT INTO users (email, name, avatar_url, provider, email_verified, last_login_at)
     VALUES ($1, $2, $3, 'google', TRUE, NOW())
     ON CONFLICT (email) DO UPDATE SET
       name = COALESCE(EXCLUDED.name, users.name),
       avatar_url = COALESCE(EXCLUDED.avatar_url, users.avatar_url),
       email_verified = TRUE,
       last_login_at = NOW()
     RETURNING *`,
    [identity.email, identity.name, identity.picture],
  );

  const user = await startSession(c, rows[0]);
  return c.json({ user });
});

app.post("/api/auth/logout", async (c) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    await sql().query(`DELETE FROM sessions WHERE token_hash = $1`, [hashToken(token)]);
  }
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.json({ ok: true });
});

/* --------------------------------- products --------------------------------- */

app.get("/api/products", async (c) => {
  // Without a database the API still serves the shared catalogue, so the
  // storefront renders instead of erroring while Neon is being connected.
  if (!hasDatabase()) {
    return c.json({ products: catalogue.products, source: "bundled" });
  }

  const conditions = [];
  const params = [];

  const category = c.req.query("category");
  if (category && category !== "all") {
    params.push(category);
    conditions.push(`category = $${params.length}`);
  }

  const search = c.req.query("q")?.trim();
  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(name ILIKE $${params.length} OR seller ILIKE $${params.length} OR category ILIKE $${params.length})`,
    );
  }

  if (c.req.query("express") === "1") conditions.push(`express = TRUE`);

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const rows = await sql().query(
    `SELECT * FROM products ${where} ORDER BY created_at ASC, id ASC`,
    params,
  );
  return c.json({ products: rows.map(mapProduct), source: "database" });
});

/* ---------------------------------- orders ---------------------------------- */

app.post("/api/orders", async (c) => {
  const user = await requireUser(c);
  const body = await readJson(c);

  const address = String(body.address ?? "").trim();
  const city = String(body.city ?? "").trim() || null;
  const phone = String(body.phone ?? "").trim() || null;
  if (address.length < 8) throw new HttpError(400, "Add a delivery address with street and area.");
  if (address.length > 400) throw new HttpError(400, "That delivery address is too long.");

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (!rawItems.length) throw new HttpError(400, "Your cart is empty.");
  if (rawItems.length > 20) throw new HttpError(400, "Too many different items in one order.");

  const wanted = new Map();
  for (const item of rawItems) {
    const id = String(item?.id ?? "");
    const qty = Number(item?.qty ?? 0);
    if (!id || !Number.isFinite(qty) || qty < 1 || qty > 20) {
      throw new HttpError(400, "One of the cart items has an invalid quantity.");
    }
    wanted.set(id, Math.min(20, (wanted.get(id) ?? 0) + Math.floor(qty)));
  }

  const placeholders = [...wanted.keys()].map((_, index) => `$${index + 1}`).join(", ");
  const rows = await sql().query(
    `SELECT * FROM products WHERE id IN (${placeholders})`,
    [...wanted.keys()],
  );
  if (!rows.length) throw new HttpError(400, "Those products are no longer available.");

  const items = rows.map((row) => {
    const qty = wanted.get(row.id) ?? 1;
    return {
      id: row.id,
      name: row.name,
      image: row.image,
      qty,
      price: Number(row.price),
      lineTotal: Number(row.price) * qty,
    };
  });

  const subtotal = Math.round(items.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100;
  const freeFrom = Number(catalogue.freeDeliveryFrom ?? 0);
  const deliveryFee = subtotal >= freeFrom ? 0 : Number(catalogue.deliveryFee ?? 0);
  const total = Math.round((subtotal + deliveryFee) * 100) / 100;
  const ref = `AD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  const inserted = await sql().query(
    `INSERT INTO orders
       (ref, user_id, email, items, subtotal, delivery_fee, total, currency, address, city, phone, status)
     VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8,$9,$10,$11,'placed')
     RETURNING id, ref, subtotal, delivery_fee, total, currency, status, created_at`,
    [
      ref,
      user.id,
      user.email,
      JSON.stringify(items),
      subtotal,
      deliveryFee,
      total,
      catalogue.currency,
      address,
      city,
      phone,
    ],
  );

  const order = inserted[0];
  await Promise.all(
    items.map((item) =>
      sql().query(`UPDATE products SET stock = GREATEST(stock - $2, 0) WHERE id = $1`, [
        item.id,
        item.qty,
      ]),
    ),
  );

  return c.json(
    {
      order: {
        id: order.id,
        ref: order.ref,
        items,
        subtotal: Number(order.subtotal),
        deliveryFee: Number(order.delivery_fee),
        total: Number(order.total),
        currency: order.currency,
        status: order.status,
        createdAt: order.created_at,
      },
    },
    201,
  );
});

app.get("/api/orders", async (c) => {
  const user = await requireUser(c);
  const rows = await sql().query(
    `SELECT id, ref, items, subtotal, delivery_fee, total, currency, status, address, city, created_at
       FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20`,
    [user.id],
  );
  return c.json({
    orders: rows.map((row) => ({
      id: row.id,
      ref: row.ref,
      items: row.items,
      subtotal: Number(row.subtotal),
      deliveryFee: Number(row.delivery_fee),
      total: Number(row.total),
      currency: row.currency,
      status: row.status,
      address: row.address,
      city: row.city,
      createdAt: row.created_at,
    })),
  });
});

/* --------------------------------- errors ---------------------------------- */

app.notFound((c) =>
  c.req.path.startsWith("/api/")
    ? c.json({ error: "That Adom endpoint does not exist." }, 404)
    : c.text("Adom API is running.", 200),
);

app.onError((error, c) => {
  if (error instanceof HttpError) {
    return c.json({ error: error.message }, error.status);
  }
  console.error("[adom-api]", error);
  return c.json({ error: "Something went wrong on our side. Please try again." }, 500);
});

// Deliberately not plain PORT — desktop shells often inject their own PORT.
const port = Number(process.env.ADOM_API_PORT ?? 8787);
const hostname = process.env.HOST ?? "127.0.0.1";

serve({ fetch: app.fetch, port, hostname }, (info) => {
  console.log(`Adom API listening on http://${hostname}:${info.port}`);
  console.log(
    `  database: ${hasDatabase() ? "configured" : "missing DATABASE_URL"} · google: ${
      process.env.GOOGLE_CLIENT_ID ? "configured" : "missing GOOGLE_CLIENT_ID"
    }`,
  );
});

if (hasDatabase()) {
  ensureSchema()
    .then(() => console.log("Adom schema ready."))
    .catch((error) => console.error("Could not prepare the Adom schema:", error.message));
}
