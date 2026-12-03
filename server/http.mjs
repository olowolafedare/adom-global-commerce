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
import { resolveRole } from "./roles.mjs";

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
      `select u.id, u.email, u.name, u.auth_subject,
              (select r.role from adom_roles r
                where r.identity_id = u.auth_subject and r.is_active = true and r.role = 'admin'
                limit 1) as stored_role,
              s.auth_mode, s.token_hash, s.access_token_encrypted,
              s.access_token_expires_at, s.refresh_token_encrypted, s.expires_at
       from sessions s
       join users u on u.id = s.user_id
       where s.token_hash = $1 and s.expires_at > now()
       limit 1`,
      [sessionHash],
    );
    const row = rows[0];
    if (!row) return null;
    const session = {
      ...row,
      role: resolveRole(env, row.email, row.stored_role, row.auth_subject),
    };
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
  if (!context) return null;
  const { env, session, accessToken } = context;
  const db = sql(env);
  try {
    // Get user's auth_subject first
    const userRows = await db.query(
      `select auth_subject from users where id = $1 limit 1`,
      [session.id],
    );
    const user = userRows[0];
    if (!user) return null;

    // Now get customer using auth_subject
    const rows = await db.query(
      `select id, auth_subject, email, name, phone
       from customers where auth_subject = $1 limit 1`,
      [user.auth_subject],
    );
    const customer = rows[0];
    if (!customer) return null;

    // The httpOnly Adom session cookie is the credential Local application
    // Google sessions never receive a Central Auth access token, and an expired
    // upstream token must not sign out a session that is still valid here
    // Central Auth is consulted only while a usable token exists, to confirm the
    // identity behind it has not changed
    if (session.auth_mode !== "local_application_google" && accessToken) {
      const tokenExpiresAt = session.access_token_expires_at
        ? new Date(session.access_token_expires_at)
        : null;
      if (!tokenExpiresAt || tokenExpiresAt > new Date()) {
        try {
          const identity = await centralAuthMe(env, accessToken);
          if (!identity.user?.id || identity.user.id !== user.auth_subject) {
            logStage("requireCustomer", "identity_mismatch");
            return null;
          }
        } catch (error) {
          if (error instanceof CentralAuthError && error.status === 401) {
            // Expired or revoked upstream token; the local session stays valid
            logStage("requireCustomer", "upstream_token_rejected", {
              status: 401,
            });
          } else {
            throw error;
          }
        }
      }
    }

    return {
      ...context,
      customer,
      customerId: customer.id,
      customerEmail: customer.email,
      customerName: customer.name,
      customerPhone: customer.phone,
    };
  } finally {
    await db.close();
  }
}

/**
 * Admin-only guard for the operations console. Returns the customer context or
 * a ready-to-return error response so routes stay one line shorter.
 */
export async function requireAdmin(c) {
  const customer = await requireCustomer(c);
  if (!customer) {
    return { response: c.json({ error: "Not authenticated." }, 401) };
  }
  if (customer.session.role !== "admin") {
    return { response: c.json({ error: "Administrator access is required." }, 403) };
  }
  return { customer };
}
