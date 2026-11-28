import { Hono } from "hono";

import { sql } from "../../packages/database/client/index.mjs";
import {
  CentralAuthError,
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
  readOnlyEnv,
  requireCustomer,
  sessionContext,
} from "../http.mjs";

const encoder = new TextEncoder();
const PASSWORD_ITERATIONS = 120000;
const INTENT_TTL_MS = 15 * 60 * 1000;

export const authRoutes = new Hono();

function isUuid(value) {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function loginRedirect(env, error) {
  return `${env.ADOM_FRONTEND_ORIGIN}/?auth=signin&error=${encodeURIComponent(error)}`;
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
  const [intent] = await sql`
    insert into registration_intents (central_registration_id, name, phone_number, country_code, password_hash, expires_at)
    values (${details.centralRegistrationId ?? null}, ${details.name}, ${details.phoneNumber}, ${details.countryCode}, ${passwordHash}, ${new Date(Date.now() + INTENT_TTL_MS)})
    returning id
  `;
  return intent.id;
}

async function loadIntent(id) {
  if (!sql || !isUuid(id)) return null;
  const [intent] = await sql`
    select * from registration_intents
    where id = ${id} and consumed_at is null and expires_at > now()
    limit 1
  `;
  return intent ?? null;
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
    const result = await centralAuthRegister(env, {
      name,
      phoneNumber,
      countryCode,
      password,
    });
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
    const [user] = await sql`
      insert into users (email, name, phone_number, country_code, password_hash, subject_id, xedruo_id)
      values (${`${countryCode}${phoneNumber}@phone.adom.local`}, ${name}, ${phoneNumber}, ${countryCode}, null, ${subjectId}, ${result.user.xedruoId ?? null})
      returning id, email, name
    `;
    const [customer] = await sql`
      insert into customers (subject_id, name, phone_number, country_code)
      values (${subjectId}, ${name}, ${phoneNumber}, ${countryCode})
      returning id, name
    `;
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
    const [user] = await sql`
      select id, email, name from users where subject_id = ${subjectId} limit 1
    `;
    if (user) {
      await issueSession(c, env, user, result, secure);
      return c.json({ user });
    }
    return c.json(
      { error: "Account not found. Please create an account." },
      404,
    );
  } catch (error) {
    return errorResponse(c, error);
  }
});

authRoutes.post("/google/login", async (c) => {
  try {
    const env = envOf(c);
    const secure = isHttpsRequest(env, c.req.url, c.req.header("cf-connecting-ip"));
    const state = sealState(env, crypto.randomUUID());
    const result = await centralAuthGoogleStart(env, `${env.ADOM_BACKEND_ORIGIN}/api/auth/google/callback`, state);
    c.header(
      "set-cookie",
      `${GOOGLE_STATE_COOKIE}=${encodeURIComponent(state)}; ${cookieOptions(env, new Date(Date.now() + 10 * 60 * 1000), "/", secure)}`,
    );
    return c.json({ authorizationUrl: result.authorizationUrl });
  } catch (error) {
    return errorResponse(c, error);
  }
});

authRoutes.post("/google/register", async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const intentId = body.intentId;
    const intent = await loadIntent(intentId);
    if (!intent) {
      return c.json({ error: "Registration intent expired. Please register again." }, 400);
    }
    const env = envOf(c);
    const secure = isHttpsRequest(env, c.req.url, c.req.header("cf-connecting-ip"));
    const state = sealState(env, intentId);
    const result = await centralAuthGoogleStart(env, `${env.ADOM_BACKEND_ORIGIN}/api/auth/google/callback`, state);
    c.header(
      "set-cookie",
      `${GOOGLE_STATE_COOKIE}=${encodeURIComponent(state)}; ${cookieOptions(env, new Date(Date.now() + 10 * 60 * 1000), "/", secure)}`,
    );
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
  const next = safeNext(env, url.searchParams.get("state") || env.ADOM_FRONTEND_ORIGIN);
  if (!code) return c.redirect(loginRedirect(env, "missing_code"), 302);

  const cookies = parseCookies(c.req.header("cookie"));
  const state = await openState(env, cookies[GOOGLE_STATE_COOKIE]);
  c.header("set-cookie", clearCookieHeader(env, GOOGLE_STATE_COOKIE, "/", secure));
  if (!state) return c.redirect(loginRedirect(env, "invalid_state"), 302);

  let result;
  try {
    result = await centralAuthGoogleExchange(env, code);
  } catch (error) {
    return c.redirect(loginRedirect(env, "exchange_failed"), 302);
  }
  const subject = result.user?.id;
  if (!subject) return c.redirect(loginRedirect(env, "missing_subject"), 302);

  const intent = await loadIntent(state);
  if (intent) {
    try {
      const subjectId = `central:${subject}`;
      const [user] = await sql`
        insert into users (email, name, phone_number, country_code, password_hash, subject_id, xedruo_id)
        values (${`${intent.country_code}${intent.phone_number}@phone.adom.local`}, ${intent.name}, ${intent.phone_number}, ${intent.country_code}, ${intent.password_hash}, ${subjectId}, ${result.user.xedruoId ?? null})
        returning id, email, name
      `;
      await sql`
        insert into customers (subject_id, name, phone_number, country_code)
        values (${subjectId}, ${intent.name}, ${intent.phone_number}, ${intent.country_code})
      `;
      await sql`update registration_intents set consumed_at = now(), subject_id = ${subjectId} where id = ${intent.id}`;
      await issueSession(c, env, user, result, secure);
      return c.redirect(`${env.ADOM_FRONTEND_ORIGIN}/`, 302);
    } catch (error) {
      return c.redirect(loginRedirect(env, "registration_failed"), 302);
    }
  }

  if (isUuid(state)) {
    return c.redirect(loginRedirect(env, "registration_expired"), 302);
  }

  try {
    const [user] = await sql`
      select id, email, name from users where subject_id = ${`central:${subject}`} limit 1
    `;
    if (!user) {
      return c.redirect(loginRedirect(env, "account_not_found"), 302);
    }
    await issueSession(c, env, user, result, secure);
    return c.redirect(next, 302);
  } catch (error) {
    return c.redirect(loginRedirect(env, "login_failed"), 302);
  }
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
    if (context?.sessionHash && sql) {
      await sql`delete from sessions where session_hash = ${context.sessionHash}`;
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