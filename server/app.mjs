import crypto from "node:crypto";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";

import {
  HttpError,
  catalogue,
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

function setting(env, name) {
  return env?.[name] ?? (typeof process !== "undefined" ? process.env[name] : undefined);
}

function database(c) {
  const configured = c.get("database");
  if (!configured) throw new HttpError(503, "The Adom database is not configured yet.");
  return configured;
}

app.use("/api/*", async (c, next) => {
  const db = hasDatabase(c.env) ? sql(c.env) : null;
  c.set("database", db);
  try {
  const started = Date.now();
  await next();
  if (setting(c.env, "NODE_ENV") !== "test") {
    console.log(
      `${c.req.method} ${new URL(c.req.url).pathname} → ${c.res.status} (${Date.now() - started}ms)`,
    );
  }
  } finally {
    await db?.close();
  }
});

app.use("/api/*", async (c, next) => {
  const origin = setting(c.env, "CORS_ORIGIN")?.trim();
  if (!origin) return next();
  return cors({
    origin,
    credentials: true,
    allowMethods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  })(c, next);
});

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
  const rows = await database(c).query(
    `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > NOW()
      LIMIT 1`,
    [hashToken(token, c.env)],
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
  await database(c).query(
    `INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
    [user.id, hashToken(token, c.env), expires.toISOString()],
  );
  setCookie(c, SESSION_COOKIE, token, sessionCookieOptions());
  return publicUser(user);
}

/* ------------------------------- public config ------------------------------ */

app.get("/api/config", (c) =>
  c.json({
    googleClientId: setting(c.env, "GOOGLE_CLIENT_ID") ?? null,
    currency: catalogue.currency,
    deliveryFee: catalogue.deliveryFee,
    freeDeliveryFrom: catalogue.freeDeliveryFrom,
  }),
);

app.get("/api/health", async (c) => {
  let database = false;
  if (hasDatabase(c.env)) {
    try {
      await database(c).query("SELECT 1");
      database = true;
    } catch {
      database = false;
    }
  }
  return c.json({ ok: true, database, google: Boolean(setting(c.env, "GOOGLE_CLIENT_ID")) });
});

/* ----------------------------------- auth ----------------------------------- */

app.get("/api/auth/me", async (c) => {
  if (!hasDatabase(c.env)) return c.json({ user: null });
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

  const existing = await database(c).query(`SELECT id FROM users WHERE email = $1 LIMIT 1`, [email]);
  if (existing.length) throw new HttpError(409, "An account with this email already exists. Sign in instead.");

  const inserted = await database(c).query(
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

  const rows = await database(c).query(`SELECT * FROM users WHERE email = $1 LIMIT 1`, [email]);
  const account = rows[0];
  if (!account) throw new HttpError(401, "Email or password is incorrect.");
  if (!account.password_hash) {
    throw new HttpError(409, "This account was created with Google. Continue with Google instead.");
  }
  if (!(await verifyPassword(password, account.password_hash))) {
    throw new HttpError(401, "Email or password is incorrect.");
  }

  const updated = await database(c).query(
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
    expectedClient: setting(c.env, "GOOGLE_CLIENT_ID"),
  });

  const rows = await database(c).query(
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
    await database(c).query(`DELETE FROM sessions WHERE token_hash = $1`, [hashToken(token, c.env)]);
  }
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.json({ ok: true });
});

/* --------------------------------- products --------------------------------- */

app.get("/api/categories", async (c) => {
  if (!hasDatabase(c.env)) {
    return c.json({ categories: catalogue.categories.filter((item) => item.id !== "all"), source: "bundled" });
  }
  const rows = await database(c).query(
    `SELECT c.slug AS id, c.name AS label, count(p.id)::int AS product_count
       FROM categories c LEFT JOIN products p ON p.category_slug = c.slug AND p.status = 'published'
      WHERE c.is_active = TRUE GROUP BY c.slug ORDER BY c.position, c.name`,
  );
  return c.json({ categories: rows, source: "database" });
});

const PRODUCT_SELECT = `SELECT p.id, p.name, p.category_slug AS category, p.seller, p.location,
       pv.price, pv.compare_at_price AS old_price, p.badge, p.icon,
       (SELECT pi.url FROM product_images pi WHERE pi.product_id=p.id ORDER BY pi.position LIMIT 1) AS image,
       p.rating, p.reviews, COALESCE(i.quantity-i.reserved,0)::int AS stock,
       p.express, p.blurb, p.specs
  FROM products p
  JOIN product_variants pv ON pv.product_id=p.id AND pv.is_default=TRUE AND pv.is_available=TRUE
  JOIN inventory i ON i.variant_id=pv.id`;

app.get("/api/products", async (c) => {
  if (!hasDatabase(c.env)) {
    return c.json({ products: catalogue.products, source: "bundled" });
  }

  const conditions = [];
  const params = [];

  const category = c.req.query("category");
  if (category && category !== "all") {
    params.push(category);
    conditions.push(`p.category_slug = $${params.length}`);
  }

  const search = c.req.query("q")?.trim();
  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(p.name ILIKE $${params.length} OR p.seller ILIKE $${params.length} OR p.category_slug ILIKE $${params.length})`,
    );
  }

  if (c.req.query("express") === "1") conditions.push(`p.express = TRUE`);
  conditions.push(`p.status = 'published'`);

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const rows = await database(c).query(
    `${PRODUCT_SELECT} ${where} ORDER BY p.created_at ASC, p.id ASC`,
    params,
  );
  return c.json({ products: rows.map(mapProduct), source: "database" });
});

app.get("/api/products/:id", async (c) => {
  if (!hasDatabase(c.env)) {
    const product = catalogue.products.find((item) => item.id === c.req.param("id"));
    if (!product) throw new HttpError(404, "Product not found.");
    return c.json({ product, source: "bundled" });
  }
  const rows = await database(c).query(
    `${PRODUCT_SELECT} WHERE p.id=$1 AND p.status='published' LIMIT 1`,
    [c.req.param("id")],
  );
  if (!rows.length) throw new HttpError(404, "Product not found.");
  return c.json({ product: mapProduct(rows[0]), source: "database" });
});

app.get("/api/inventory/:productId", async (c) => {
  if (!hasDatabase(c.env)) {
    const product = catalogue.products.find((item) => item.id === c.req.param("productId"));
    if (!product) throw new HttpError(404, "Product not found.");
    return c.json({ productId: product.id, available: product.stock, source: "bundled" });
  }
  const rows = await database(c).query(
    `SELECT p.id AS product_id, COALESCE(i.quantity-i.reserved,0)::int AS available
       FROM products p JOIN product_variants v ON v.product_id=p.id AND v.is_default
       JOIN inventory i ON i.variant_id=v.id
      WHERE p.id=$1 AND p.status='published'`,
    [c.req.param("productId")],
  );
  if (!rows.length) throw new HttpError(404, "Product not found.");
  return c.json({ ...rows[0], source: "database" });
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
  const rows = await database(c).query(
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

  const inserted = await database(c).query(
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
      database(c).query(`UPDATE products SET stock = GREATEST(stock - $2, 0) WHERE id = $1`, [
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
  const rows = await database(c).query(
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

export { app };
