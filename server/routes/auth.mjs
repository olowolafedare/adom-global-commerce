import { Hono } from "hono";

import { hasDatabase, sql } from "../../packages/database/client/index.mjs";
import {
  GOOGLE_STATE_COOKIE,
  centralAuthGoogleExchange,
  centralAuthGoogleStart,
  centralAuthLogin,
  centralAuthLogout,
  centralAuthRegister,
  clearCookieHeader,
  cookieOptions,
  isHttpsRequest,
  openState,
  parseCookies,
  sealState,
} from "../central-auth.mjs";
import {
  envOf,
  errorResponse,
  issueSession,
  requireCustomer,
  sessionContext,
} from "../http.mjs";

const encoder = new TextEncoder();
const PASSWORD_ITERATIONS = 120000;
const INTENT_TTL_MS = 15 * 60 * 1000;

export const authRoutes = new Hono();

function isUuid(value) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

function loginRedirect(env, code) {
  return `${env.ADOM_FRONTEND_ORIGIN}/?auth_error=${encodeURIComponent(code)}`;
}

function safeNext(env, next) {
  try {
    const url = new URL(next);
    if (url.origin === new URL(env.ADOM_FRONTEND_ORIGIN).origin) {
      return `${url.origin}${url.pathname}${url.search}`;
    }
  } catch {
    /* Fall through to the configured origin. */
  }
  return `${env.ADOM_FRONTEND_ORIGIN}/`;
}

