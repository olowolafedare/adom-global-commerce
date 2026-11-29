import { hasDatabase, sql } from "../packages/database/client/index.mjs";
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

export function logStage(scope, stage, details = {}) {
  const safe = Object.entries(details)
    .filter(([, value]) => typeof value === "boolean" || typeof value === "number")
    .map(([key, value]) => `${key}=${value}`)
    .join(" ");
  console.log(`[api] ${scope} stage: ${stage}${safe ? ` (${safe})` : ""}`);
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

export async function issueSession(c, env, user, centralResult, secure) {
  const sessionToken = generateSessionToken();
  const sessionHash = await hashSessionToken(sessionToken);
  const encryptedAccess = await encryptToken(env, centralResult.tokens.accessToken);
  const encryptedRefresh = await encryptToken(env, centralResult.tokens.refreshToken);
  const expires = expiresAt();
  if (hasDatabase(env)) {
    const db = sql(env);
    try {
      await db.query(
        `insert into sessions (user_id, central_auth_token, encrypted_access_token, encrypted_refresh_token, session_hash, expires_at)
         values ($1, $2, $3, $4, $5, $6)`,
        [user.id, centralResult.user.id, encryptedAccess, encryptedRefresh, sessionHash, expires],
      );
    } finally {
      await db.close();
    }
  }
  c.header("set-cookie", sessionCookieHeader(env, sessionToken, expires, secure));
}

export async function sessionContext(c) {
  const env = envOf(c);
  const token = parseCookies(c.req.header("cookie"))[ADOM_SESSION_COOKIE];
  if (!token || !hasDatabase(env)) return null;
  const sessionHash = await hashSessionToken(token);
  const db = sql(env);
  try {
    const rows = await db.query(
      `select u.id, u.email, u.name, u.phone_number, u.country_code, u.xedruo_id, u.role,
              s.central_auth_token, s.encrypted_access_token, s.encrypted_refresh_token, s.expires_at
       from sessions s
       join users u on u.id = s.user_id
       where s.session_hash = $1 and s.expires_at > now()
       limit 1`,
      [sessionHash],
    );
    const session = rows[0];
    if (!session) return null;
    const accessToken = session.encrypted_access_token
      ? await decryptToken(env, session.encrypted_access_token)
      : session.central_auth_token;
    return { env, token, sessionHash, session, accessToken };
  } finally {
    await db.close();
  }
}

export async function requireCustomer(c) {
  const context = await sessionContext(c);
  if (!context) return null;
  const { env, session, accessToken } = context;
  const db = sql(env);
  try {
    const rows = await db.query(
      `select id, name from customers where subject_id = $1 limit 1`,
      [`central:${session.central_auth_token}`],
    );
    const customer = rows[0];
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
  } finally {
    await db.close();
  }
}