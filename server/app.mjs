import { Hono } from "hono";
import { cors } from "hono/cors";
import { and, asc, eq, sql as drizzleSql } from "drizzle-orm";

import {
  HttpError,
  catalogue,
  hasDatabase,
  mapProduct,
  schema,
  sql,
} from "../packages/database/client/index.mjs";
import { createR2MediaService } from "../packages/storage/r2.mjs";
import {
  ADOM_SESSION_COOKIE,
  GOOGLE_STATE_COOKIE,
  CentralAuthError,
  centralAuthLogin,
  centralAuthRegister,
  centralAuthGoogleStart,
  centralAuthGoogleExchange,
  centralAuthLogout,
  decryptToken,
  encryptToken,
  expiresAt,
  generateSessionToken,
  hashSessionToken,
  isHttpsRequest,
  parseCookies,
  sealState,
  openState,
  sessionCookieHeader,
  clearCookieHeader,
  setting,
} from "./central-auth.mjs";

const app = new Hono();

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
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  })(c, next);
});

/* ------------------------------- rate limiting ------------------------------ */

const buckets = new Map();

function memoryRateLimit(key, limit = 40, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  if (buckets.size > 500) {
    for (const [entryKey, entry] of buckets) {
      if (entry.resetAt < now) buckets.delete(entryKey);
    }
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

async function rateLimit(env, key, limit = 40, windowMs = 10 * 60 * 1000) {
  const kv = env?.CACHE_KV;
  if (kv && typeof kv.get === "function" && typeof kv.put === "function") {
    try {
      const kvKey = `rl:${key}`;
      const existing = await kv.get(kvKey, "json");
      const now = Date.now();
      if (!existing || existing.resetAt < now) {
        const ttl = Math.max(60, Math.ceil(windowMs / 1000));
        await kv.put(kvKey, JSON.stringify({ count: 1, resetAt: now + windowMs }), {
          expirationTtl: ttl,
        });
        return true;
      }
      const nextCount = Number(existing.count || 0) + 1;
      const remainingSeconds = Math.max(60, Math.ceil((existing.resetAt - now) / 1000));
      await kv.put(
        kvKey,
        JSON.stringify({ count: nextCount, resetAt: existing.resetAt }),
        { expirationTtl: remainingSeconds },
      );
      return nextCount <= limit;
    } catch {
      /* Fall back to per-isolate memory limiter if KV is unavailable. */
    }
  }
  return memoryRateLimit(key, limit, windowMs);
}

function clientIp(c) {
  return (
    c.req.header("cf-connecting-ip") ||
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
    c.req.header("x-real-ip") ||
    "local"
  );
}

app.use("/api/auth/*", async (c, next) => {
  if (c.req.method === "POST" && !(await rateLimit(c.env, `${clientIp(c)}:${c.req.path}`))) {
    return c.json({ error: "Too many attempts. Please wait a few minutes." }, 429);
  }
  await next();
});

/* --------------------------------- helpers ---------------------------------- */

function isCentralAuthConfigured(env) {
  return Boolean(
    setting(env, "XEDRUO_CENTRAL_AUTH_URL") &&
      setting(env, "XEDRUO_CENTRAL_AUTH_API_KEY") &&
      setting(env, "ADOM_SESSION_SECRET"),
  );
}

function getFrontendOrigin(env) {
  const origin = (
    setting(env, "ADOM_FRONTEND_ORIGIN") ||
    setting(env, "CORS_ORIGIN") ||
    "http://localhost:8787"
  ).trim();
  return new URL(origin).origin;
}

function getGoogleCallbackUri(env) {
  const configured = (setting(env, "ADOM_BACKEND_ORIGIN") || setting(env, "CORS_ORIGIN") || "").trim();
  const origin = configured ? new URL(configured).origin : getFrontendOrigin(env);
  return new URL("/api/auth/google/callback", origin).toString();
}

function requestSecureCookies(c) {
  return isHttpsRequest(c.env, c.req.url, c.req.header("x-forwarded-proto"));
}

async function readJson(c) {
  try {
    const body = await c.req.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    throw new HttpError(400, "Expected a JSON request body.");
  }
}

async function findUserBySubject(db, subject) {
  const rows = await db.query(
    `SELECT id,email,name,central_auth_subject FROM users WHERE central_auth_subject=$1 LIMIT 1`,
    [subject],
  );
  return rows.length ? rows[0] : null;
}

async function ensureCentralProfile(tx, identity, env) {
  const subject = String(identity.id ?? "").trim();
  if (!subject) throw new HttpError(401, "Central Auth returned no identity.");
  const email = typeof identity.email === "string" && identity.email.trim() ? identity.email.trim() : null;
  const name =
    typeof identity.displayName === "string" && identity.displayName.trim()
      ? identity.displayName.trim()
      : typeof identity.name === "string" && identity.name.trim()
        ? identity.name.trim()
        : null;
  const users = await tx.query(
    `INSERT INTO users(central_auth_subject,email,name,provider,email_verified)
     VALUES($1,$2,$3,'central_auth',$4)
     ON CONFLICT(central_auth_subject) DO UPDATE SET
       email=COALESCE(EXCLUDED.email,users.email),
       name=COALESCE(EXCLUDED.name,users.name),
       provider='central_auth',email_verified=EXCLUDED.email_verified,
       last_login_at=now()
     RETURNING id,email,name,central_auth_subject`,
    [subject, email, name, Boolean(identity.email && identity.emailVerified !== false)],
  );
  const user = users[0];
  await tx.query(
    `INSERT INTO customers(auth_subject,email,name)
     VALUES($1,$2,$3)
     ON CONFLICT(auth_subject) DO UPDATE SET
       email=COALESCE(EXCLUDED.email,customers.email),
       name=COALESCE(EXCLUDED.name,customers.name),updated_at=now()`,
    [subject, email ?? user.email ?? "", name ?? user.name ?? null],
  );
  const configuredAdmins = String(setting(env, "XEDRUO_SUPER_ADMIN_SUBJECT_IDS") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (configuredAdmins.includes(subject)) {
    await tx.query(
      `INSERT INTO adom_roles(identity_id,role,is_active) VALUES($1,'super_administrator',true)
       ON CONFLICT(identity_id,role) DO UPDATE SET is_active=true,updated_at=now()`,
      [subject],
    );
  }
  return {
    id: subject,
    localId: user.id,
    email: email ?? user.email ?? "",
    name: name ?? user.name ?? null,
  };
}

function googleFlowFromState(state) {
  if (typeof state !== "string") return null;
  const parts = state.split(":");
  if (parts.length !== 2) return null;
  const [flow] = parts;
  if (flow === "login" || flow === "register") return flow;
  return null;
}

const SAFE_RETURN_TO_PATHS = new Set([
  "/",
  "/account",
  "/orders",
  "/cart",
  "/addresses",
]);

function isSafeReturnTo(value) {
  if (typeof value !== "string" || value.length > 500) return "/";
  if (!value.startsWith("/")) return "/";
  if (value.includes("..") || value.includes("//")) return "/";
  if (SAFE_RETURN_TO_PATHS.has(value)) return value;
  return "/";
}

async function createLocalUserProfile(tx, subject, email, name) {
  await tx.query(
    `INSERT INTO users(central_auth_subject,email,name,provider,email_verified)
     VALUES($1,$2,$3,'central_auth',$4)
     ON CONFLICT(central_auth_subject) DO UPDATE SET
       email=COALESCE(EXCLUDED.email,users.email),
       name=COALESCE(EXCLUDED.name,users.name)`,
    [subject, email, name, false],
  );
  await tx.query(
    `INSERT INTO customers(auth_subject,email,name)
     VALUES($1,$2,$3)
     ON CONFLICT(auth_subject) DO UPDATE SET
       email=COALESCE(EXCLUDED.email,customers.email),
       name=COALESCE(EXCLUDED.name,customers.name),updated_at=now()`,
    [subject, email ?? "", name ?? null],
  );
}

async function createLocalSession(
  c,
  identity,
  accessToken = null,
  refreshToken = null,
  accessExpiresAt = null,
  sessionExpiryOverride = null,
) {
  const db = database(c);
  const sessionExpiresAt =
    sessionExpiryOverride instanceof Date && Number.isFinite(sessionExpiryOverride.getTime())
      ? sessionExpiryOverride
      : expiresAt();
  const rawToken = generateSessionToken();
  const tokenHash = await hashSessionToken(rawToken);
  const [encryptedAccess, encryptedRefresh] = await Promise.all([
    encryptToken(c.env, accessToken),
    encryptToken(c.env, refreshToken),
  ]);
  const user = await db.transaction(async (tx) => {
    const profile = await ensureCentralProfile(tx, identity, c.env);
    await tx.query(
      `INSERT INTO sessions(user_id,token_hash,expires_at,auth_mode,access_token_encrypted,refresh_token_encrypted,access_token_expires_at,user_agent,ip_address,last_used_at)
       VALUES($1,$2,$3,'central_auth',$4,$5,$6,$7,$8,now())`,
      [
        profile.localId,
        tokenHash,
        sessionExpiresAt,
        encryptedAccess,
        encryptedRefresh,
        accessExpiresAt,
        c.req.header("user-agent")?.slice(0, 500) ?? null,
        clientIp(c).slice(0, 100),
      ],
    );
    return profile;
  });
  c.header(
    "Set-Cookie",
    sessionCookieHeader(c.env, rawToken, sessionExpiresAt, requestSecureCookies(c)),
  );
  return user;
}

async function currentUser(c) {
  const cookies = parseCookies(c.req.header("cookie") ?? "");
  const rawToken = cookies[ADOM_SESSION_COOKIE];
  if (!rawToken) return null;
  const db = database(c);
  const tokenHash = await hashSessionToken(rawToken);
  const rows = await db.query(
    `SELECT s.id AS session_id,s.access_token_encrypted,s.user_id,u.central_auth_subject,u.email,u.name,
            s.expires_at
       FROM sessions s JOIN users u ON u.id=s.user_id
      WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>now() LIMIT 1`,
    [tokenHash],
  );
  if (!rows.length) return null;
  const row = rows[0];
  await db.query("UPDATE sessions SET last_used_at=now() WHERE id=$1", [row.session_id]);
  const permissions = await db.query(
    `SELECT permission FROM adom_admin_permissions
      WHERE identity_id=$1 AND is_active=true
     UNION SELECT role FROM adom_roles WHERE identity_id=$1 AND is_active=true`,
    [row.central_auth_subject],
  );
  return {
    id: row.central_auth_subject,
    localId: row.user_id,
    email: row.email ?? "",
    name: row.name ?? null,
    permissions: permissions.map((item) => item.permission),
  };
}

async function requireUser(c) {
  const user = await currentUser(c);
  if (!user) throw new HttpError(401, "Sign in required.");
  return user;
}

/* ------------------------------- public config ------------------------------ */

app.get("/api/config", (c) =>
  c.json({
    googleClientId: isCentralAuthConfigured(c.env) ? "central-auth" : null,
    currency: catalogue.currency,
    deliveryFee: catalogue.deliveryFee,
    freeDeliveryFrom: catalogue.freeDeliveryFrom,
  }),
);

app.get("/api/health", async (c) => {
  let dbReady = false;
  if (hasDatabase(c.env)) {
    try {
      await database(c).query("SELECT 1");
      dbReady = true;
    } catch {
      dbReady = false;
    }
  }
  return c.json({ ok: true, database: dbReady, centralAuth: isCentralAuthConfigured(c.env) });
});

/* --------------------------------- media/r2 --------------------------------- */

app.get("/api/media/*", async (c) => {
  if (!c.env?.R2) {
    throw new HttpError(503, "Media storage is not configured yet.");
  }
  const key = c.req.path.replace(/^\/api\/media\/+/, "");
  if (!key || key.includes("..") || key.startsWith("/")) {
    throw new HttpError(400, "Invalid media key.");
  }
  const media = createR2MediaService(c.env);
  const object = await media.getPublic(key);
  if (!object) throw new HttpError(404, "Media object not found.");
  const headers = new Headers();
  headers.set("Content-Type", object.httpMetadata?.contentType || "application/octet-stream");
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  if (object.httpEtag) headers.set("ETag", object.httpEtag);
  return new Response(object.body, { status: 200, headers });
});

/* ----------------------------------- auth ----------------------------------- */

app.get("/api/auth/me", async (c) => {
  const user = await currentUser(c);
  return c.json(
    {
      user: user
        ? {
            id: user.id,
            email: user.email,
            name: user.name,
            avatarUrl: null,
            provider: "central_auth",
            createdAt: null,
          }
        : null,
      permissions: user?.permissions ?? [],
      centralAuth: { configured: isCentralAuthConfigured(c.env) },
    },
    200,
    { "Cache-Control": "no-store" },
  );
});

app.get("/api/admin/me", async (c) => {
  const user = await requireUser(c);
  const admin = user.permissions.some(
    (permission) =>
      permission === "super_administrator" ||
      permission.includes("administrator") ||
      permission.includes("manager") ||
      permission === "customer_support",
  );
  if (!admin) throw new HttpError(403, "You do not have Adom administrative access.");
  return c.json({
    user,
    permissions: user.permissions,
    centralAuthConfigured: isCentralAuthConfigured(c.env),
  });
});

app.post("/api/auth/register", async (c) => {
  try {
    const body = await readJson(c);
    const phoneNumber = String(body.phoneNumber ?? "").trim();
    const countryCode = String(body.countryCode ?? "")
      .trim()
      .toUpperCase();
    const password = String(body.password ?? "");
    const displayName = String(body.name ?? body.displayName ?? "").trim();
    const email = typeof body.email === "string" ? body.email.trim() : undefined;
    if (!phoneNumber || !/^[A-Z]{2}$/.test(countryCode) || password.length < 8 || !displayName) {
      throw new HttpError(400, "Enter a valid name, country, phone number, and password.");
    }
    const result = await centralAuthRegister(c.env, {
      phoneNumber,
      countryCode,
      password,
      displayName,
      ...(email ? { email } : {}),
    });

    const subject = String(result.user?.id ?? "").trim();
    if (subject && hasDatabase(c.env)) {
      const db = database(c);
      await db.transaction(async (tx) => {
        await createLocalUserProfile(tx, subject, email ?? null, displayName);
      });
    }

    return c.json({ user: result.user, next: "google_link" }, 201);
  } catch (error) {
    if (error instanceof CentralAuthError) throw new HttpError(error.status, error.message);
    throw error;
  }
});

app.post("/api/auth/login", async (c) => {
  try {
    const body = await readJson(c);
    const xedruoId = String(body.xedruoId ?? body.email ?? "").trim();
    const password = String(body.password ?? "");
    if (!xedruoId || !password) throw new HttpError(400, "Xedruo ID and password are required.");
    const { result, identity } = await centralAuthLogin(
      c.env,
      xedruoId,
      password,
      c.req.header("user-agent"),
    );
    const sessionExpires = new Date(result.session?.expiresAt);
    const expires = Number.isFinite(sessionExpires.getTime()) ? sessionExpires : expiresAt();
    await createLocalSession(
      c,
      {
        id: identity.id,
        email: identity.email,
        name: identity.display_name ?? identity.displayName ?? identity.xedruo_id,
      },
      result.tokens?.accessToken ?? null,
      result.tokens?.refreshToken ?? null,
      result.tokens?.expiresIn ? new Date(Date.now() + result.tokens.expiresIn * 1000) : null,
      expires,
    );
    return c.json({
      ok: true,
      user: { id: identity.id, email: identity.email ?? null, name: identity.display_name ?? null },
    });
  } catch (error) {
    if (error instanceof CentralAuthError) throw new HttpError(error.status, error.message);
    throw error;
  }
});

app.post("/api/auth/google/login", async (c) => {
  try {
    const url = new URL(c.req.url);
    const nextParam = isSafeReturnTo(url.searchParams.get("next"));
    const callbackUri = getGoogleCallbackUri(c.env);
    const state = `login:${generateSessionToken()}`;
    const sealed = await sealState(c.env, state);
    const result = await centralAuthGoogleStart(c.env, callbackUri, state);
    const authorizationUrl = new URL(result.authorizationUrl);
    if (authorizationUrl.protocol !== "https:") {
      throw new HttpError(502, "Central Auth returned an invalid Google authorization URL.");
    }
    const secureFlag = requestSecureCookies(c) ? "; Secure" : "";
    c.header(
      "Set-Cookie",
      `${GOOGLE_STATE_COOKIE}=${encodeURIComponent(sealed)}; HttpOnly; SameSite=Lax; Path=/api/auth/google/callback; Max-Age=600${secureFlag}`,
    );
    if (nextParam !== "/") {
      c.header(
        "Set-Cookie",
        `adom_auth_return_to=${encodeURIComponent(nextParam)}; HttpOnly; SameSite=Lax; Path=/api/auth/google/callback; Max-Age=600${secureFlag}`,
      );
    }
    return c.json({ authorizationUrl: authorizationUrl.toString(), success: true }, 200, {
      "Cache-Control": "no-store",
    });
  } catch (error) {
    if (error instanceof CentralAuthError) throw new HttpError(error.status, error.message);
    throw error;
  }
});

app.post("/api/auth/google/register", async (c) => {
  try {
    const url = new URL(c.req.url);
    const nextParam = isSafeReturnTo(url.searchParams.get("next"));
    const callbackUri = getGoogleCallbackUri(c.env);
    const state = `register:${generateSessionToken()}`;
    const sealed = await sealState(c.env, state);
    const result = await centralAuthGoogleStart(c.env, callbackUri, state);
    const authorizationUrl = new URL(result.authorizationUrl);
    if (authorizationUrl.protocol !== "https:") {
      throw new HttpError(502, "Central Auth returned an invalid Google authorization URL.");
    }
    const secureFlag = requestSecureCookies(c) ? "; Secure" : "";
    c.header(
      "Set-Cookie",
      `${GOOGLE_STATE_COOKIE}=${encodeURIComponent(sealed)}; HttpOnly; SameSite=Lax; Path=/api/auth/google/callback; Max-Age=600${secureFlag}`,
    );
    if (nextParam !== "/") {
      c.header(
        "Set-Cookie",
        `adom_auth_return_to=${encodeURIComponent(nextParam)}; HttpOnly; SameSite=Lax; Path=/api/auth/google/callback; Max-Age=600${secureFlag}`,
      );
    }
    return c.json({ authorizationUrl: authorizationUrl.toString(), success: true }, 200, {
      "Cache-Control": "no-store",
    });
  } catch (error) {
    if (error instanceof CentralAuthError) throw new HttpError(error.status, error.message);
    throw error;
  }
});

app.get("/api/auth/google/callback", async (c) => {
  const url = new URL(c.req.url);
  const code = url.searchParams.get("code")?.trim();
  const state = url.searchParams.get("state")?.trim();
  const cookies = parseCookies(c.req.header("cookie") ?? "");
  const expectedState = await openState(c.env, cookies[GOOGLE_STATE_COOKIE]);
  const secure = requestSecureCookies(c);
  c.header(
    "Set-Cookie",
    clearCookieHeader(c.env, GOOGLE_STATE_COOKIE, "/api/auth/google/callback", secure),
  );
  c.header(
    "Set-Cookie",
    clearCookieHeader(c.env, "adom_auth_return_to", "/api/auth/google/callback", secure),
  );
  const returnToCookie = cookies["adom_auth_return_to"];
  const returnTo = returnToCookie && typeof returnToCookie === "string" && returnToCookie.length > 0
    ? isSafeReturnTo(returnToCookie)
    : "/";
  const frontendOrigin = getFrontendOrigin(c.env);
  const redirect = (path) => c.redirect(new URL(path, frontendOrigin).toString(), 302);

  if (!code || !state || !expectedState || state !== expectedState) {
    return redirect("/?auth_error=oauth_failed");
  }

  const flow = googleFlowFromState(state);
  if (!flow) {
    return redirect("/?auth_error=oauth_failed");
  }

  try {
    const result = await centralAuthGoogleExchange(c.env, code);
    const identityId = typeof result.identity?.id === "string" ? result.identity.id.trim() : "";
    if (!identityId) throw new Error("Central Auth returned no identity.");

    const db = database(c);
    const existing = await findUserBySubject(db, identityId);

    if (flow === "login") {
      if (!existing) {
        return redirect("/?auth_error=account_not_found");
      }
      await createLocalSession(
        c,
        {
          id: identityId,
          email: result.identity?.email ?? existing.email ?? null,
          name:
            result.identity?.displayName ??
            result.identity?.display_name ??
            result.identity?.name ??
            existing.name ??
            null,
          emailVerified: result.identity?.emailVerified,
        },
        result.tokens?.accessToken ?? null,
        result.tokens?.refreshToken ?? null,
        result.tokens?.expiresIn ? new Date(Date.now() + result.tokens.expiresIn * 1000) : null,
      );
      return redirect(returnTo);
    }

    if (flow === "register") {
      if (existing) {
        return redirect("/?auth_error=account_exists");
      }
      await createLocalSession(
        c,
        {
          id: identityId,
          email: result.identity?.email ?? null,
          name:
            result.identity?.displayName ??
            result.identity?.display_name ??
            result.identity?.name ??
            null,
          emailVerified: result.identity?.emailVerified,
        },
        result.tokens?.accessToken ?? null,
        result.tokens?.refreshToken ?? null,
        result.tokens?.expiresIn ? new Date(Date.now() + result.tokens.expiresIn * 1000) : null,
      );
      return redirect("/?auth=registered");
    }

    return redirect("/?auth_error=oauth_failed");
  } catch {
    return redirect("/?auth_error=oauth_failed");
  }
});

app.post("/api/auth/logout", async (c) => {
  const cookies = parseCookies(c.req.header("cookie") ?? "");
  const rawToken = cookies[ADOM_SESSION_COOKIE];
  if (rawToken && hasDatabase(c.env)) {
    const tokenHash = await hashSessionToken(rawToken);
    const rows = await database(c).query(
      `SELECT s.id,s.access_token_encrypted,u.central_auth_subject FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.revoked_at IS NULL`,
      [tokenHash],
    );
    if (rows.length) {
      await centralAuthLogout(c.env, await decryptToken(c.env, rows[0].access_token_encrypted));
      await database(c).query("UPDATE sessions SET revoked_at=now(),updated_at=now() WHERE id=$1", [
        rows[0].id,
      ]);
    }
  }
  c.header("Set-Cookie", clearCookieHeader(c.env, ADOM_SESSION_COOKIE, "/", requestSecureCookies(c)));
  return c.json({ ok: true });
});

/* --------------------------------- products --------------------------------- */

app.get("/api/categories", async (c) => {
  if (!hasDatabase(c.env)) {
    return c.json({
      categories: catalogue.categories.filter((item) => item.id !== "all"),
      source: "bundled",
    });
  }
  const rows = await database(c)
    .orm.select({
      id: schema.categories.slug,
      label: schema.categories.name,
      product_count: drizzleSql`count(${schema.products.id})::int`,
    })
    .from(schema.categories)
    .leftJoin(
      schema.products,
      and(
        eq(schema.products.categorySlug, schema.categories.slug),
        eq(schema.products.status, "published"),
      ),
    )
    .where(eq(schema.categories.isActive, true))
    .groupBy(schema.categories.slug)
    .orderBy(asc(schema.categories.position), asc(schema.categories.name));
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

async function ensureCustomer(tx, user) {
  const rows = await tx.query(
    `INSERT INTO customers(auth_subject,email,name) VALUES($1,$2,$3)
     ON CONFLICT(auth_subject) DO UPDATE SET email=EXCLUDED.email,
       name=COALESCE(EXCLUDED.name,customers.name),updated_at=now() RETURNING id`,
    [String(user.id), user.email, user.name ?? null],
  );
  return rows[0].id;
}

app.get("/api/cart", async (c) => {
  const user = await requireUser(c);
  const items = await database(c).query(
    `SELECT p.id,ci.quantity AS qty FROM carts ca
       JOIN customers cu ON cu.id=ca.customer_id JOIN cart_items ci ON ci.cart_id=ca.id
       JOIN product_variants v ON v.id=ci.variant_id JOIN products p ON p.id=v.product_id
      WHERE cu.auth_subject=$1 ORDER BY ci.updated_at`,
    [String(user.id)],
  );
  return c.json({ items });
});

app.put("/api/cart", async (c) => {
  const user = await requireUser(c);
  const body = await readJson(c);
  if (!Array.isArray(body.items) || body.items.length > 20) {
    throw new HttpError(400, "Cart must contain at most 20 product lines.");
  }
  const wanted = new Map();
  for (const item of body.items) {
    const id = String(item?.id ?? "");
    const qty = Number(item?.qty);
    if (!id || !Number.isSafeInteger(qty) || qty < 1 || qty > 20) {
      throw new HttpError(400, "A cart item has an invalid product or quantity.");
    }
    wanted.set(id, qty);
  }
  await database(c).transaction(async (tx) => {
    const customerId = await ensureCustomer(tx, user);
    const cart = (
      await tx.query(
        `INSERT INTO carts(customer_id) VALUES($1) ON CONFLICT(customer_id) DO UPDATE SET updated_at=now() RETURNING id`,
        [customerId],
      )
    )[0];
    await tx.query("DELETE FROM cart_items WHERE cart_id=$1", [cart.id]);
    if (!wanted.size) return;
    const variants = await tx.query(
      `SELECT p.id,v.id AS variant_id,COALESCE(i.quantity-i.reserved,0)::int AS stock
         FROM products p JOIN product_variants v ON v.product_id=p.id AND v.is_default AND v.is_available
         JOIN inventory i ON i.variant_id=v.id WHERE p.id=ANY($1::text[]) AND p.status='published'
         FOR UPDATE OF i`,
      [[...wanted.keys()]],
    );
    if (variants.length !== wanted.size) {
      throw new HttpError(409, "A product in your cart is no longer available.");
    }
    for (const item of variants) {
      const qty = wanted.get(item.id);
      if (qty > item.stock) {
        throw new HttpError(409, "A product in your cart no longer has enough stock.");
      }
      await tx.query("INSERT INTO cart_items(cart_id,variant_id,quantity) VALUES($1,$2,$3)", [
        cart.id,
        item.variant_id,
        qty,
      ]);
    }
  });
  return c.json({ ok: true });
});

app.get("/api/addresses", async (c) => {
  const user = await requireUser(c);
  const addresses = await database(c).query(
    `SELECT a.id,a.label,a.recipient,a.phone,a.address,a.city,a.region,a.country_code,a.is_default
       FROM customer_addresses a JOIN customers cu ON cu.id=a.customer_id
      WHERE cu.auth_subject=$1 ORDER BY a.is_default DESC,a.created_at DESC`,
    [String(user.id)],
  );
  return c.json({ addresses });
});

app.post("/api/addresses", async (c) => {
  const user = await requireUser(c);
  const body = await readJson(c);
  const address = String(body.address ?? "").trim();
  const city = String(body.city ?? "").trim();
  const phone = String(body.phone ?? "").trim() || null;
  const isDefault = Boolean(body.isDefault);
  if (address.length < 8 || address.length > 400 || !city || city.length > 100) {
    throw new HttpError(400, "Enter a valid delivery address and city.");
  }
  const result = await database(c).transaction(async (tx) => {
    const customerId = await ensureCustomer(tx, user);
    if (isDefault) {
      await tx.query("UPDATE customer_addresses SET is_default=FALSE WHERE customer_id=$1", [
        customerId,
      ]);
    }
    return tx.query(
      `INSERT INTO customer_addresses(customer_id,label,recipient,phone,address,city,region,country_code,is_default)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING id,label,recipient,phone,address,city,region,country_code,is_default`,
      [
        customerId,
        String(body.label ?? "Delivery address").slice(0, 80),
        user.name ?? null,
        phone,
        address,
        city,
        String(body.region ?? "").slice(0, 100) || null,
        String(body.countryCode ?? "NG")
          .toUpperCase()
          .slice(0, 2),
        isDefault,
      ],
    );
  });
  return c.json({ address: result[0] }, 201);
});

app.delete("/api/addresses/:id", async (c) => {
  const user = await requireUser(c);
  const rows = await database(c).query(
    `DELETE FROM customer_addresses a USING customers cu WHERE a.customer_id=cu.id
      AND cu.auth_subject=$1 AND a.id=$2 RETURNING a.id`,
    [String(user.id), c.req.param("id")],
  );
  if (!rows.length) throw new HttpError(404, "Address not found.");
  return c.json({ ok: true });
});

app.post("/api/orders", async (c) => {
  const user = await requireUser(c);
  const body = await readJson(c);
  const address = String(body.address ?? "").trim();
  const city = String(body.city ?? "").trim();
  const phone = String(body.phone ?? "").trim() || null;
  if (address.length < 8 || address.length > 400) {
    throw new HttpError(400, "Enter a valid delivery address.");
  }
  if (!city || city.length > 100) {
    throw new HttpError(400, "Enter a valid delivery city.");
  }
  const raw = Array.isArray(body.items) ? body.items : [];
  if (!raw.length) throw new HttpError(400, "Your cart is empty.");
  if (raw.length > 20) throw new HttpError(400, "Too many different items in one order.");
  const wanted = new Map();
  for (const item of raw) {
    const id = String(item?.id ?? "");
    const qty = Number(item?.qty);
    if (!id || !Number.isSafeInteger(qty) || qty < 1 || qty > 20) {
      throw new HttpError(400, "A cart item has an invalid quantity.");
    }
    wanted.set(id, Math.min(20, (wanted.get(id) ?? 0) + qty));
  }
  const order = await database(c).transaction(async (tx) => {
    const customerId = await ensureCustomer(tx, user);
    const ids = [...wanted.keys()];
    const products = await tx.query(
      `SELECT p.id,p.name,v.id AS variant_id,v.sku,v.price,
         (SELECT pi.url FROM product_images pi WHERE pi.product_id=p.id ORDER BY pi.position LIMIT 1) AS image,
         COALESCE(i.quantity-i.reserved,0)::int AS stock
       FROM products p JOIN product_variants v ON v.product_id=p.id AND v.is_default AND v.is_available
       JOIN inventory i ON i.variant_id=v.id WHERE p.id=ANY($1::text[]) AND p.status='published'
       FOR UPDATE OF i`,
      [ids],
    );
    if (products.length !== ids.length) {
      throw new HttpError(409, "A product is no longer available.");
    }
    const items = products.map((p) => {
      const qty = wanted.get(p.id);
      if (qty > p.stock) throw new HttpError(409, `${p.name} does not have enough stock.`);
      const price = Number(p.price);
      return {
        id: p.id,
        variantId: p.variant_id,
        sku: p.sku,
        name: p.name,
        image: p.image,
        qty,
        price,
        lineTotal: price * qty,
      };
    });
    const subtotal = Math.round(items.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100;
    const configs = await tx.query("SELECT value FROM store_settings WHERE key='delivery'");
    const config = configs[0]?.value ?? {};
    const freeFrom = Number(config.freeDeliveryFrom ?? catalogue.freeDeliveryFrom);
    const deliveryFee =
      subtotal >= freeFrom ? 0 : Number(config.deliveryFee ?? catalogue.deliveryFee);
    const total = Math.round((subtotal + deliveryFee) * 100) / 100;
    const ref = `AD-${globalThis.crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const created = (
      await tx.query(
        `INSERT INTO orders(ref,customer_id,address,city,phone,subtotal,delivery_fee,total,currency,status)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'placed')
       RETURNING id,ref,subtotal,delivery_fee,total,currency,status,created_at`,
        [
          ref,
          customerId,
          address,
          city,
          phone,
          subtotal,
          deliveryFee,
          total,
          config.currency ?? catalogue.currency,
        ],
      )
    )[0];
    await tx.query(
      "INSERT INTO order_status_history(order_id,to_status,note) VALUES($1,'placed','Order created')",
      [created.id],
    );
    for (const item of items) {
      await tx.query(
        `INSERT INTO order_items(order_id,product_id,variant_id,sku,product_name,image_url,quantity,unit_price,line_total)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          created.id,
          item.id,
          item.variantId,
          item.sku,
          item.name,
          item.image,
          item.qty,
          item.price,
          item.lineTotal,
        ],
      );
      await tx.query("UPDATE inventory SET quantity=quantity-$2,updated_at=now() WHERE variant_id=$1", [
        item.variantId,
        item.qty,
      ]);
      await tx.query(
        "INSERT INTO inventory_movements(variant_id,quantity_change,reason,reference) VALUES($1,$2,'order',$3)",
        [item.variantId, -item.qty, ref],
      );
    }
    return { ...created, items };
  });
  return c.json(
    {
      order: {
        id: order.id,
        ref: order.ref,
        items: order.items.map(({ id, name, image, qty, price, lineTotal }) => ({
          id,
          name,
          image,
          qty,
          price,
          lineTotal,
        })),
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
    `SELECT o.id,o.ref,o.subtotal,o.delivery_fee,o.total,o.currency,o.status,o.address,o.city,o.created_at
       FROM orders o JOIN customers cu ON cu.id=o.customer_id WHERE cu.auth_subject=$1
       ORDER BY o.created_at DESC LIMIT 20`,
    [String(user.id)],
  );
  const orders = await Promise.all(
    rows.map(async (row) => {
      const items = await database(c).query(
        `SELECT product_id AS id,product_name AS name,image_url AS image,quantity AS qty,
              unit_price AS price,line_total AS "lineTotal" FROM order_items WHERE order_id=$1 ORDER BY id`,
        [row.id],
      );
      return {
        id: row.id,
        ref: row.ref,
        items,
        subtotal: Number(row.subtotal),
        deliveryFee: Number(row.delivery_fee),
        total: Number(row.total),
        currency: row.currency,
        status: row.status,
        createdAt: row.created_at,
      };
    }),
  );
  return c.json({ orders });
});

async function verifyWebhookSignature(raw, signature, secret) {
  if (!secret || !/^(?:sha256=)?[a-f0-9]{64}$/i.test(signature ?? "")) return false;
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = new Uint8Array(
    await globalThis.crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)),
  );
  const expected = [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const received = signature.replace(/^sha256=/i, "").toLowerCase();
  let mismatch = expected.length ^ received.length;
  for (let i = 0; i < expected.length; i += 1) {
    mismatch |= expected.charCodeAt(i) ^ (received.charCodeAt(i) || 0);
  }
  return mismatch === 0;
}

app.post("/api/payments/events", async (c) => {
  const raw = await c.req.text();
  if (raw.length > 64_000) throw new HttpError(413, "Payment event is too large.");
  if (
    !(await verifyWebhookSignature(
      raw,
      c.req.header("x-adom-signature"),
      setting(c.env, "PAYMENT_WEBHOOK_SECRET"),
    ))
  ) {
    throw new HttpError(401, "Payment event signature is invalid.");
  }
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    throw new HttpError(400, "Payment event must be valid JSON.");
  }
  const { provider, eventId, type, transactionRef, orderRef } = event ?? {};
  if (
    ![provider, eventId, type, transactionRef, orderRef].every(
      (value) => typeof value === "string" && value.length > 0 && value.length <= 200,
    )
  ) {
    throw new HttpError(400, "Payment event is missing required identifiers.");
  }
  const transitions = {
    "payment.succeeded": { payment: "succeeded", order: "confirmed" },
    "payment.failed": { payment: "failed", order: "payment_failed" },
    "payment.refunded": { payment: "refunded", order: "refunded" },
  };
  const transition = transitions[type];
  if (!transition) throw new HttpError(400, "Unsupported payment event type.");

  const result = await database(c).transaction(async (tx) => {
    const orders = await tx.query("SELECT * FROM orders WHERE ref=$1 FOR UPDATE", [orderRef]);
    if (!orders.length) throw new HttpError(404, "Payment order was not found.");
    const order = orders[0];
    const eventRows = await tx.query(
      `INSERT INTO payment_events(provider,event_id,transaction_ref,event_type)
       VALUES($1,$2,$3,$4) ON CONFLICT(provider,event_id) DO NOTHING RETURNING id`,
      [provider, eventId, transactionRef, type],
    );
    if (!eventRows.length) return { duplicate: true };
    let nextOrderStatus = transition.order;
    if (type === "payment.refunded") {
      const payments = await tx.query(
        "SELECT * FROM payments WHERE transaction_ref=$1 AND order_id=$2 FOR UPDATE",
        [transactionRef, order.id],
      );
      if (!payments.length) throw new HttpError(404, "Payment record was not found for this refund.");
      if (!["succeeded", "partially_refunded"].includes(payments[0].status)) {
        throw new HttpError(409, "Only a successful payment can be refunded.");
      }
      const refundAmount = Number(event.amount);
      if (!Number.isFinite(refundAmount) || refundAmount <= 0 || refundAmount > Number(payments[0].amount)) {
        throw new HttpError(400, "Refund amount is invalid.");
      }
      const refunded = await tx.query(
        "SELECT COALESCE(sum(amount),0)::numeric AS total FROM refunds WHERE payment_id=$1 AND status='succeeded'",
        [payments[0].id],
      );
      const refundedTotal = Number(refunded[0].total) + refundAmount;
      if (refundedTotal > Number(payments[0].amount)) {
        throw new HttpError(409, "Refund amount exceeds the remaining paid balance.");
      }
      const refundRef = String(event.refundRef ?? eventId).slice(0, 200);
      await tx.query(
        "INSERT INTO refunds(payment_id,refund_ref,amount,status) VALUES($1,$2,$3,'succeeded') ON CONFLICT(refund_ref) DO NOTHING",
        [payments[0].id, refundRef, refundAmount],
      );
      const fullyRefunded = refundedTotal === Number(payments[0].amount);
      await tx.query("UPDATE payments SET status=$2,updated_at=now() WHERE id=$1", [
        payments[0].id,
        fullyRefunded ? "refunded" : "partially_refunded",
      ]);
      if (!fullyRefunded) nextOrderStatus = order.status;
    } else {
      const amount = Number(event.amount);
      const currency = String(event.currency ?? "").toUpperCase();
      if (!Number.isFinite(amount) || amount !== Number(order.total) || currency !== order.currency.trim()) {
        throw new HttpError(400, "Payment amount or currency does not match the order.");
      }
      await tx.query(
        `INSERT INTO payments(order_id,provider,transaction_ref,status,amount,currency,provider_reference)
         VALUES($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT(transaction_ref) DO UPDATE SET status=EXCLUDED.status,provider_reference=EXCLUDED.provider_reference,updated_at=now()`,
        [
          order.id,
          provider,
          transactionRef,
          transition.payment,
          amount,
          currency,
          String(event.providerReference ?? "").slice(0, 200) || null,
        ],
      );
    }
    if (order.status !== nextOrderStatus) {
      await tx.query("UPDATE orders SET status=$2,updated_at=now() WHERE id=$1", [
        order.id,
        nextOrderStatus,
      ]);
      await tx.query(
        "INSERT INTO order_status_history(order_id,from_status,to_status,note) VALUES($1,$2,$3,$4)",
        [order.id, order.status, nextOrderStatus, "Payment provider event"],
      );
    }
    return { duplicate: false };
  });
  return c.json({ ok: true, ...result });
});

/* --------------------------------- errors ---------------------------------- */

app.notFound((c) =>
  c.req.path === "/api" || c.req.path.startsWith("/api/")
    ? c.json({ error: "That Adom endpoint does not exist." }, 404)
    : c.text("Adom API is running.", 200),
);

app.onError((error, c) => {
  if (error instanceof HttpError) {
    return c.json({ error: error.message }, error.status);
  }
  console.error("[adom-api] request failed", error?.name ?? "Error");
  return c.json({ error: "Something went wrong on our side. Please try again." }, 500);
});

export { app };