async function hashPassword(password, saltHex) {
  const salt = new Uint8Array(saltHex.match(/.{1,2}/g).map((pair) => parseInt(pair, 16)));
  const keyMaterial = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PASSWORD_ITERATIONS, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return [...new Uint8Array(bits)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function randomSaltHex() {
  return [...crypto.getRandomValues(new Uint8Array(16))]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function createIntent(env, details) {
  const passwordHash = await hashPassword(details.password, randomSaltHex());
  const db = sql(env);
  try {
    const rows = await db.query(
      `insert into registration_intents (central_registration_id, name, phone_number, country_code, password_hash, expires_at)
       values ($1, $2, $3, $4, $5, $6)
       returning id`,
      [
        details.centralRegistrationId ?? null,
        details.name,
        details.phoneNumber,
        details.countryCode,
        passwordHash,
        new Date(Date.now() + INTENT_TTL_MS),
      ],
    );
    return rows[0].id;
  } finally {
    await db.close();
  }
}

async function loadIntent(env, id) {
  if (!hasDatabase(env) || !isUuid(id)) return null;
  const db = sql(env);
  try {
    const rows = await db.query(
      `select * from registration_intents
       where id = $1 and consumed_at is null and expires_at > now()
       limit 1`,
      [id],
    );
    return rows[0] ?? null;
  } finally {
    await db.close();
  }
}

authRoutes.post("/register", async (c) => {
  try {
    const body = await c.req.json();
    const name = body.name?.trim();
    const phoneNumber = body.phoneNumber?.trim();
    const countryCode = body.countryCode?.trim() || "NG";
    const password = body.password;
    if (!name || !phoneNumber || password?.length < 8) {
      return c.json({ error: "A name, phone number and password (8+ characters) are required." }, 400);
    }
    const env = envOf(c);
    const result = await centralAuthRegister(env, { name, phoneNumber, countryCode, password });
    if (result.registrationRequired) {
      return c.json({ registrationRequired: true, registrationId: result.registrationId });
    }
    if (result.registrationPending) {
      const intentId = await createIntent(env, {
        centralRegistrationId: result.registrationId ?? result.user?.id,
        name,
        phoneNumber,
        countryCode,
        password,
      });
      return c.json({ pending: true, intentId });
    }
    const subjectId = `central:${result.user.id}`;
    const db = sql(env);
    let user;
    let customer;
    try {
      const userRows = await db.query(
        `insert into users (email, name, phone_number, country_code, password_hash, subject_id, xedruo_id)
         values ($1, $2, $3, $4, null, $5, $6)
         returning id, email, name`,
        [
          `${countryCode}${phoneNumber}@phone.adom.local`,
          name,
          phoneNumber,
          countryCode,
          subjectId,
          result.user.xedruoId ?? null,
        ],
      );
      user = userRows[0];
      const customerRows = await db.query(
        `insert into customers (subject_id, name, phone_number, country_code)
         values ($1, $2, $3, $4)
         returning id, name`,
        [subjectId, name, phoneNumber, countryCode],
      );
      customer = customerRows[0];
    } finally {
      await db.close();
    }
    const secure = isHttpsRequest(env, c.req.url, c.req.header("cf-connecting-ip"));
    await issueSession(c, env, user, result, secure);
    return c.json({ user, customer });
  } catch (error) {
    return errorResponse(c, error);
  }
});

authRoutes.post("/login", async (c) => {
  try {
    const body = await c.req.json();
    const xedruoId = body.xedruoId?.trim();
    const password = body.password;
    if (!xedruoId || password?.length < 8) {
      return c.json({ error: "Enter your Xedruo ID and password (8+ characters)." }, 400);
    }
    const env = envOf(c);
    const secure = isHttpsRequest(env, c.req.url, c.req.header("cf-connecting-ip"));
    const { result } = await centralAuthLogin(env, xedruoId, password, c.req.header("user-agent"));
    const subjectId = `central:${result.user.id}`;
    let user = null;
    if (hasDatabase(env)) {
      const db = sql(env);
      try {
        const rows = await db.query(
          `select id, email, name from users where subject_id = $1 limit 1`,
          [subjectId],
        );
        user = rows[0] ?? null;
      } finally {
        await db.close();
      }
    }
    if (user) {
      await issueSession(c, env, user, result, secure);
      return c.json({ user });
    }
    return c.json({ error: "Account not found. Please create an account." }, 404);
  } catch (error) {
    return errorResponse(c, error);
  }
});

authRoutes.post("/google/login", async (c) => {
  try {
    const env = envOf(c);
    const url = new URL(c.req.url);
    const nextParam = url.searchParams.get("next");
    const secure = isHttpsRequest(env, c.req.url, c.req.header("cf-connecting-ip"));
    const state = sealState(env, crypto.randomUUID());
    const result = await centralAuthGoogleStart(
      env,
      `${env.ADOM_BACKEND_ORIGIN}/api/auth/google/callback`,
      state,
    );
    c.header(
      "set-cookie",
      `${GOOGLE_STATE_COOKIE}=${encodeURIComponent(state)}; ${cookieOptions(env, new Date(Date.now() + 10 * 60 * 1000), "/", secure)}`,
    );
    const returnTo = nextParam ? safeNext(env, nextParam) : null;
    if (returnTo && returnTo !== `${env.ADOM_FRONTEND_ORIGIN}/`) {
      c.header(
        "set-cookie",
        `adom_auth_return_to=${encodeURIComponent(returnTo)}; ${cookieOptions(env, new Date(Date.now() + 10 * 60 * 1000), "/", secure)}`,
      );
    }
    return c.json({ authorizationUrl: result.authorizationUrl });
  } catch (error) {
    return errorResponse(c, error);
  }
});

authRoutes.post("/google/register", async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const env = envOf(c);
    const url = new URL(c.req.url);
    const nextParam = url.searchParams.get("next");
    const intent = await loadIntent(env, body.intentId);
    if (!intent) {
      return c.json({ error: "Registration intent expired. Please register again." }, 400);
    }
    const secure = isHttpsRequest(env, c.req.url, c.req.header("cf-connecting-ip"));
    const state = sealState(env, intent.id);
    const result = await centralAuthGoogleStart(
      env,
      `${env.ADOM_BACKEND_ORIGIN}/api/auth/google/callback`,
      state,
    );
    c.header(
      "set-cookie",
      `${GOOGLE_STATE_COOKIE}=${encodeURIComponent(state)}; ${cookieOptions(env, new Date(Date.now() + 10 * 60 * 1000), "/", secure)}`,
    );
    const returnTo = nextParam ? safeNext(env, nextParam) : null;
    if (returnTo && returnTo !== `${env.ADOM_FRONTEND_ORIGIN}/`) {
      c.header(
        "set-cookie",
        `adom_auth_return_to=${encodeURIComponent(returnTo)}; ${cookieOptions(env, new Date(Date.now() + 10 * 60 * 1000), "/", secure)}`,
      );
    }
    return c.json({ authorizationUrl: result.authorizationUrl });
  } catch (error) {
    return errorResponse(c, error);
  }
});

authRoutes.get("/google/callback", async (c) => {
  const env = envOf(c);
  const secure = isHttpsRequest(env, c.req.url, c.req.header("cf-connecting-ip"));
  const url = new URL(c.req.url);
  const code = url.searchParams.get("code");

  const cookies = parseCookies(c.req.header("cookie"));
  const state = await openState(env, cookies[GOOGLE_STATE_COOKIE]);
  const returnToCookie = cookies["adom_auth_return_to"];
  const next = returnToCookie ? safeNext(env, returnToCookie) : `${env.ADOM_FRONTEND_ORIGIN}/`;

  c.header("set-cookie", clearCookieHeader(env, GOOGLE_STATE_COOKIE, "/", secure));
  c.header("set-cookie", clearCookieHeader(env, "adom_auth_return_to", "/", secure));

  if (!code) return c.redirect(loginRedirect(env, "oauth_failed"), 302);
  if (!state) return c.redirect(loginRedirect(env, "oauth_failed"), 302);

  let result;
  try {
    result = await centralAuthGoogleExchange(env, code);
  } catch {
    return c.redirect(loginRedirect(env, "oauth_failed"), 302);
  }
  const subject = result.user?.id;
  if (!subject) return c.redirect(loginRedirect(env, "oauth_failed"), 302);

  const intent = await loadIntent(env, state);
  if (intent) {
    try {
      const subjectId = `central:${subject}`;
      const db = sql(env);
      let user;
      try {
        const userRows = await db.query(
          `insert into users (email, name, phone_number, country_code, password_hash, subject_id, xedruo_id)
           values ($1, $2, $3, $4, $5, $6, $7)
           returning id, email, name`,
          [
            `${intent.country_code}${intent.phone_number}@phone.adom.local`,
            intent.name,
            intent.phone_number,
            intent.country_code,
            intent.password_hash,
            subjectId,
            result.user.xedruoId ?? null,
          ],
        );
        user = userRows[0];
        await db.query(
          `insert into customers (subject_id, name, phone_number, country_code)
           values ($1, $2, $3, $4)`,
          [subjectId, intent.name, intent.phone_number, intent.country_code],
        );
        await db.query(
          `update registration_intents set consumed_at = now(), subject_id = $1 where id = $2`,
          [subjectId, intent.id],
        );
      } finally {
        await db.close();
      }
      await issueSession(c, env, user, result, secure);
      return c.redirect(`${env.ADOM_FRONTEND_ORIGIN}/`, 302);
    } catch {
      return c.redirect(loginRedirect(env, "account_exists"), 302);
    }
  }

  if (isUuid(state)) {
    try {
      let user = null;
      if (hasDatabase(env)) {
        const db = sql(env);
        try {
          const rows = await db.query(
            `select id, email, name from users where subject_id = $1 limit 1`,
            [`central:${subject}`],
          );
          user = rows[0] ?? null;
        } finally {
          await db.close();
        }
      }
      if (!user) {
        return c.redirect(loginRedirect(env, "account_not_found"), 302);
      }
      await issueSession(c, env, user, result, secure);
      return c.redirect(next, 302);
    } catch {
      return c.redirect(loginRedirect(env, "oauth_failed"), 302);
    }
  }

  return c.redirect(loginRedirect(env, "oauth_failed"), 302);
});

authRoutes.get("/me", async (c) => {
  try {
    const context = await requireCustomer(c);
    if (!context) return c.json({ error: "Not authenticated." }, 401);
    return c.json({ user: context.session, customer: context.customer });
  } catch (error) {
    return errorResponse(c, error);
  }
});

authRoutes.post("/logout", async (c) => {
  try {
    const env = envOf(c);
    const secure = isHttpsRequest(env, c.req.url, c.req.header("cf-connecting-ip"));
    const context = await sessionContext(c);
    if (context?.sessionHash && hasDatabase(env)) {
      const db = sql(env);
      try {
        await db.query(`delete from sessions where session_hash = $1`, [context.sessionHash]);
      } finally {
        await db.close();
      }
    }
    await centralAuthLogout(env, context?.accessToken);
    const cookies = [
      clearCookieHeader(env, "adom_session", "/", secure),
      clearCookieHeader(env, GOOGLE_STATE_COOKIE, "/", secure),
    ];
    c.header("set-cookie", cookies.join(", "));
    return c.json({ ok: true });
  } catch (error) {
    return errorResponse(c, error);
  }
});