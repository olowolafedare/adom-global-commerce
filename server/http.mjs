import { PRODUCT_CATALOGUE } from "../packages/shared/catalog.mjs";
import { sql } from "../packages/database/client/index.mjs";
import {
  ADOM_SESSION_COOKIE,
  CentralAuthError,
  centralAuthMe,
  decryptToken,
  encryptToken,
  expiresAt,
  generateSessionToken,
  hashSessionToken,
  parseCookies,
  sessionCookieHeader,
} from "./central-auth.mjs";

export function envOf(c) {
  return c.env ?? process.env ?? {};
}

export function readOnlyEnv(env) {
  return {
    DATABASE_URL: env.DATABASE_URL,
    XEDRUO_CENTRAL_AUTH_URL: env.XEDRUO_CENTRAL_AUTH_URL,
    ADOM_FRONTEND_ORIGIN: env.ADOM_FRONTEND_ORIGIN,
    ADOM_BACKEND_ORIGIN: env.ADOM_BACKEND_ORIGIN,
    PUBLIC_MEDIA_URL: env.PUBLIC_MEDIA_URL,
    NODE_ENV: env.NODE_ENV,
  };
}

/**
 * Diagnostic logging that never includes secrets, tokens, cookies, or customer
 * personal data. Only the error class, status and message are recorded.
 */
export function logApiError(scope, error) {
  const status = error instanceof CentralAuthError ? error.status : error?.status;
  const name = error?.name || "Error";
  const message = error instanceof Error ? error.message : "Unknown error";
  console.error(`[api] ${scope} failed (${name}${status ? ` ${status}` : ""}): ${message}`);
}

export function errorResponse(c, error) {
  if (error instanceof CentralAuthError) {
    if (error.status === 401) {
      return c.json({ error: "Authentication failed." }, 401);
    }
    return c.json({ error: error.message }, error.status);
  }
  logApiError(c.req.path, error);
  return c.json({ error: "Something went wrong. Please try again." }, 500);
}

export function safeRedirect(env, target, fallback = "/") {
  try {
    const url = new URL(target);
    if (url.origin === new URL(env.ADOM_FRONTEND_ORIGIN).origin) {
      return `${url.origin}${url.pathname}${url.search}`;
    }
  } catch {
    /* Fall through to the configured origin. */
  }
  return `${env.ADOM_FRONTEND_ORIGIN}${fallback}`;
}

export async function issueSession(c, env, user, centralResult, secure) {
  const sessionToken = generateSessionToken();
  const sessionHash = await hashSessionToken(sessionToken);
  const encryptedAccess = await encryptToken(env, centralResult.tokens.accessToken);
  const encryptedRefresh = await encryptToken(env, centralResult.tokens.refreshToken);
  const expires = expiresAt();
  if (sql) {
    await sql`
      insert into sessions (user_id, central_auth_token, encrypted_access_token, encrypted_refresh_token, session_hash, expires_at)
      values (${user.id}, ${centralResult.user.id}, ${encryptedAccess}, ${encryptedRefresh}, ${sessionHash}, ${expires})
    `;
  }
  c.header("set-cookie", sessionCookieHeader(env, sessionToken, expires, secure));
}

export async function sessionContext(c) {
  const env = envOf(c);
  const cookies = parseCookies(c.req.header("cookie"));
  const token = cookies[ADOM_SESSION_COOKIE];
  if (!token || !sql) return null;
  const sessionHash = await hashSessionToken(token);
  const [session] = await sql`
    select u.id, u.email, u.name, u.phone_number, u.country_code, u.xedruo_id, s.central_auth_token, s.encrypted_access_token, s.encrypted_refresh_token, s.expires_at
    from sessions s
    join users u on u.id = s.user_id
    where s.session_hash = ${sessionHash} and s.expires_at > now()
    limit 1
  `;
  if (!session) return null;
  const accessToken = session.encrypted_access_token
    ? await decryptToken(env, session.encrypted_access_token)
    : session.central_auth_token;
  return { env, token, sessionHash, session, accessToken };
}

export async function requireCustomer(c) {
  const context = await sessionContext(c);
  if (!context) return null;
  const { env, session, accessToken } = context;
  const [customer] = await sql`
    select id, name from customers where subject_id = ${`central:${session.central_auth_token}`} limit 1
  `;
  if (!customer) return null;
  let centralUser = null;
  try {
    const identity = await centralAuthMe(env, accessToken);
    centralUser = identity.user;
  } catch (error) {
    if (error instanceof CentralAuthError && error.status === 401) {
      return null;
    }
    throw error;
  }
  if (!centralUser || centralUser.id !== session.central_auth_token) {
    return null;
  }
  return { ...context, customer, centralUser };
}