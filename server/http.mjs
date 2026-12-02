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
 * personal data Only the error class, status and message are recorded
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
  return c.json({ error: "Something went wrong Please try again." }, 500);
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
      `select u.id, u.email, u.name,
              s.token_hash, s.access_token_encrypted, s.refresh_token_encrypted, s.expires_at
       from sessions s
       join users u on u.id = s.user_id
       where s.token_hash = $1 and s.expires_at > now()
       limit 1`,
      [sessionHash],
    );
    const session = rows[0];
    if (!session) return null;
    const accessToken = session.access_token_encrypted
      ? await decryptToken(env, session.access_token_encrypted)
      : null;
    return { env, token, sessionHash, session, accessToken };
  } finally {
    await db.close();
  }
}

export async function requireCustomer(c) {
  const context = await sessionContext(c);
  if (!context) {
    console.error('[requireCustomer] No session context');
    return null;
  }
  const { env, session, accessToken } = context;
  const db = sql(env);
  try {
    // Get user's auth_subject first
    const userRows = await db.query(
      `select auth_subject from users where id = $1 limit 1`,
      [session.id],
    );
    const user = userRows[0];
    if (!user) {
      console.error('[requireCustomer] User not found for session.id:', session.id);
      return null;
    }
    
    console.log('[requireCustomer] Found user auth_subject:', user.auth_subject);
    
    // Now get customer using auth_subject
    const rows = await db.query(
      `select id, auth_subject, email, name, phone, country_code, xedruo_id, role
       from customers where auth_subject = $1 limit 1`,
      [user.auth_subject],
    );
    const customer = rows[0];
    if (!customer) {
      console.error('[requireCustomer] Customer not found for auth_subject:', user.auth_subject);
      return null;
    }
    
    console.log('[requireCustomer] Found customer:', customer.id);
    
    let centralUser = null;
    try {
      const identity = await centralAuthMe(env, accessToken);
      centralUser = identity.user;
      console.log('[requireCustomer] Central user verified:', centralUser.id);
    } catch (error) {
      console.error('[requireCustomer] Central auth failed:', error.message);
      if (error instanceof CentralAuthError && error.status === 401) {
        return null;
      }
      throw error;
    }
    if (!centralUser || centralUser.id !== user.auth_subject) {
      console.error('[requireCustomer] Central user ID mismatch. Expected:', user.auth_subject, 'Got:', centralUser?.id);
      return null;
    }
    
    console.log('[requireCustomer] Success, returning customer data');
    return {
      ...context,
      customer,
      centralUser,
      customerId: customer.id,
      customerEmail: customer.email,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerCountry: customer.country_code,
      customerXedruoId: customer.xedruo_id,
      customerRole: customer.role,
    };
  } finally {
    await db.close();
  }
}